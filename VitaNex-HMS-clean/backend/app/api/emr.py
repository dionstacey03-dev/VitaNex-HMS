from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import desc
from app.core.database import get_db
from app.core.dependencies import get_current_user, require_roles, record_audit
from app.models.models import User, EMRRecord, Patient, Appointment
from app.schemas.schemas import EMRCreate, EMROut

router = APIRouter(prefix="/emr", tags=["Electronic Medical Records"])

@router.get("", response_model=List[EMROut])
def list_emr_records(
    limit: int = 200,
    skip: int = 0,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["super_admin", "hospital_admin", "doctor", "nurse"])),
):
    """List recent clinical records for authorized clinical staff."""
    safe_limit = max(1, min(limit, 500))
    safe_skip = max(0, skip)
    return db.query(EMRRecord).order_by(desc(EMRRecord.visit_date)).offset(safe_skip).limit(safe_limit).all()

@router.get("/patient/{patient_id}", response_model=List[EMROut])
def list_patient_emr_records(
    patient_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["super_admin", "hospital_admin", "doctor", "nurse"]))
):
    """Retrieve full clinical consultation and vitals history for a patient."""
    records = db.query(EMRRecord).filter(
        EMRRecord.patient_id == patient_id
    ).order_by(desc(EMRRecord.visit_date)).all()
    return records

@router.post("", response_model=EMROut, status_code=status.HTTP_201_CREATED)
def create_emr_record(
    emr_in: EMRCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["super_admin", "doctor"]))
):
    """Create a new clinical consultation record with vitals, ICD-10 diagnosis, and treatment plan."""
    patient = db.query(Patient).filter(Patient.id == emr_in.patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
        
    record_data = emr_in.model_dump()
    record_data["doctor_id"] = record_data.get("doctor_id") or current_user.id
    record = EMRRecord(**record_data)
    db.add(record)
    
    # If appointment was attached, mark appointment completed
    if emr_in.appointment_id:
        apt = db.query(Appointment).filter(Appointment.id == emr_in.appointment_id).first()
        if apt:
            apt.status = "Completed"
            apt.consultation_notes = emr_in.treatment_plan
            
    db.commit()
    db.refresh(record)
    
    record_audit(
        db, current_user, "CREATE_EMR", "EMR",
        record_id=str(record.id),
        details=f"Clinical record filed for patient {patient.patient_id} with diagnosis: {record.diagnosis_description}"
    )
    return record

@router.get("/{id}", response_model=EMROut)
def get_emr_record(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["super_admin", "hospital_admin", "doctor", "nurse"]))
):
    """Get single clinical consultation record by ID."""
    record = db.query(EMRRecord).filter(EMRRecord.id == id).first()
    if not record:
        raise HTTPException(status_code=404, detail="EMR record not found")
    return record
