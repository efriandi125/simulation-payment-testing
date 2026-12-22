from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.account import Account
from app.views.account_view import AccountCreate


class AccountController:
    """[C] Controller — Logika bisnis pengelolaan rekening payment gateway."""

    @staticmethod
    def list_accounts(db: Session) -> list[Account]:
        return list(db.scalars(select(Account).order_by(Account.id)).all())

    @staticmethod
    def register_account(payload: AccountCreate, db: Session) -> Account:
        exists = db.scalar(
            select(Account).where(Account.account_number == payload.account_number)
        )
        if exists:
            raise HTTPException(status_code=409, detail="Nomor rekening sudah terdaftar")

        account = Account(**payload.model_dump())
        db.add(account)
        db.commit()
        db.refresh(account)
        return account

    @staticmethod
    def delete_account(account_number: str, db: Session) -> None:
        account = db.scalar(
            select(Account).where(Account.account_number == account_number.strip())
        )
        if account is None:
            raise HTTPException(status_code=404, detail="Rekening tidak ditemukan")
        db.delete(account)
        db.commit()
