from datetime import datetime, date, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import desc, func
from app.core.database import get_db
from app.core.dependencies import get_current_user, require_roles, record_audit
from app.models.models import User, OPDQueue, Patient, Department
from app.schemas.schemas import OPDQueueCreate, OPDQueueUpdate, OPDQueueOut

router = APIRouter(prefix="/opd", tags=["Outpatient Department (OPD)"], dependencies=[Depends(require_roles(["super_admin", "hospital_admin", "doctor", "nurse", "receptionist"]))])

def generate_opd_token(db: Session, department_code: str) -> str:
    """Generate daily queue token: OPD-{DEPT_CODE}-{NUM} e.g. OPD-CARD-04"""
    today = date.today()
    count_today = db.query(OPDQueue).filter(
        func.date(OPDQueue.check_in_time) == today
    ).count() + 1
    return f"OPD-{department_code[:4].upper()}-{count_today:02d}"

@router.get("/queue", response_model=List[OPDQueueOut])
def get_opd_queue(
    department_id: Optional[int] = Query(None),
    status: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Retrieve live outpatient queue status and waiting patients."""
    today = date.today()
    query = db.query(OPDQueue).filter(func.date(OPDQueue.check_in_time) == today)
    if department_id and isinstance(department_id, int):
        query = query.filter(OPDQueue.department_id == department_id)
    if status and isinstance(status, str):
        query = query.filter(OPDQueue.status == status)
    return query.order_by(OPDQueue.check_in_time.asc()).all()

@router.post("/check-in", response_model=OPDQueueOut, status_code=status.HTTP_201_CREATED)
def opd_check_in(
    check_in_data: OPDQueueCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Check in a patient for outpatient consultation and generate a live queue token."""
    patient = db.query(Patient).filter(Patient.id == check_in_data.patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
        
    department = db.query(Department).filter(Department.id == check_in_data.department_id).first()
    if not department:
        raise HTTPException(status_code=404, detail="Department not found")
        
    token = generate_opd_token(db, department.code)
    
    # Calculate estimated wait based on queue length
    waiting_count = db.query(OPDQueue).filter(
        OPDQueue.department_id == department.id,
        OPDQueue.status.in_(["Waiting", "Called"])
    ).count()
    estimated_wait = max(5, waiting_count * 15)
    
    queue_entry = OPDQueue(
        token_number=token,
        patient_id=check_in_data.patient_id,
        department_id=check_in_data.department_id,
        doctor_id=check_in_data.doctor_id,
        priority=check_in_data.priority,
        status="Waiting",
        vitals_checked=False,
        estimated_wait_minutes=estimated_wait
    )
    db.add(queue_entry)
    db.commit()
    db.refresh(queue_entry)
    
    record_audit(
        db, current_user, "OPD_CHECKIN", "OPD",
        record_id=queue_entry.token_number,
        details=f"Issued token {queue_entry.token_number} for {patient.first_name} {patient.last_name}"
    )
    return queue_entry

@router.patch("/{id}/status", response_model=OPDQueueOut)
def update_opd_status(
    id: int,
    status_update: OPDQueueUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Transition OPD patient queue state (Waiting -> Called -> In-Consultation -> Completed)."""
    entry = db.query(OPDQueue).filter(OPDQueue.id == id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Queue entry not found")
        
    if status_update.status:
        entry.status = status_update.status
    if status_update.doctor_id:
        entry.doctor_id = status_update.doctor_id
    if status_update.vitals_checked is not None:
        entry.vitals_checked = status_update.vitals_checked
        
    db.commit()
    db.refresh(entry)
    return entry
