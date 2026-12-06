from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc
from app.core.database import get_db
from app.core.dependencies import get_current_user, require_roles
from app.models.models import User, AuditLog
from app.schemas.schemas import AuditLogOut

router = APIRouter(prefix="/audit-logs", tags=["Audit Logs"])

@router.get("", response_model=List[AuditLogOut])
def list_audit_logs(
    module: Optional[str] = Query(None),
    role: Optional[str] = Query(None),
    action: Optional[str] = Query(None),
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["super_admin", "hospital_admin"]))
):
    """Retrieve immutable audit log trail for governance, clinical safety, and security."""
    query = db.query(AuditLog)
    if module and isinstance(module, str):
        query = query.filter(AuditLog.module == module)
    if role and isinstance(role, str):
        query = query.filter(AuditLog.role == role)
    if action and isinstance(action, str):
        query = query.filter(AuditLog.action.ilike(f"%{action}%"))
    s = skip if isinstance(skip, int) else 0
    l = limit if isinstance(limit, int) else 100
    return query.order_by(desc(AuditLog.created_at)).offset(s).limit(l).all()
