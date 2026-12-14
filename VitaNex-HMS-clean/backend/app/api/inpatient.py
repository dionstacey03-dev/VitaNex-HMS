from datetime import datetime, timezone, date
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import desc
from app.core.database import get_db
from app.core.dependencies import get_current_user, require_roles, record_audit
from app.models.models import (
    User, Ward, Room, Bed, Admission, Patient
)
from app.schemas.schemas import (
    WardOut, BedOut, RoomOut, AdmissionCreate, AdmissionUpdate, AdmissionOut
)

router = APIRouter(prefix="/inpatient", tags=["Inpatient & Bed Management (IPD)"], dependencies=[Depends(require_roles(["super_admin", "hospital_admin", "doctor", "nurse"]))])

def generate_admission_number(db: Session) -> str:
    """Generate next sequential unique admission number: VN-ADM-YYYY-XXXX"""
    year = date.today().year
    prefix = f"VN-ADM-{year}-"
    last_adm = db.query(Admission).filter(Admission.admission_number.like(f"{prefix}%")).order_by(desc(Admission.id)).first()
    if last_adm and last_adm.admission_number:
        try:
            seq = int(last_adm.admission_number.split("-")[-1]) + 1
        except ValueError:
            seq = 1
    else:
        seq = 1
    return f"{prefix}{seq:04d}"

@router.get("/wards", response_model=List[WardOut])
def list_wards(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """List hospital wards with capacity details."""
    return db.query(Ward).filter(Ward.is_active == True).all()

@router.get("/beds", response_model=List[BedOut])
def list_beds(
    ward_id: Optional[int] = Query(None),
    status: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Interactive Bed Matrix visualization data: Available, Occupied, Reserved, Maintenance."""
    query = db.query(Bed)
    if ward_id and isinstance(ward_id, int):
        query = query.filter(Bed.ward_id == ward_id)
    if status and isinstance(status, str):
        query = query.filter(Bed.status == status)
    return query.all()

@router.get("/admissions", response_model=List[AdmissionOut])
def list_admissions(
    status: Optional[str] = Query(None, description="Admitted, Transferred, Discharged"),
    patient_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List patient inpatient admissions."""
    query = db.query(Admission)
    if status and isinstance(status, str):
        query = query.filter(Admission.status == status)
    if patient_id and isinstance(patient_id, int):
        query = query.filter(Admission.patient_id == patient_id)
    return query.order_by(desc(Admission.admission_date)).all()

@router.post("/admissions", response_model=AdmissionOut, status_code=status.HTTP_201_CREATED)
def admit_patient(
    adm_in: AdmissionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Admit patient to an available inpatient bed."""
    patient = db.query(Patient).filter(Patient.id == adm_in.patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
        
    bed = db.query(Bed).filter(Bed.id == adm_in.bed_id).first()
    if not bed:
        raise HTTPException(status_code=404, detail="Bed not found")
        
    if bed.status != "Available":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Bed {bed.bed_number} is currently {bed.status}. Only Available beds can be assigned."
        )
        
    adm_number = generate_admission_number(db)
    admission = Admission(
        admission_number=adm_number,
        patient_id=adm_in.patient_id,
        doctor_id=adm_in.doctor_id,
        ward_id=adm_in.ward_id,
        room_id=adm_in.room_id,
        bed_id=adm_in.bed_id,
        admission_date=datetime.now(timezone.utc),
        admission_reason=adm_in.admission_reason,
        diagnosis=adm_in.diagnosis,
        condition_at_admission=adm_in.condition_at_admission,
        status="Admitted"
    )
    db.add(admission)
    db.flush()
    
    # Update Bed and Patient statuses
    bed.status = "Occupied"
    bed.current_admission_id = admission.id
    patient.status = "Inpatient"
    
    db.commit()
    db.refresh(admission)
    
    record_audit(
        db, current_user, "ADMIT_PATIENT", "Inpatient",
        record_id=admission.admission_number,
        details=f"Admitted {patient.first_name} {patient.last_name} to Bed {bed.bed_number} in Ward ID {admission.ward_id}"
    )
    return admission

@router.post("/admissions/{id}/discharge", response_model=AdmissionOut)
def discharge_patient(
    id: int,
    discharge_summary: str = Query("Patient clinically stable and discharged with medications."),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Discharge inpatient, free up bed to Available, and update patient status."""
    admission = db.query(Admission).filter(Admission.id == id).first()
    if not admission:
        raise HTTPException(status_code=404, detail="Admission record not found")
        
    if admission.status == "Discharged":
        raise HTTPException(status_code=400, detail="Patient is already discharged")
        
    admission.status = "Discharged"
    admission.discharge_date = datetime.now(timezone.utc)
    admission.discharge_summary = discharge_summary
    
    # Free Bed
    bed = db.query(Bed).filter(Bed.id == admission.bed_id).first()
    if bed:
        bed.status = "Available"
        bed.current_admission_id = None
        
    # Update Patient status
    patient = db.query(Patient).filter(Patient.id == admission.patient_id).first()
    if patient:
        patient.status = "Discharged"
        
    db.commit()
    db.refresh(admission)
    
    record_audit(
        db, current_user, "DISCHARGE_PATIENT", "Inpatient",
        record_id=admission.admission_number,
        details=f"Discharged patient from admission {admission.admission_number}"
    )
    return admission

@router.post("/admissions/{id}/transfer", response_model=AdmissionOut)
def transfer_patient_bed(
    id: int,
    new_ward_id: int = Query(...),
    new_room_id: int = Query(...),
    new_bed_id: int = Query(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Transfer admitted patient to another ward, room, or bed."""
    admission = db.query(Admission).filter(Admission.id == id).first()
    if not admission or admission.status != "Admitted":
        raise HTTPException(status_code=400, detail="Active admission required for transfer")
        
    new_bed = db.query(Bed).filter(Bed.id == new_bed_id).first()
    if not new_bed or new_bed.status != "Available":
        raise HTTPException(status_code=400, detail="Target bed is not available")
        
    # Free old bed
    old_bed = db.query(Bed).filter(Bed.id == admission.bed_id).first()
    if old_bed:
        old_bed.status = "Available"
        old_bed.current_admission_id = None
        
    # Assign new bed
    new_bed.status = "Occupied"
    new_bed.current_admission_id = admission.id
    
    admission.ward_id = new_ward_id
    admission.room_id = new_room_id
    admission.bed_id = new_bed_id
    
    db.commit()
    db.refresh(admission)
    
    record_audit(
        db, current_user, "TRANSFER_PATIENT", "Inpatient",
        record_id=admission.admission_number,
        details=f"Transferred patient to Bed {new_bed.bed_number} in Ward ID {new_ward_id}"
    )
    return admission
