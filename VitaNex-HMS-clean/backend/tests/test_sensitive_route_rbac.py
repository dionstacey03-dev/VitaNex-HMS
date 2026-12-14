import unittest
from types import SimpleNamespace

from fastapi.testclient import TestClient

from app.main import app
from app.core.database import get_db
from app.core.dependencies import get_current_user


class SensitiveRouteRBACTests(unittest.TestCase):
    def assert_role_denied(self, role_name: str, path: str) -> None:
        user = SimpleNamespace(
            id=999,
            username="rbac-test",
            is_active=True,
            role=SimpleNamespace(name=role_name),
        )
        app.dependency_overrides[get_current_user] = lambda: user
        app.dependency_overrides[get_db] = lambda: None
        try:
            with TestClient(app) as client:
                response = client.get(path)
            self.assertEqual(response.status_code, 403, f"{role_name} unexpectedly accessed {path}")
        finally:
            app.dependency_overrides.clear()

    def test_non_clinical_finance_role_cannot_list_patients(self):
        self.assert_role_denied("accountant", "/api/v1/patients")

    def test_receptionist_cannot_open_full_patient_360_record(self):
        self.assert_role_denied("receptionist", "/api/v1/patients/1/360")

    def test_pharmacist_cannot_read_emergency_triage_queue(self):
        self.assert_role_denied("pharmacist", "/api/v1/emergency")

    def test_accountant_cannot_read_appointments(self):
        self.assert_role_denied("accountant", "/api/v1/appointments")

    def test_doctor_cannot_read_billing_invoices(self):
        self.assert_role_denied("doctor", "/api/v1/billing/invoices")

    def test_pharmacist_cannot_read_inpatient_admissions(self):
        self.assert_role_denied("pharmacist", "/api/v1/inpatient/admissions")

    def test_receptionist_cannot_read_lab_orders(self):
        self.assert_role_denied("receptionist", "/api/v1/laboratory/orders")

    def test_receptionist_cannot_read_prescriptions(self):
        self.assert_role_denied("receptionist", "/api/v1/pharmacy/prescriptions")

    def test_nurse_cannot_read_procurement_orders(self):
        self.assert_role_denied("nurse", "/api/v1/inventory/purchase-orders")

    def test_accountant_cannot_read_radiology_requests(self):
        self.assert_role_denied("accountant", "/api/v1/radiology/requests")

    def test_accountant_cannot_read_opd_queue(self):
        self.assert_role_denied("accountant", "/api/v1/opd/queue")


if __name__ == "__main__":
    unittest.main()


class NotificationOwnershipTests(unittest.TestCase):
    def test_mark_read_query_is_scoped_to_owner_or_broadcast(self):
        from unittest.mock import Mock
        from fastapi import HTTPException
        from app.api.notifications import mark_notification_read

        query = Mock()
        query.filter.return_value = query
        query.first.return_value = None
        db = Mock()
        db.query.return_value = query
        user = SimpleNamespace(id=12)

        with self.assertRaises(HTTPException):
            mark_notification_read(99, db, user)

        predicate = " ".join(str(arg) for arg in query.filter.call_args.args)
        self.assertIn("notifications.user_id", predicate)
        self.assertIn("notifications.id", predicate)


class DashboardDataMinimizationTests(unittest.TestCase):
    def setUp(self):
        from app.api.dashboard import redact_dashboard_payload
        self.redact = redact_dashboard_payload
        self.payload = {
            "today_revenue": 1200.0,
            "total_revenue_month": 24000.0,
            "total_outstanding": 3500.0,
            "revenue_trend": [{"month": "Dec", "revenue": 24000}],
            "recent_activities": [{"details": "Patient record viewed"}],
            "upcoming_appointments": [{"patient_name": "Private Patient"}],
            "urgent_emergency_cases": [{"patient_name": "Private Patient"}],
            "pharmacy_low_stock_count": 3,
            "pharmacy_near_expiry_count": 2,
            "pending_lab_tests": 4,
        }

    def test_receptionist_receives_no_financial_or_clinical_detail_lists(self):
        result = self.redact(self.payload, "receptionist")
        self.assertEqual(result["today_revenue"], 0.0)
        self.assertEqual(result["total_revenue_month"], 0.0)
        self.assertEqual(result["total_outstanding"], 0.0)
        self.assertEqual(result["revenue_trend"], [])
        self.assertEqual(result["recent_activities"], [])
        self.assertEqual(result["upcoming_appointments"], [])
        self.assertEqual(result["urgent_emergency_cases"], [])
        self.assertEqual(result["pharmacy_low_stock_count"], 0)
        self.assertEqual(result["pending_lab_tests"], 0)

    def test_accountant_receives_finance_but_not_patient_activity_lists(self):
        result = self.redact(self.payload, "accountant")
        self.assertEqual(result["today_revenue"], 1200.0)
        self.assertEqual(result["revenue_trend"], self.payload["revenue_trend"])
        self.assertEqual(result["recent_activities"], [])
        self.assertEqual(result["upcoming_appointments"], [])
        self.assertEqual(result["urgent_emergency_cases"], [])

    def test_doctor_receives_clinical_lists_but_not_financial_or_audit_details(self):
        result = self.redact(self.payload, "doctor")
        self.assertEqual(result["today_revenue"], 0.0)
        self.assertEqual(result["revenue_trend"], [])
        self.assertEqual(result["recent_activities"], [])
        self.assertEqual(result["upcoming_appointments"], self.payload["upcoming_appointments"])
        self.assertEqual(result["urgent_emergency_cases"], self.payload["urgent_emergency_cases"])

    def test_admin_receives_full_dashboard_payload(self):
        result = self.redact(self.payload, "hospital_admin")
        self.assertEqual(result, self.payload)
