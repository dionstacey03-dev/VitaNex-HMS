from datetime import datetime, timezone, date
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import desc
from app.core.database import get_db
from app.core.dependencies import get_current_user, require_roles, record_audit
from app.models.models import User, RadiologyCatalog, RadiologyRequest, Patient
from app.schemas.schemas import (
    RadiologyCatalogOut, RadiologyRequestCreate, RadiologyRequestUpdate, RadiologyRequestOut
)

router = APIRouter(prefix="/radiology", tags=["Radiology & Imaging"], dependencies=[Depends(require_roles(["super_admin", "hospital_admin", "doctor", "nurse", "radiology_technician"]))])

def generate_radiology_number(db: Session) -> str:
    """Generate next sequential radiology request number: VN-RAD-YYYY-XXXX"""
    year = date.today().year
    prefix = f"VN-RAD-{year}-"
    last_rad = db.query(RadiologyRequest).filter(RadiologyRequest.request_number.like(f"{prefix}%")).order_by(desc(RadiologyRequest.id)).first()
    if last_rad and last_rad.request_number:
        try:
            seq = int(last_rad.request_number.split("-")[-1]) + 1
        except ValueError:
            seq = 1
    else:
        seq = 1
    return f"{prefix}{seq:04d}"

@router.get("/catalog", response_model=List[RadiologyCatalogOut])
def list_radiology_catalog(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """List radiology imaging modalities and procedures."""
    return db.query(RadiologyCatalog).filter(RadiologyCatalog.is_active == True).all()

@router.get("/requests", response_model=List[RadiologyRequestOut])
def list_radiology_requests(
    status: Optional[str] = Query(None),
    patient_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List imaging requests (X-Ray, CT, MRI, Ultrasound)."""
    query = db.query(RadiologyRequest)
    if status and isinstance(status, str):
        query = query.filter(RadiologyRequest.status == status)
    if patient_id and isinstance(patient_id, int):
        query = query.filter(RadiologyRequest.patient_id == patient_id)
    return query.order_by(desc(RadiologyRequest.request_date)).all()

@router.post("/requests", response_model=RadiologyRequestOut, status_code=status.HTTP_201_CREATED)
def create_radiology_request(
    req_in: RadiologyRequestCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Order diagnostic imaging study."""
    patient = db.query(Patient).filter(Patient.id == req_in.patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
        
    rad_num = generate_radiology_number(db)
    rad_req = RadiologyRequest(
        request_number=rad_num,
        patient_id=req_in.patient_id,
        doctor_id=req_in.doctor_id,
        test_id=req_in.test_id,
        request_date=datetime.now(timezone.utc),
        priority=req_in.priority,
        clinical_indication=req_in.clinical_indication,
        status="Requested"
    )
    db.add(rad_req)
    db.commit()
    db.refresh(rad_req)
    
    record_audit(
        db, current_user, "CREATE_RADIOLOGY_REQUEST", "Radiology",
        record_id=rad_req.request_number,
        details=f"Ordered imaging study {rad_req.request_number} for {patient.first_name} {patient.last_name}"
    )
    return rad_req

@router.patch("/requests/{id}", response_model=RadiologyRequestOut)
def update_radiology_request(
    id: int,
    req_update: RadiologyRequestUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["super_admin", "radiology_technician", "doctor"]))
):
    """Update study status, radiological findings, and clinical impressions."""
    rad_req = db.query(RadiologyRequest).filter(RadiologyRequest.id == id).first()
    if not rad_req:
        raise HTTPException(status_code=404, detail="Radiology request not found")
        
    update_data = req_update.model_dump(exclude_unset=True)
    for field, val in update_data.items():
        setattr(rad_req, field, val)
        
    if req_update.findings and not rad_req.reported_at:
        rad_req.reported_at = datetime.now(timezone.utc)
        rad_req.radiologist_id = current_user.id
        rad_req.status = "Completed"
        
    db.commit()
    db.refresh(rad_req)
    return rad_req
