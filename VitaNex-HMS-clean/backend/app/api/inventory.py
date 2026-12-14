from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Body, status
from sqlalchemy.orm import Session
from sqlalchemy import desc
from app.core.database import get_db
from app.core.dependencies import get_current_user, require_roles
from app.models.models import User, InventoryItem, Supplier, PurchaseOrder, PurchaseOrderItem, Equipment
from app.schemas.schemas import (
    InventoryItemOut, SupplierOut, PurchaseOrderOut, EquipmentOut
)

router = APIRouter(prefix="/inventory", tags=["Inventory & Procurement"], dependencies=[Depends(require_roles(["super_admin", "hospital_admin", "accountant", "pharmacist", "lab_technician", "radiology_technician"]))])

@router.get("/items", response_model=List[InventoryItemOut])
def list_inventory_items(
    category: Optional[str] = Query(None),
    low_stock_only: Optional[bool] = Query(False),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List medical supplies, PPE, consumables, and surgical items."""
    query = db.query(InventoryItem).filter(InventoryItem.is_active == True)
    if category and isinstance(category, str):
        query = query.filter(InventoryItem.category == category)
    if low_stock_only is True:
        query = query.filter(InventoryItem.current_stock <= InventoryItem.reorder_level)
    return query.all()

@router.get("/suppliers", response_model=List[SupplierOut])
def list_suppliers(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """List approved pharmaceutical and medical supply vendors."""
    return db.query(Supplier).filter(Supplier.is_active == True).all()

@router.get("/equipment", response_model=List[EquipmentOut])
def list_equipment(
    department_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List hospital biomedical assets, status, and maintenance schedules."""
    query = db.query(Equipment)
    if department_id and isinstance(department_id, int):
        query = query.filter(Equipment.department_id == department_id)
    return query.all()

@router.get("/purchase-orders", response_model=List[PurchaseOrderOut])
def list_purchase_orders(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """List procurement purchase orders."""
    return db.query(PurchaseOrder).order_by(desc(PurchaseOrder.order_date)).all()


@router.post("/items", response_model=InventoryItemOut, status_code=status.HTTP_201_CREATED)
def create_inventory_item(
    payload: dict = Body(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["super_admin", "hospital_admin"])),
):
    """Create an inventory item using validated, normalized fields."""
    name = str(payload.get("name", "")).strip()
    if not name:
        raise HTTPException(status_code=422, detail="Item name is required")
    import re
    from datetime import datetime
    from app.core.dependencies import record_audit
    base_code = re.sub(r"[^A-Z0-9]+", "-", name.upper()).strip("-")[:18] or "ITEM"
    item_code = f"VN-{base_code}"
    suffix = 1
    while db.query(InventoryItem).filter(InventoryItem.item_code == item_code).first():
        suffix += 1
        item_code = f"VN-{base_code[:14]}-{suffix}"
    try:
        current_stock = max(0, int(payload.get("quantity_in_stock", payload.get("current_stock", 0))))
        minimum_stock = max(0, int(payload.get("minimum_stock_level", payload.get("minimum_stock", 10))))
        unit_cost = max(0.0, float(payload.get("unit_price", payload.get("unit_cost", 0)) or 0))
    except (TypeError, ValueError):
        raise HTTPException(status_code=422, detail="Stock quantities and unit price must be valid numbers")
    item = InventoryItem(
        item_code=item_code,
        name=name,
        category=str(payload.get("category", "Consumables")),
        unit_of_measure=str(payload.get("unit", payload.get("unit_of_measure", "units"))),
        current_stock=current_stock,
        minimum_stock=minimum_stock,
        reorder_level=minimum_stock,
        unit_cost=unit_cost,
        location_rack=str(payload.get("location", payload.get("location_rack", "Unassigned"))),
        is_active=True,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    record_audit(db, current_user, "CREATE_INVENTORY_ITEM", "Inventory", record_id=str(item.id), details=f"Created inventory item {item.name}")
    return item
