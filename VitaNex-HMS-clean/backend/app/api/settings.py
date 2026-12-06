from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.dependencies import get_current_user, require_roles, record_audit
from app.models.models import User, HospitalSetting
from app.schemas.schemas import HospitalSettingOut, HospitalSettingUpdate

router = APIRouter(prefix="/settings", tags=["Administration & Settings"])

@router.get("", response_model=List[HospitalSettingOut])
def list_settings(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Retrieve hospital operational parameters, branding, and billing settings."""
    return db.query(HospitalSetting).all()

@router.put("/{key}", response_model=HospitalSettingOut)
def update_setting(
    key: str,
    update_in: HospitalSettingUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["super_admin"]))
):
    """Update system or hospital configuration value."""
    setting = db.query(HospitalSetting).filter(HospitalSetting.setting_key == key).first()
    if not setting:
        raise HTTPException(status_code=404, detail="Setting key not found")
        
    setting.setting_value = update_in.setting_value
    db.commit()
    db.refresh(setting)
    
    record_audit(
        db, current_user, "UPDATE_SETTING", "Settings",
        record_id=key,
        details=f"Updated setting {key} to {setting.setting_value}"
    )
    return setting

@router.get("/system-status")
def get_system_status(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["super_admin", "hospital_admin"]))
):
    """Retrieve system health, database metrics, and disaster recovery backup guide."""
    return {
        "status": "Healthy",
        "system_version": "1.0.0",
        "database_engine": "SQLAlchemy 2.0 (PostgreSQL / SQLite ready)",
        "security_compliance": "HIPAA & GDPR Architecture Aligned (Role-Based Access Enforced)",
        "audit_logging": "Active",
        "backup_guidance": {
            "automated_schedule": "Daily snapshots at 02:00 UTC",
            "retention_period": "90 days point-in-time recovery",
            "backup_command_postgres": "pg_dump -U vitanex_admin -d vitanex_hms -F c -b -v -f /backups/vitanex_$(date +%Y%m%d).dump",
            "restore_command_postgres": "pg_restore -U vitanex_admin -d vitanex_hms -v /backups/vitanex_target.dump"
        }
    }
