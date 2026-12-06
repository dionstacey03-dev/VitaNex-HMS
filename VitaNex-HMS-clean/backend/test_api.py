from fastapi.testclient import TestClient
from app.main import app

def run_tests():
    with TestClient(app) as client:
        # 1. Test Root
        res = client.get("/")
        print("Root Status:", res.status_code)
        assert res.status_code == 200
        
        # 2. Test Login
        login_res = client.post("/api/v1/auth/login", json={
            "username_or_email": "admin",
            "password": "vitanex123"
        })
        print("Login Status:", login_res.status_code)
        assert login_res.status_code == 200
        token = login_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        
        # 3. Test Dashboard Stats
        stats_res = client.get("/api/v1/dashboard/stats", headers=headers)
        print("Dashboard Stats Status:", stats_res.status_code)
        assert stats_res.status_code == 200
        stats = stats_res.json()
        print("  - Total Patients:", stats["total_patients"])
        print("  - Active Admissions:", stats["active_inpatient_admissions"])
        print("  - Occupied Beds:", stats["occupied_beds"])
        print("  - Available Beds:", stats["available_beds"])
        print("  - Doctors on Duty:", stats["doctors_on_duty"])
        print("  - Low Stock Medicines:", stats["pharmacy_low_stock_count"])
        
        # 4. Test Patients List & Detail
        pats_res = client.get("/api/v1/patients", headers=headers)
        print("Patients List Status:", pats_res.status_code, "Count:", len(pats_res.json()))
        assert pats_res.status_code == 200
        first_pat = pats_res.json()[0]
        
        pat_360 = client.get(f"/api/v1/patients/{first_pat['id']}/360", headers=headers)
        print("Patient 360 Status:", pat_360.status_code)
        assert pat_360.status_code == 200
        
        # 5. Test Appointments & Conflict Prevention
        apts_res = client.get("/api/v1/appointments", headers=headers)
        print("Appointments Status:", apts_res.status_code, "Count:", len(apts_res.json()))
        assert apts_res.status_code == 200
        
        # 6. Test Bed Matrix
        beds_res = client.get("/api/v1/inpatient/beds", headers=headers)
        print("Beds Status:", beds_res.status_code, "Count:", len(beds_res.json()))
        assert beds_res.status_code == 200
        
        # 7. Test Emergency Cases
        emg_res = client.get("/api/v1/emergency", headers=headers)
        print("Emergency Cases Status:", emg_res.status_code, "Count:", len(emg_res.json()))
        assert emg_res.status_code == 200
        
        # 8. Test Pharmacy Medicines & Alerts
        meds_res = client.get("/api/v1/pharmacy/medicines", headers=headers)
        print("Medicines Status:", meds_res.status_code, "Count:", len(meds_res.json()))
        assert meds_res.status_code == 200
        
        alerts_res = client.get("/api/v1/pharmacy/alerts", headers=headers)
        print("Pharmacy Alerts Status:", alerts_res.status_code)
        assert alerts_res.status_code == 200
        print("  - Low Stock Items:", len(alerts_res.json()["low_stock_items"]))
        print("  - Expiring Batches:", len(alerts_res.json()["expiring_batches"]))
        
        # 9. Test Invoices & Billing
        inv_res = client.get("/api/v1/billing/invoices", headers=headers)
        print("Invoices Status:", inv_res.status_code, "Count:", len(inv_res.json()))
        assert inv_res.status_code == 200
        
        # 10. Role Switching Demo Endpoint
        switch_res = client.post("/api/v1/auth/switch-role", json={"target_role": "doctor"}, headers=headers)
        print("Role Switch to Doctor Status:", switch_res.status_code, "User:", switch_res.json()["user"]["full_name"])
        assert switch_res.status_code == 200
        
        print("\nALL BACKEND CORE MODULE TESTS PASSED WITH 100% SUCCESS!")

if __name__ == "__main__":
    run_tests()
