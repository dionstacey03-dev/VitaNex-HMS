from datetime import datetime, timezone, date, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import desc
from app.core.database import get_db
from app.core.dependencies import get_current_user, require_roles, record_audit
from app.models.models import (
    User, MedicineCatalog, MedicineBatch, Prescription, PrescriptionItem,
    DispenseRecord, Patient, Invoice, InvoiceItem
)
from app.schemas.schemas import (
    MedicineCatalogOut, MedicineCatalogCreate, MedicineBatchOut, MedicineBatchCreate,
    PrescriptionOut, PrescriptionCreate, DispenseRequest
)

router = APIRouter(prefix="/pharmacy", tags=["Pharmacy Management"], dependencies=[Depends(require_roles(["super_admin", "hospital_admin", "doctor", "nurse", "pharmacist"]))])

def generate_prescription_number(db: Session) -> str:
    """Generate next sequential prescription number: VN-RX-YYYY-XXXX"""
    year = date.today().year
    prefix = f"VN-RX-{year}-"
    last_rx = db.query(Prescription).filter(Prescription.prescription_number.like(f"{prefix}%")).order_by(desc(Prescription.id)).first()
    if last_rx and last_rx.prescription_number:
        try:
            seq = int(last_rx.prescription_number.split("-")[-1]) + 1
        except ValueError:
            seq = 1
    else:
        seq = 1
    return f"{prefix}{seq:04d}"

@router.get("/medicines", response_model=List[MedicineCatalogOut])
def list_medicines(
    category: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List medicine catalog with stock batches, category, and pricing."""
    query = db.query(MedicineCatalog).filter(MedicineCatalog.is_active == True)
    if category and isinstance(category, str):
        query = query.filter(MedicineCatalog.category == category)
    if search and isinstance(search, str):
        search_fmt = f"%{search.strip()}%"
        query = query.filter(
            (MedicineCatalog.name.ilike(search_fmt)) |
            (MedicineCatalog.generic_name.ilike(search_fmt)) |
            (MedicineCatalog.medicine_code.ilike(search_fmt))
        )
    return query.all()

@router.post("/medicines", response_model=MedicineCatalogOut, status_code=status.HTTP_201_CREATED)
def create_medicine(
    med_in: MedicineCatalogCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["super_admin", "pharmacist"]))
):
    """Add a new pharmaceutical product to the hospital formulary."""
    med = MedicineCatalog(**med_in.model_dump())
    db.add(med)
    db.commit()
    db.refresh(med)
    record_audit(
        db, current_user, "CREATE_MEDICINE", "Pharmacy",
        record_id=med.medicine_code,
        details=f"Added {med.name} ({med.strength}) to formulary"
    )
    return med

@router.post("/batches", response_model=MedicineBatchOut, status_code=status.HTTP_201_CREATED)
def add_medicine_batch(
    batch_in: MedicineBatchCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["super_admin", "pharmacist"]))
):
    """Receive and record a new batch inventory shipment."""
    batch = MedicineBatch(**batch_in.model_dump())
    if batch.expiry_date <= date.today():
        batch.is_expired = True
    db.add(batch)
    db.commit()
    db.refresh(batch)
    return batch

@router.get("/prescriptions", response_model=List[PrescriptionOut])
def list_prescriptions(
    patient_id: Optional[int] = Query(None),
    status: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List medical prescriptions and dispensing statuses."""
    query = db.query(Prescription)
    if patient_id and isinstance(patient_id, int):
        query = query.filter(Prescription.patient_id == patient_id)
    if status and isinstance(status, str):
        query = query.filter(Prescription.status == status)
    return query.order_by(desc(Prescription.issue_date)).all()

@router.post("/prescriptions", response_model=PrescriptionOut, status_code=status.HTTP_201_CREATED)
def create_prescription(
    rx_in: PrescriptionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["super_admin", "doctor"]))
):
    """Doctor prescribes medications for a patient."""
    patient = db.query(Patient).filter(Patient.id == rx_in.patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
        
    rx_num = generate_prescription_number(db)
    prescription = Prescription(
        prescription_number=rx_num,
        patient_id=rx_in.patient_id,
        doctor_id=rx_in.doctor_id,
        emr_id=rx_in.emr_id,
        issue_date=datetime.now(timezone.utc),
        status="Prescribed",
        notes=rx_in.notes
    )
    db.add(prescription)
    db.flush()
    
    for item in rx_in.items:
        p_item = PrescriptionItem(
            prescription_id=prescription.id,
            medicine_id=item.medicine_id,
            dosage=item.dosage,
            frequency=item.frequency,
            duration=item.duration,
            instructions=item.instructions,
            quantity_prescribed=item.quantity_prescribed,
            quantity_dispensed=0,
            status="Pending"
        )
        db.add(p_item)
        
    db.commit()
    db.refresh(prescription)
    record_audit(
        db, current_user, "CREATE_PRESCRIPTION", "Pharmacy",
        record_id=prescription.prescription_number,
        details=f"Prescribed {len(rx_in.items)} medications for patient {patient.patient_id}"
    )
    return prescription

@router.post("/dispense")
def dispense_medicine(
    req: DispenseRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["super_admin", "pharmacist"]))
):
    """
    Dispense prescription items with inventory validation:
    Verifies batch availability, checks expiry date, deducts stock, and records transaction.
    """
    p_item = db.query(PrescriptionItem).filter(PrescriptionItem.id == req.prescription_item_id).first()
    if not p_item:
        raise HTTPException(status_code=404, detail="Prescription item not found")
        
    batch = db.query(MedicineBatch).filter(MedicineBatch.id == req.batch_id).first()
    if not batch:
        raise HTTPException(status_code=404, detail="Inventory batch not found")
        
    if batch.expiry_date <= date.today() or batch.is_expired:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Safety Alert: Batch {batch.batch_number} is expired (Expired: {batch.expiry_date}). Dispensing prohibited."
        )
        
    if batch.quantity_in_stock < req.quantity_to_dispense:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Insufficient inventory in batch {batch.batch_number}. Available: {batch.quantity_in_stock}, Requested: {req.quantity_to_dispense}."
        )
        
    # Deduct stock
    batch.quantity_in_stock -= req.quantity_to_dispense
    p_item.quantity_dispensed += req.quantity_to_dispense
    if p_item.quantity_dispensed >= p_item.quantity_prescribed:
        p_item.status = "Dispensed"
        
    med = db.query(MedicineCatalog).filter(MedicineCatalog.id == p_item.medicine_id).first()
    total_price = (med.unit_price if med else 10.0) * req.quantity_to_dispense
    
    dispense_record = DispenseRecord(
        prescription_id=req.prescription_id,
        prescription_item_id=req.prescription_item_id,
        medicine_id=p_item.medicine_id,
        batch_id=req.batch_id,
        pharmacist_id=current_user.id,
        quantity_dispensed=req.quantity_to_dispense,
        unit_price=med.unit_price if med else 10.0,
        total_amount=total_price,
        dispensed_at=datetime.now(timezone.utc)
    )
    db.add(dispense_record)
    
    # Check if prescription is fully dispensed
    rx = db.query(Prescription).filter(Prescription.id == req.prescription_id).first()
    if rx:
        remaining = db.query(PrescriptionItem).filter(
            PrescriptionItem.prescription_id == rx.id,
            PrescriptionItem.status != "Dispensed"
        ).count()
        if remaining == 0:
            rx.status = "Fully_Dispensed"
        else:
            rx.status = "Partially_Dispensed"
            
    db.commit()
    record_audit(
        db, current_user, "DISPENSE_MEDICINE", "Pharmacy",
        record_id=str(dispense_record.id),
        details=f"Dispensed {req.quantity_to_dispense} units of {med.name if med else 'medicine'} from Batch {batch.batch_number}"
    )
    return {
        "message": "Medicine dispensed successfully",
        "dispensed_quantity": req.quantity_to_dispense,
        "remaining_batch_stock": batch.quantity_in_stock,
        "total_amount": total_price
    }

