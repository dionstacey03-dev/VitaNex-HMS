from datetime import date
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import or_, desc
from app.core.database import get_db
from app.core.dependencies import get_current_user, require_roles, record_audit
from app.models.models import (
    User, Patient, PatientDocument, Appointment, EMRRecord, Admission,
    Invoice, Prescription, LabOrder
)
from app.schemas.schemas import (
    PatientCreate, PatientUpdate, PatientOut, PatientDocumentCreate, PatientDocumentOut,
    AppointmentOut, EMROut, AdmissionOut, InvoiceOut, PrescriptionOut, LabOrderOut
)

router = APIRouter(prefix="/patients", tags=["Patients"], dependencies=[Depends(require_roles(["super_admin", "hospital_admin", "doctor", "nurse", "receptionist"]))])

def generate_patient_id(db: Session) -> str:
    """Generate next sequential unique VitaNex patient ID: VN-PAT-YYYY-XXXX"""
    year = date.today().year
    prefix = f"VN-PAT-{year}-"
    last_pat = db.query(Patient).filter(Patient.patient_id.like(f"{prefix}%")).order_by(desc(Patient.id)).first()
    if last_pat and last_pat.patient_id:
        try:
            seq = int(last_pat.patient_id.split("-")[-1]) + 1
        except ValueError:
            seq = 1
    else:
        seq = 1
    return f"{prefix}{seq:04d}"

@router.get("", response_model=List[PatientOut])
def list_patients(
    search: Optional[str] = Query(None, description="Search by name, ID, phone, national ID"),
    status: Optional[str] = Query(None, description="Filter by status: Active, Inpatient, Discharged"),
    gender: Optional[str] = Query(None, description="Filter by gender: Male, Female, Other"),
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Retrieve list of patients with search, filtering, and pagination."""
    query = db.query(Patient)
    
    if search and isinstance(search, str):
        search_fmt = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Patient.first_name.ilike(search_fmt),
                Patient.last_name.ilike(search_fmt),
                Patient.patient_id.ilike(search_fmt),
                Patient.phone.ilike(search_fmt),
                Patient.national_id.ilike(search_fmt),
                Patient.email.ilike(search_fmt),
            )
        )
    if status and isinstance(status, str):
        query = query.filter(Patient.status == status)
    if gender and isinstance(gender, str):
        query = query.filter(Patient.gender == gender)
        
    s = skip if isinstance(skip, int) else 0
    l = limit if isinstance(limit, int) else 100
    return query.order_by(desc(Patient.id)).offset(s).limit(l).all()

@router.post("", response_model=PatientOut, status_code=status.HTTP_201_CREATED)
def create_patient(
    patient_in: PatientCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Register a new patient with unique ID generation."""
    new_pid = generate_patient_id(db)
    patient = Patient(
        patient_id=new_pid,
        **patient_in.model_dump()
    )
    db.add(patient)
    db.commit()
    db.refresh(patient)
    
    record_audit(
        db, current_user, "CREATE_PATIENT", "Patients",
        record_id=patient.patient_id,
        details=f"Registered patient {patient.first_name} {patient.last_name} ({patient.patient_id})"
    )
    return patient

@router.get("/{id}", response_model=PatientOut)
def get_patient(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get patient demographic details by database ID."""
    patient = db.query(Patient).filter(Patient.id == id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient

@router.put("/{id}", response_model=PatientOut)
def update_patient(
    id: int,
    patient_in: PatientUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Update patient information."""
    patient = db.query(Patient).filter(Patient.id == id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
        
    update_data = patient_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(patient, field, value)
        
    db.commit()
    db.refresh(patient)
    record_audit(
        db, current_user, "UPDATE_PATIENT", "Patients",
        record_id=patient.patient_id,
        details=f"Updated details for patient {patient.patient_id}"
    )
    return patient

@router.delete("/{id}")
def delete_patient(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["super_admin", "hospital_admin"]))
):
    """Deactivate or remove patient record (Admin only)."""
    patient = db.query(Patient).filter(Patient.id == id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
        
    patient.status = "Deactivated"
    db.commit()
    record_audit(
        db, current_user, "DEACTIVATE_PATIENT", "Patients",
        record_id=patient.patient_id,
        details=f"Deactivated patient {patient.patient_id}"
    )
    return {"message": "Patient deactivated successfully", "patient_id": patient.patient_id}

@router.get("/{id}/360")
def get_patient_360_profile(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["super_admin", "hospital_admin", "doctor", "nurse"]))
):
    """
    Patient 360 View: Consolidated history across appointments, EMRs,
    prescriptions, lab orders, admissions, invoices, and documents.
    """
    patient = db.query(Patient).filter(Patient.id == id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
        
    appointments = db.query(Appointment).filter(Appointment.patient_id == id).order_by(desc(Appointment.appointment_date)).all()
    emr_records = db.query(EMRRecord).filter(EMRRecord.patient_id == id).order_by(desc(EMRRecord.visit_date)).all()
    admissions = db.query(Admission).filter(Admission.patient_id == id).order_by(desc(Admission.admission_date)).all()
    prescriptions = db.query(Prescription).filter(Prescription.patient_id == id).order_by(desc(Prescription.issue_date)).all()
    lab_orders = db.query(LabOrder).filter(LabOrder.patient_id == id).order_by(desc(LabOrder.order_date)).all()
    invoices = db.query(Invoice).filter(Invoice.patient_id == id).order_by(desc(Invoice.issue_date)).all()
    documents = db.query(PatientDocument).filter(PatientDocument.patient_id == id).order_by(desc(PatientDocument.upload_date)).all()
    
    return {
        "patient": patient,
        "appointments": appointments,
        "emr_records": emr_records,
        "admissions": admissions,
        "prescriptions": prescriptions,
        "lab_orders": lab_orders,
        "invoices": invoices,
        "documents": documents
    }

@router.post("/{id}/documents", response_model=PatientDocumentOut)
def upload_patient_document(
    id: int,
    doc_in: PatientDocumentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["super_admin", "hospital_admin", "doctor", "nurse"]))
):
    """Attach document or medical report to patient record."""
    patient = db.query(Patient).filter(Patient.id == id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
        
    doc = PatientDocument(
        patient_id=id,
        file_name=doc_in.file_name,
        file_type=doc_in.file_type,
        file_size=doc_in.file_size,
        document_category=doc_in.document_category,
        description=doc_in.description
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    
    record_audit(
        db, current_user, "UPLOAD_DOCUMENT", "Patients",
        record_id=str(doc.id),
        details=f"Uploaded {doc.file_name} for patient {patient.patient_id}"
    )
    return doc
