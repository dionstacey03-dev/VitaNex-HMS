from datetime import datetime, timezone, date
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import desc, case
from app.core.database import get_db
from app.core.dependencies import get_current_user, require_roles, record_audit
from app.models.models import User, EmergencyCase, Patient
from app.schemas.schemas import EmergencyCreate, EmergencyUpdate, EmergencyOut

router = APIRouter(prefix="/emergency", tags=["Emergency Department"], dependencies=[Depends(require_roles(["super_admin", "hospital_admin", "doctor", "nurse"]))])

def generate_emergency_number(db: Session) -> str:
    """Generate next sequential unique emergency code: VN-EMG-YYYY-XXXX"""
    year = date.today().year
    prefix = f"VN-EMG-{year}-"
    last_emg = db.query(EmergencyCase).filter(EmergencyCase.emergency_number.like(f"{prefix}%")).order_by(desc(EmergencyCase.id)).first()
    if last_emg and last_emg.emergency_number:
        try:
            seq = int(last_emg.emergency_number.split("-")[-1]) + 1
        except ValueError:
            seq = 1
    else:
        seq = 1
    return f"{prefix}{seq:04d}"

@router.get("", response_model=List[EmergencyOut])
def list_emergency_cases(
    status: Optional[str] = Query(None),
    triage_level: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    List emergency cases sorted by clinical triage priority:
    Level 1 - Resuscitation (immediate) first, followed by Level 2, 3, 4, 5.
    """
    query = db.query(EmergencyCase)
    if status and isinstance(status, str):
        query = query.filter(EmergencyCase.status == status)
    if triage_level and isinstance(triage_level, str):
        query = query.filter(EmergencyCase.triage_level == triage_level)
        
    # Sort with Level 1 on top
    triage_order = case(
        (EmergencyCase.triage_level.like("%Level 1%"), 1),
        (EmergencyCase.triage_level.like("%Level 2%"), 2),
        (EmergencyCase.triage_level.like("%Level 3%"), 3),
        (EmergencyCase.triage_level.like("%Level 4%"), 4),
        else_=5
    )
    return query.order_by(triage_order.asc(), desc(EmergencyCase.arrival_time)).all()

@router.post("", response_model=EmergencyOut, status_code=status.HTTP_201_CREATED)
def register_emergency_case(
    case_in: EmergencyCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Rapid emergency registration with triage classification."""
    emg_num = generate_emergency_number(db)
    emg_case = EmergencyCase(
        emergency_number=emg_num,
        patient_id=case_in.patient_id,
        patient_name=case_in.patient_name,
        patient_age=case_in.patient_age,
        patient_gender=case_in.patient_gender,
        triage_level=case_in.triage_level,
        arrival_mode=case_in.arrival_mode,
        chief_complaint=case_in.chief_complaint,
        assigned_doctor_id=case_in.assigned_doctor_id,
        assigned_nurse_id=case_in.assigned_nurse_id,
        bed_number=case_in.bed_number or "ER-Bay-01",
        vitals_summary=case_in.vitals_summary or "Stable",
        status="In-Bed",
        notes=case_in.notes,
        arrival_time=datetime.now(timezone.utc)
    )
    db.add(emg_case)
    db.commit()
    db.refresh(emg_case)
    
    record_audit(
        db, current_user, "EMERGENCY_TRIAGE", "Emergency",
        record_id=emg_case.emergency_number,
        details=f"Admitted emergency case {emg_case.emergency_number} ({case_in.triage_level}): {emg_case.patient_name}"
    )
    return emg_case

@router.patch("/{id}/status", response_model=EmergencyOut)
def update_emergency_status(
    id: int,
    update_in: EmergencyUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Update triage level, condition, or discharge/transfer status."""
    emg_case = db.query(EmergencyCase).filter(EmergencyCase.id == id).first()
    if not emg_case:
        raise HTTPException(status_code=404, detail="Emergency case not found")
        
    update_data = update_in.model_dump(exclude_unset=True)
    for field, val in update_data.items():
        setattr(emg_case, field, val)
        
    if update_in.status in ["Discharged", "Deceased", "Admitted_to_ICU"]:
        emg_case.discharge_time = datetime.now(timezone.utc)
        
    db.commit()
    db.refresh(emg_case)
    return emg_case
