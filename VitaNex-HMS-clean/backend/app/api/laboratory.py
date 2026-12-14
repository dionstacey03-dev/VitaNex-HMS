from datetime import datetime, timezone, date
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import desc
from app.core.database import get_db
from app.core.dependencies import get_current_user, require_roles, record_audit
from app.models.models import User, LabTestCatalog, LabOrder, LabResult, Patient
from app.schemas.schemas import (
    LabTestCatalogOut, LabOrderCreate, LabOrderOut, LabResultOut, LabResultEntry
)

router = APIRouter(prefix="/laboratory", tags=["Laboratory Management"], dependencies=[Depends(require_roles(["super_admin", "hospital_admin", "doctor", "nurse", "lab_technician"]))])

def generate_lab_order_number(db: Session) -> str:
    """Generate next sequential lab order number: VN-LAB-YYYY-XXXX"""
    year = date.today().year
    prefix = f"VN-LAB-{year}-"
    last_ord = db.query(LabOrder).filter(LabOrder.order_number.like(f"{prefix}%")).order_by(desc(LabOrder.id)).first()
    if last_ord and last_ord.order_number:
        try:
            seq = int(last_ord.order_number.split("-")[-1]) + 1
        except ValueError:
            seq = 1
    else:
        seq = 1
    return f"{prefix}{seq:04d}"

@router.get("/catalog", response_model=List[LabTestCatalogOut])
def list_test_catalog(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """List all available diagnostic laboratory tests."""
    return db.query(LabTestCatalog).filter(LabTestCatalog.is_active == True).all()

@router.get("/orders", response_model=List[LabOrderOut])
def list_lab_orders(
    status: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    patient_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List diagnostic laboratory test orders."""
    query = db.query(LabOrder)
    if status and isinstance(status, str):
        query = query.filter(LabOrder.status == status)
    if priority and isinstance(priority, str):
        query = query.filter(LabOrder.priority == priority)
    if patient_id and isinstance(patient_id, int):
        query = query.filter(LabOrder.patient_id == patient_id)
    return query.order_by(desc(LabOrder.order_date)).all()

@router.post("/orders", response_model=LabOrderOut, status_code=status.HTTP_201_CREATED)
def create_lab_order(
    order_in: LabOrderCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Order laboratory tests for a patient and instantiate pending result items."""
    patient = db.query(Patient).filter(Patient.id == order_in.patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
        
    tests = db.query(LabTestCatalog).filter(LabTestCatalog.id.in_(order_in.test_ids)).all()
    if not tests:
        raise HTTPException(status_code=400, detail="No valid test IDs provided")
        
    total_amount = sum(t.price for t in tests)
    ord_num = generate_lab_order_number(db)
    
    order = LabOrder(
        order_number=ord_num,
        patient_id=order_in.patient_id,
        doctor_id=order_in.doctor_id,
        order_date=datetime.now(timezone.utc),
        priority=order_in.priority,
        status="Ordered",
        total_amount=total_amount,
        notes=order_in.notes
    )
    db.add(order)
    db.flush()
    
    for t in tests:
        result = LabResult(
            order_id=order.id,
            test_id=t.id,
            patient_id=order_in.patient_id,
            parameter_name=t.test_name,
            measured_value="Pending",
            unit=t.units,
            reference_range=t.normal_range,
            is_abnormal=False,
            flag="Normal",
            status="Pending",
            sample_collected_at=datetime.now(timezone.utc)
        )
        db.add(result)
        
    db.commit()
    db.refresh(order)
    
    record_audit(
        db, current_user, "CREATE_LAB_ORDER", "Laboratory",
        record_id=order.order_number,
        details=f"Created lab order {order.order_number} ({len(tests)} tests) for {patient.first_name} {patient.last_name}"
    )
    return order

@router.patch("/orders/{id}/status", response_model=LabOrderOut)
def update_order_status(
    id: int,
    status_val: str = Query(..., description="Ordered, Sample_Collected, Processing, Completed, Cancelled"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Update lab order processing status."""
    order = db.query(LabOrder).filter(LabOrder.id == id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Lab order not found")
        
    order.status = status_val
    db.commit()
    db.refresh(order)
    return order

@router.post("/results/enter")
def enter_lab_results(
    entries: List[LabResultEntry],
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["super_admin", "lab_technician", "doctor"]))
):
    """Technician / Doctor enters test findings and signs off verified results."""
    updated_order_ids = set()
    for entry in entries:
        res = db.query(LabResult).filter(LabResult.id == entry.result_id).first()
        if res:
            res.measured_value = entry.measured_value
            res.is_abnormal = entry.is_abnormal
            res.flag = entry.flag
            res.remarks = entry.remarks
            res.status = "Completed"
            res.resulted_at = datetime.now(timezone.utc)
            res.technician_id = current_user.id
            updated_order_ids.add(res.order_id)
            
    # Check if all results in order are completed
    for ord_id in updated_order_ids:
        pending_items = db.query(LabResult).filter(
            LabResult.order_id == ord_id,
            LabResult.status == "Pending"
        ).count()
        if pending_items == 0:
            order = db.query(LabOrder).filter(LabOrder.id == ord_id).first()
            if order:
                order.status = "Completed"
                
    db.commit()
    record_audit(
        db, current_user, "ENTER_LAB_RESULTS", "Laboratory",
        details=f"Updated results for {len(entries)} laboratory parameters"
    )
    return {"message": "Laboratory results entered and verified successfully", "count": len(entries)}
