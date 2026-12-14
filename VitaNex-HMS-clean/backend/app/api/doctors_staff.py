from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.dependencies import get_current_user, require_roles, record_audit
from app.models.models import User, DoctorProfile, StaffProfile, Department
from app.schemas.schemas import (
    DoctorProfileOut, DoctorProfileUpdate, StaffProfileOut, StaffProfileUpdate, UserOut
)

router = APIRouter(prefix="/staff", tags=["Doctors & Staff"], dependencies=[Depends(require_roles(["super_admin", "hospital_admin", "doctor", "nurse", "receptionist"]))])

@router.get("/doctors", response_model=List[DoctorProfileOut])
def list_doctors(
    department_id: Optional[int] = Query(None),
    available_only: Optional[bool] = Query(False),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Retrieve all doctor profiles with department, availability, and consultation info."""
    query = db.query(DoctorProfile).join(User).filter(User.is_active == True)
    if department_id and isinstance(department_id, int):
        query = query.filter(DoctorProfile.department_id == department_id)
    if available_only is True:
        query = query.filter(DoctorProfile.is_available_today == True)
    return query.all()

@router.get("/doctors/{id}", response_model=DoctorProfileOut)
def get_doctor(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get doctor profile by ID."""
    doc = db.query(DoctorProfile).filter(DoctorProfile.id == id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Doctor profile not found")
    return doc

@router.put("/doctors/{id}", response_model=DoctorProfileOut)
def update_doctor_profile(
    id: int,
    profile_in: DoctorProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Update doctor consultation fee, availability, room, or schedule."""
    doc = db.query(DoctorProfile).filter(DoctorProfile.id == id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Doctor profile not found")
        
    update_data = profile_in.model_dump(exclude_unset=True)
    for field, val in update_data.items():
        setattr(doc, field, val)
        
    db.commit()
    db.refresh(doc)
    return doc

@router.get("/all", response_model=List[StaffProfileOut])
def list_all_staff(
    shift: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List hospital nursing, pharmacy, lab, radiology, and administrative staff."""
    query = db.query(StaffProfile).join(User).filter(User.is_active == True)
    if shift and isinstance(shift, str):
        query = query.filter(StaffProfile.shift == shift)
    if status and isinstance(status, str):
        query = query.filter(StaffProfile.status == status)
    return query.all()

@router.put("/all/{id}", response_model=StaffProfileOut)
def update_staff_status(
    id: int,
    staff_in: StaffProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["super_admin", "hospital_admin"]))
):
    """Update staff shift, duty roster, or active status."""
    staff = db.query(StaffProfile).filter(StaffProfile.id == id).first()
    if not staff:
        raise HTTPException(status_code=404, detail="Staff profile not found")
        
    update_data = staff_in.model_dump(exclude_unset=True)
    for field, val in update_data.items():
        setattr(staff, field, val)
        
    db.commit()
    db.refresh(staff)
    return staff
