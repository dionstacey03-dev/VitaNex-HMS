import os
import secrets
from typing import List

class Settings:
    PROJECT_NAME: str = "VitaNex HMS — Smart Hospital Management System"
    TAGLINE: str = "Smarter Care. Connected Health."
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development").lower()
    _configured_secret = os.getenv("SECRET_KEY")
    if ENVIRONMENT == "production" and not _configured_secret:
        raise RuntimeError("SECRET_KEY must be set when ENVIRONMENT=production")
    SECRET_KEY: str = _configured_secret or secrets.token_urlsafe(48)
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours
    
    # Defaults to SQLite for immediate local execution without external DB dependencies,
    # and supports PostgreSQL via DATABASE_URL environment variable
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL", 
        "sqlite:///./vitanex_hms.db"
    )
    
    HOSPITAL_NAME: str = "VitaNex Memorial Hospital & Research Center"
    HOSPITAL_CODE: str = "VN-HMS-001"
    HOSPITAL_ADDRESS: str = "742 Evergreen Healthcare Blvd, Medical District, NY 10001"
    HOSPITAL_PHONE: str = "+1 (800) 848-2639"
    HOSPITAL_EMAIL: str = "support@vitanex-hms.health"
    HOSPITAL_TIMEZONE: str = os.getenv("HOSPITAL_TIMEZONE", "America/New_York")
    
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000"
    ]

settings = Settings()