@router.get("/alerts")
def get_pharmacy_alerts(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Retrieve safety alerts for low inventory stock and near-expiry medications."""
    today = date.today()
    ninety_days = today + timedelta(days=90)
    
    # Low stock items
    low_stock_items = []
    medicines = db.query(MedicineCatalog).filter(MedicineCatalog.is_active == True).all()
    for med in medicines:
        stock = sum(b.quantity_in_stock for b in med.batches if not b.is_expired and b.expiry_date > today)
        if stock <= med.reorder_level:
            low_stock_items.append({
                "medicine_id": med.id,
                "code": med.medicine_code,
                "name": med.name,
                "current_stock": stock,
                "reorder_level": med.reorder_level,
                "unit": med.dosage_form
            })
            
    # Expiring batches
    expiring_batches = db.query(MedicineBatch).filter(
        MedicineBatch.expiry_date <= ninety_days,
        MedicineBatch.quantity_in_stock > 0
    ).all()
    
    expiring_list = [
        {
            "batch_id": b.id,
            "medicine_name": b.medicine.name if b.medicine else "Unknown",
            "batch_number": b.batch_number,
            "expiry_date": b.expiry_date.strftime("%Y-%m-%d"),
            "days_remaining": (b.expiry_date - today).days,
            "quantity": b.quantity_in_stock,
            "is_expired": b.expiry_date <= today
        }
        for b in expiring_batches
    ]
    
    return {
        "low_stock_items": low_stock_items,
        "expiring_batches": expiring_list
    }
