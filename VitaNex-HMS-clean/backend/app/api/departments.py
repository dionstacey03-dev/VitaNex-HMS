from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.dependencies import get_current_user, require_roles, record_audit
from app.models.models import User, Department
from app.schemas.schemas import DepartmentOut, DepartmentCreate, DepartmentUpdate

router = APIRouter(prefix="/departments", tags=["Departments & Facilities"])

@router.get("", response_model=List[DepartmentOut])
def list_departments(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """List clinical and non-clinical hospital departments."""
    return db.query(Department).all()

@router.post("", response_model=DepartmentOut, status_code=status.HTTP_201_CREATED)
def create_department(
    dept_in: DepartmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["super_admin", "hospital_admin"]))
):
    """Register a new clinical department or facility unit."""
    existing = db.query(Department).filter(
        (Department.name == dept_in.name) | (Department.code == dept_in.code)
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Department with this name or code already exists")
        
    dept = Department(**dept_in.model_dump())
    db.add(dept)
    db.commit()
    db.refresh(dept)
    record_audit(
        db, current_user, "CREATE_DEPARTMENT", "Departments",
        record_id=dept.code,
        details=f"Created department {dept.name} ({dept.code})"
    )
    return dept

@router.put("/{id}", response_model=DepartmentOut)
def update_department(
    id: int,
    dept_in: DepartmentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["super_admin", "hospital_admin"]))
):
    """Update department info or active status."""
    dept = db.query(Department).filter(Department.id == id).first()
    if not dept:
        raise HTTPException(status_code=404, detail="Department not found")
        
    for field, val in dept_in.model_dump(exclude_unset=True).items():
        setattr(dept, field, val)
        
    db.commit()
    db.refresh(dept)
    return dept
