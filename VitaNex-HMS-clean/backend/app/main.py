from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.database import engine, Base, SessionLocal
from app.core.seed_data import seed_database

# Import all API routers
from app.api.auth import router as auth_router
from app.api.dashboard import router as dashboard_router
from app.api.patients import router as patients_router
from app.api.appointments import router as appointments_router
from app.api.doctors_staff import router as staff_router
from app.api.emr import router as emr_router
from app.api.opd import router as opd_router
from app.api.inpatient import router as inpatient_router
from app.api.emergency import router as emergency_router
from app.api.laboratory import router as laboratory_router
from app.api.pharmacy import router as pharmacy_router
from app.api.billing import router as billing_router
from app.api.radiology import router as radiology_router
from app.api.inventory import router as inventory_router
from app.api.departments import router as departments_router
from app.api.reports import router as reports_router
from app.api.notifications import router as notifications_router
from app.api.settings import router as settings_router
from app.api.audit_logs import router as audit_logs_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Development convenience only. Production schema changes must be applied with Alembic,
    # and production accounts/data must be provisioned explicitly rather than seeded on startup.
    if settings.ENVIRONMENT != "production":
        Base.metadata.create_all(bind=engine)
        db = SessionLocal()
        try:
            seed_database(db)
        finally:
            db.close()
    yield
    # Shutdown logic if any

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Production-Grade Multi-Department Smart Hospital Management System API",
    version=settings.VERSION,
    lifespan=lifespan
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API v1 Routers
api_v1_prefix = settings.API_V1_STR
app.include_router(auth_router, prefix=api_v1_prefix)
app.include_router(dashboard_router, prefix=api_v1_prefix)
app.include_router(patients_router, prefix=api_v1_prefix)
app.include_router(appointments_router, prefix=api_v1_prefix)
app.include_router(staff_router, prefix=api_v1_prefix)
app.include_router(emr_router, prefix=api_v1_prefix)
app.include_router(opd_router, prefix=api_v1_prefix)
app.include_router(inpatient_router, prefix=api_v1_prefix)
app.include_router(emergency_router, prefix=api_v1_prefix)
app.include_router(laboratory_router, prefix=api_v1_prefix)
app.include_router(pharmacy_router, prefix=api_v1_prefix)
app.include_router(billing_router, prefix=api_v1_prefix)
app.include_router(radiology_router, prefix=api_v1_prefix)
app.include_router(inventory_router, prefix=api_v1_prefix)
app.include_router(departments_router, prefix=api_v1_prefix)
app.include_router(reports_router, prefix=api_v1_prefix)
app.include_router(notifications_router, prefix=api_v1_prefix)
app.include_router(settings_router, prefix=api_v1_prefix)
app.include_router(audit_logs_router, prefix=api_v1_prefix)

@app.get("/")
def root():
    return {
        "system": settings.PROJECT_NAME,
        "tagline": settings.TAGLINE,
        "status": "Online",
        "version": settings.VERSION,
        "api_docs": "/docs",
        "openapi_url": "/openapi.json"
    }
