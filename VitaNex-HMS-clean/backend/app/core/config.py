import os
import secrets
from typing import List


def _get_cors_origins() -> List[str]:
    raw_origins = os.getenv("CORS_ORIGINS", "")
    if raw_origins.strip():
        return [origin.strip().rstrip("/") for origin in raw_origins.split(",") if origin.strip()]
    if os.getenv("ENVIRONMENT", "development").lower() == "production":
        return []
    return [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]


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
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60"))

    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./vitanex_hms.db")
    AUTO_CREATE_SCHEMA: bool = os.getenv("AUTO_CREATE_SCHEMA", "false").lower() == "true"

    COUNTRY: str = os.getenv("COUNTRY", "Sri Lanka")
    CURRENCY: str = os.getenv("CURRENCY", "LKR")
    LOCALE: str = os.getenv("LOCALE", "en-LK")
    DATE_FORMAT: str = os.getenv("DATE_FORMAT", "DD/MM/YYYY")
    HOSPITAL_NAME: str = os.getenv("HOSPITAL_NAME", "VitaNex Demonstration Hospital")
    HOSPITAL_CODE: str = os.getenv("HOSPITAL_CODE", "VN-HMS-001")
    HOSPITAL_ADDRESS: str = os.getenv("HOSPITAL_ADDRESS", "Sri Lanka")
    HOSPITAL_PHONE: str = os.getenv("HOSPITAL_PHONE", "+94")
    HOSPITAL_EMAIL: str = os.getenv("HOSPITAL_EMAIL", "support@vitanex-hms.demo")
    HOSPITAL_TIMEZONE: str = os.getenv("HOSPITAL_TIMEZONE", "Asia/Colombo")

    CORS_ORIGINS: List[str] = _get_cors_origins()


settings = Settings()
