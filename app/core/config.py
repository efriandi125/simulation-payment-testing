import os
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent.parent
load_dotenv(BASE_DIR / ".env", override=False)

DEFAULT_POSTGRES_URL = (
    "postgresql+psycopg2://postgres:odoo@localhost:5432/payment_gateway_db"
)


def _normalize_database_url(raw_url: str) -> str:
    url = raw_url.strip()
    if url.startswith("postgres://"):
        return url.replace("postgres://", "postgresql+psycopg2://", 1)
    if url.startswith("postgresql://"):
        return url.replace("postgresql://", "postgresql+psycopg2://", 1)
    return url


class Settings:
    APP_TITLE: str = "Mock Payment Gateway (MVC Architecture)"
    APP_DESCRIPTION: str = (
        "Payment gateway palsu untuk testing. Sukses jika nomor rekening terdaftar & aktif di database PostgreSQL."
    )
    APP_VERSION: str = "1.0.0"
    DATABASE_URL: str = _normalize_database_url(
        os.getenv("DATABASE_URL", DEFAULT_POSTGRES_URL)
    )
    CORS_ORIGINS: list[str] = ["*"]


settings = Settings()
