from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.controllers.account_controller import AccountController
from app.core.database import get_db
from app.views.account_view import AccountCreate, AccountOut

router = APIRouter(prefix="/accounts", tags=["Accounts"])


@router.get("", response_model=list[AccountOut])
def list_accounts(db: Session = Depends(get_db)):
    return AccountController.list_accounts(db)


@router.post("", response_model=AccountOut, status_code=201)
def register_account(payload: AccountCreate, db: Session = Depends(get_db)):
    return AccountController.register_account(payload, db)


@router.delete("/{account_number}", status_code=204)
def delete_account(account_number: str, db: Session = Depends(get_db)):
    AccountController.delete_account(account_number, db)
