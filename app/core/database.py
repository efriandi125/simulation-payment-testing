from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import declarative_base, sessionmaker

from app.core.config import settings

is_sqlite = settings.DATABASE_URL.startswith("sqlite")
connect_args = {"check_same_thread": False} if is_sqlite else {}

engine = create_engine(
    settings.DATABASE_URL,
    connect_args=connect_args,
    pool_pre_ping=not is_sqlite,
)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
Base = declarative_base()


def ensure_schema_columns() -> None:
    inspector = inspect(engine)
    if "transactions" in inspector.get_table_names():
        existing_cols = {c["name"] for c in inspector.get_columns("transactions")}
        if "description" not in existing_cols:
            with engine.begin() as conn:
                conn.execute(
                    text("ALTER TABLE transactions ADD COLUMN description VARCHAR(255)")
                )


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
