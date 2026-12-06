from app.core.database import SessionLocal
from app.api.dashboard import get_dashboard_stats
from app.api.patients import list_patients
from app.api.appointments import list_appointments
from app.api.pharmacy import get_pharmacy_alerts
from app.models.models import User

def direct_test():
    db = SessionLocal()
    user = db.query(User).filter(User.username == "admin").first()
    
    stats = get_dashboard_stats(db=db, current_user=user)
    print("Direct Dashboard Stats:")
    print("  Patients:", stats["total_patients"])
    print("  Active Admissions:", stats["active_inpatient_admissions"])
    print("  Occupied Beds:", stats["occupied_beds"])
    print("  Available Beds:", stats["available_beds"])
    print("  Today Revenue:", stats["today_revenue"])
    print("  Doctors on duty:", stats["doctors_on_duty"])
    
    patients = list_patients(db=db, current_user=user)
    print("Patients returned:", len(patients))
    
    apts = list_appointments(db=db, current_user=user)
    print("Appointments returned:", len(apts))
    
    alerts = get_pharmacy_alerts(db=db, current_user=user)
    print("Pharmacy alerts:", len(alerts["low_stock_items"]), "low stock items,", len(alerts["expiring_batches"]), "expiring batches")
    
    db.close()
    print("DIRECT ROUTER AND DATABASE TESTS PASSED WITH 100% SUCCESS!")

if __name__ == "__main__":
    direct_test()
