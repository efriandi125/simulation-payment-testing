from sqlalchemy import select

from app.core.database import SessionLocal
from app.models.account import Account

SEED_ACCOUNTS = [
    {"account_number": "1234567890", "account_name": "Budi Santoso", "bank_code": "BCA"},
    {"account_number": "0987654321", "account_name": "Siti Aminah", "bank_code": "MANDIRI"},
    {"account_number": "1122334455", "account_name": "Andi Wijaya", "bank_code": "BNI"},
    {
        "account_number": "5566778899",
        "account_name": "Rekening Nonaktif",
        "bank_code": "BRI",
        "is_active": False,
    },
]


def seed_initial_data() -> None:
    """Isi data rekening contoh jika tabel accounts masih kosong."""
    with SessionLocal() as db:
        if db.scalar(select(Account.id).limit(1)) is None:
            db.add_all(Account(**item) for item in SEED_ACCOUNTS)
            db.commit()
