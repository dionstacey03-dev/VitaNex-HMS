from datetime import date
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import desc
from app.core.database import get_db
from app.core.dependencies import get_current_user, require_roles, record_audit
from app.models.models import User, Appointment, Patient, DoctorProfile
from app.schemas.schemas import AppointmentCreate, AppointmentUpdate, AppointmentOut

router = APIRouter(prefix="/appointments", tags=["Appointments"], dependencies=[Depends(require_roles(["super_admin", "hospital_admin", "doctor", "nurse", "receptionist"]))])

def generate_appointment_number(db: Session) -> str:
    """Generate next sequential unique appointment number: VN-APT-YYYY-XXXX"""
    year = date.today().year
    prefix = f"VN-APT-{year}-"
    last_apt = db.query(Appointment).filter(Appointment.appointment_number.like(f"{prefix}%")).order_by(desc(Appointment.id)).first()
    if last_apt and last_apt.appointment_number:
        try:
            seq = int(last_apt.appointment_number.split("-")[-1]) + 1
        except ValueError:
            seq = 1
    else:
        seq = 1
    return f"{prefix}{seq:04d}"

@router.get("", response_model=List[AppointmentOut])
def list_appointments(
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    doctor_id: Optional[int] = Query(None),
    department_id: Optional[int] = Query(None),
    patient_id: Optional[int] = Query(None),
    status: Optional[str] = Query(None),
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List appointments with date ranges, doctor, department, and status filters."""
    query = db.query(Appointment)
    
    if isinstance(start_date, date):
        query = query.filter(Appointment.appointment_date >= start_date)
    if isinstance(end_date, date):
        query = query.filter(Appointment.appointment_date <= end_date)
    if isinstance(doctor_id, int):
        query = query.filter(Appointment.doctor_id == doctor_id)
    if isinstance(department_id, int):
        query = query.filter(Appointment.department_id == department_id)
    if isinstance(patient_id, int):
        query = query.filter(Appointment.patient_id == patient_id)
    if status and isinstance(status, str):
        query = query.filter(Appointment.status == status)
        
    s = skip if isinstance(skip, int) else 0
    l = limit if isinstance(limit, int) else 100
    return query.order_by(desc(Appointment.appointment_date), Appointment.appointment_time.asc()).offset(s).limit(l).all()

@router.post("", response_model=AppointmentOut, status_code=status.HTTP_201_CREATED)
def create_appointment(
    apt_in: AppointmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Book an appointment.
    Performs conflict detection to prevent overlapping slots for the same doctor.
    """
    patient = db.query(Patient).filter(Patient.id == apt_in.patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
        
    doctor = db.query(User).filter(User.id == apt_in.doctor_id).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
        
    # Check for conflicting slot
    existing_conflict = db.query(Appointment).filter(
        Appointment.doctor_id == apt_in.doctor_id,
        Appointment.appointment_date == apt_in.appointment_date,
        Appointment.appointment_time == apt_in.appointment_time,
        Appointment.status.notin_(["Cancelled", "Completed"])
    ).first()
    
    if existing_conflict:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Scheduling Conflict: Dr. {doctor.full_name} is already booked on {apt_in.appointment_date} at {apt_in.appointment_time}. Please select an alternate slot."
        )
        
    apt_num = generate_appointment_number(db)
    new_apt = Appointment(
        appointment_number=apt_num,
        patient_id=apt_in.patient_id,
        doctor_id=apt_in.doctor_id,
        department_id=apt_in.department_id,
        appointment_date=apt_in.appointment_date,
        appointment_time=apt_in.appointment_time,
        appointment_type=apt_in.appointment_type,
        symptoms=apt_in.symptoms,
        fee=apt_in.fee or 100.0,
        status="Scheduled"
    )
    db.add(new_apt)
    db.commit()
    db.refresh(new_apt)
    
    record_audit(
        db, current_user, "BOOK_APPOINTMENT", "Appointments",
        record_id=new_apt.appointment_number,
        details=f"Booked appointment {new_apt.appointment_number} for {patient.first_name} {patient.last_name} with Dr. {doctor.full_name}"
    )
    return new_apt

@router.get("/{id}", response_model=AppointmentOut)
def get_appointment(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get appointment by ID."""
    apt = db.query(Appointment).filter(Appointment.id == id).first()
    if not apt:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return apt

@router.put("/{id}", response_model=AppointmentOut)
def update_appointment(
    id: int,
    apt_in: AppointmentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Reschedule or update appointment."""
    apt = db.query(Appointment).filter(Appointment.id == id).first()
    if not apt:
        raise HTTPException(status_code=404, detail="Appointment not found")
        
    # If date/time is changing, check conflict
    if apt_in.appointment_date or apt_in.appointment_time:
        chk_date = apt_in.appointment_date or apt.appointment_date
        chk_time = apt_in.appointment_time or apt.appointment_time
        
        conflict = db.query(Appointment).filter(
            Appointment.id != id,
            Appointment.doctor_id == apt.doctor_id,
            Appointment.appointment_date == chk_date,
            Appointment.appointment_time == chk_time,
            Appointment.status.notin_(["Cancelled", "Completed"])
        ).first()
        if conflict:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Scheduling Conflict: Slot {chk_date} {chk_time} is already occupied."
            )
            
    update_data = apt_in.model_dump(exclude_unset=True)
    for field, val in update_data.items():
        setattr(apt, field, val)
        
    db.commit()
    db.refresh(apt)
    record_audit(
        db, current_user, "UPDATE_APPOINTMENT", "Appointments",
        record_id=apt.appointment_number,
        details=f"Updated appointment {apt.appointment_number} status to {apt.status}"
    )
    return apt

@router.patch("/{id}/status", response_model=AppointmentOut)
def update_appointment_status(
    id: int,
    status_val: str = Query(..., description="Confirmed, Waiting, In-Consultation, Completed, Cancelled"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Quick transition of appointment status."""
    apt = db.query(Appointment).filter(Appointment.id == id).first()
    if not apt:
        raise HTTPException(status_code=404, detail="Appointment not found")
        
    apt.status = status_val
    db.commit()
    db.refresh(apt)
    return apt
