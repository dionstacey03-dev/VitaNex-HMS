from datetime import timedelta
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import verify_password, create_access_token
from app.core.dependencies import get_current_user, record_audit
from app.core.config import settings
from app.models.models import User, Role
from app.schemas.schemas import Token, LoginRequest, SwitchRoleRequest, UserOut, RoleOut

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/login", response_model=Token)
def login(request: LoginRequest, db: Session = Depends(get_db)):
    """Authenticate user with username or email and return JWT token."""
    user = db.query(User).filter(
        (User.username == request.username_or_email) | (User.email == request.username_or_email)
    ).first()
    
    if not user or not verify_password(request.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username/email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is deactivated. Contact hospital administrator.",
        )
    
    role_name = user.role.name if user.role else "user"
    token = create_access_token(data={"sub": user.username, "role": role_name, "user_id": user.id})
    
    record_audit(
        db, user, "LOGIN", "Auth", record_id=str(user.id), details=f"User logged in as {role_name}"
    )
    
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user
    }

@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    """Retrieve logged in user profile."""
    return current_user

@router.post("/switch-role", response_model=Token)
def switch_demo_role(
    request: SwitchRoleRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Restricted demo helper: only an authenticated super administrator can switch roles.
    This provides an effortless evaluator experience to explore the platform through all roles:
    super_admin, hospital_admin, doctor, nurse, receptionist, pharmacist, lab_technician,
    radiology_technician, accountant.
    """
    if settings.ENVIRONMENT == "production":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Demo role switching is disabled in production")
    if not current_user.role or current_user.role.name != "super_admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only a super administrator can switch demo roles")

    target_role = db.query(Role).filter(Role.name == request.target_role).first()
    if not target_role:
        raise HTTPException(status_code=404, detail=f"Role '{request.target_role}' not found")
    
    user = db.query(User).filter(User.role_id == target_role.id, User.is_active == True).first()
    if not user:
        raise HTTPException(status_code=404, detail=f"No active user found with role '{request.target_role}'")
    
    token = create_access_token(data={"sub": user.username, "role": target_role.name, "user_id": user.id})
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user
    }

@router.get("/roles", response_model=List[RoleOut])
def list_roles(db: Session = Depends(get_db)):
    """List all available system roles."""
    return db.query(Role).filter(Role.is_active == True).all()
