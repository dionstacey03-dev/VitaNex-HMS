from datetime import datetime, timezone, date, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import desc
from app.core.database import get_db
from app.core.dependencies import get_current_user, require_roles, record_audit
from app.models.models import User, Invoice, InvoiceItem, Payment, Patient, Admission
from app.schemas.schemas import (
    InvoiceOut, InvoiceCreate, PaymentOut, PaymentCreate
)

router = APIRouter(prefix="/billing", tags=["Billing & Payments"], dependencies=[Depends(require_roles(["super_admin", "hospital_admin", "accountant"]))])

def generate_invoice_number(db: Session) -> str:
    """Generate next sequential invoice number: VN-INV-YYYY-XXXX"""
    year = date.today().year
    prefix = f"VN-INV-{year}-"
    last_inv = db.query(Invoice).filter(Invoice.invoice_number.like(f"{prefix}%")).order_by(desc(Invoice.id)).first()
    if last_inv and last_inv.invoice_number:
        try:
            seq = int(last_inv.invoice_number.split("-")[-1]) + 1
        except ValueError:
            seq = 1
    else:
        seq = 1
    return f"{prefix}{seq:04d}"

def generate_receipt_number(db: Session) -> str:
    """Generate next sequential receipt number: VN-RCP-YYYY-XXXX"""
    year = date.today().year
    prefix = f"VN-RCP-{year}-"
    last_rcp = db.query(Payment).filter(Payment.receipt_number.like(f"{prefix}%")).order_by(desc(Payment.id)).first()
    if last_rcp and last_rcp.receipt_number:
        try:
            seq = int(last_rcp.receipt_number.split("-")[-1]) + 1
        except ValueError:
            seq = 1
    else:
        seq = 1
    return f"{prefix}{seq:04d}"

@router.get("/invoices", response_model=List[InvoiceOut])
def list_invoices(
    patient_id: Optional[int] = Query(None),
    status: Optional[str] = Query(None),
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List patient invoices with status and payment tracking."""
    query = db.query(Invoice)
    if patient_id and isinstance(patient_id, int):
        query = query.filter(Invoice.patient_id == patient_id)
    if status and isinstance(status, str):
        query = query.filter(Invoice.status == status)
    s = skip if isinstance(skip, int) else 0
    l = limit if isinstance(limit, int) else 100
    return query.order_by(desc(Invoice.created_at)).offset(s).limit(l).all()

@router.post("/invoices", response_model=InvoiceOut, status_code=status.HTTP_201_CREATED)
def create_invoice(
    inv_in: InvoiceCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["super_admin", "hospital_admin", "accountant"]))
):
    """Create a detailed patient invoice with automated tax, discounts, and item calculations."""
    patient = db.query(Patient).filter(Patient.id == inv_in.patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
        
    subtotal = sum(item.quantity * item.unit_price for item in inv_in.items)
    discount_amount = (subtotal * inv_in.discount_percent) / 100.0
    taxable_amount = max(0.0, subtotal - discount_amount)
    tax_amount = (taxable_amount * inv_in.tax_percent) / 100.0
    grand_total = max(0.0, taxable_amount + tax_amount - inv_in.insurance_covered)
    
    inv_num = generate_invoice_number(db)
    due = inv_in.due_date or (date.today() + timedelta(days=15))
    
    invoice = Invoice(
        invoice_number=inv_num,
        patient_id=inv_in.patient_id,
        admission_id=inv_in.admission_id,
        subtotal=round(subtotal, 2),
        discount_amount=round(discount_amount, 2),
        discount_percent=inv_in.discount_percent,
        tax_amount=round(tax_amount, 2),
        tax_percent=inv_in.tax_percent,
        insurance_covered=round(inv_in.insurance_covered, 2),
        grand_total=round(grand_total, 2),
        paid_amount=0.0,
        balance_amount=round(grand_total, 2),
        status="Issued" if grand_total > 0 else "Paid",
        issue_date=date.today(),
        due_date=due,
        notes=inv_in.notes
    )
    db.add(invoice)
    db.flush()
    
    for item in inv_in.items:
        i_item = InvoiceItem(
            invoice_id=invoice.id,
            item_type=item.item_type,
            description=item.description,
            quantity=item.quantity,
            unit_price=item.unit_price,
            total_price=item.quantity * item.unit_price,
            reference_id=item.reference_id
        )
        db.add(i_item)
        
    db.commit()
    db.refresh(invoice)
    
    record_audit(
        db, current_user, "CREATE_INVOICE", "Billing",
        record_id=invoice.invoice_number,
        details=f"Issued invoice {invoice.invoice_number} (${invoice.grand_total:.2f}) to {patient.first_name} {patient.last_name}"
    )
    return invoice

@router.get("/invoices/{id}", response_model=InvoiceOut)
def get_invoice(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Retrieve full invoice breakdown including line items and recorded payments."""
    invoice = db.query(Invoice).filter(Invoice.id == id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return invoice

@router.post("/payments", response_model=PaymentOut, status_code=status.HTTP_201_CREATED)
def record_payment(
    pay_in: PaymentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["super_admin", "hospital_admin", "accountant"]))
):
    """Process and record a payment against an outstanding invoice."""
    invoice = db.query(Invoice).filter(Invoice.id == pay_in.invoice_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
        
    if pay_in.amount_paid <= 0:
        raise HTTPException(status_code=400, detail="Payment amount must be greater than zero")
        
    pay_num = f"VN-PAY-{date.today().year}-{db.query(Payment).count() + 1:04d}"
    rcp_num = generate_receipt_number(db)
    
    payment = Payment(
        payment_number=pay_num,
        invoice_id=invoice.id,
        patient_id=invoice.patient_id,
        amount_paid=pay_in.amount_paid,
        payment_method=pay_in.payment_method,
        payment_date=datetime.now(timezone.utc),
        transaction_reference=pay_in.transaction_reference,
        received_by=current_user.id,
        receipt_number=rcp_num,
        notes=pay_in.notes
    )
    db.add(payment)
    
    # Update Invoice Balance
    invoice.paid_amount = round(invoice.paid_amount + pay_in.amount_paid, 2)
    invoice.balance_amount = round(max(0.0, invoice.grand_total - invoice.paid_amount), 2)
    
    if invoice.balance_amount == 0.0:
        invoice.status = "Paid"
    else:
        invoice.status = "Partially_Paid"
        
    db.commit()
    db.refresh(payment)
    
    record_audit(
        db, current_user, "RECORD_PAYMENT", "Billing",
        record_id=payment.receipt_number,
        details=f"Received payment of ${payment.amount_paid:.2f} for Invoice {invoice.invoice_number} via {payment.payment_method}"
    )
    return payment

@router.get("/receipt/{payment_id}")
def get_payment_receipt(
    payment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Printable payment receipt data with hospital seal and transaction breakdown."""
    payment = db.query(Payment).filter(Payment.id == payment_id).first()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
        
    invoice = payment.invoice
    patient = payment.patient
    cashier = payment.cashier
    
    return {
        "receipt_number": payment.receipt_number,
        "payment_date": payment.payment_date,
        "payment_method": payment.payment_method,
        "transaction_reference": payment.transaction_reference,
        "amount_paid": payment.amount_paid,
        "invoice_number": invoice.invoice_number if invoice else "",
        "invoice_total": invoice.grand_total if invoice else 0.0,
        "remaining_balance": invoice.balance_amount if invoice else 0.0,
        "patient_id": patient.patient_id if patient else "",
        "patient_name": f"{patient.first_name} {patient.last_name}" if patient else "",
        "cashier_name": cashier.full_name if cashier else "Staff Cashier"
    }
