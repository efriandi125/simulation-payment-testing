from typing import Optional

from fastapi import APIRouter, Depends, Query
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from app.controllers.payment_controller import PaymentController
from app.core.database import get_db
from app.views.payment_view import PaymentRequest, PaymentResponse, RefundRequest, DisbursementRequest, TransactionOut

router = APIRouter(prefix="/payments", tags=["Payments"])


@router.post(
    "",
    response_model=PaymentResponse,
    responses={404: {"model": PaymentResponse}, 422: {"model": PaymentResponse}},
)
def create_payment(req: PaymentRequest, db: Session = Depends(get_db)):
    http_status, body = PaymentController.create_payment(req, db)
    if http_status != 200:
        return JSONResponse(status_code=http_status, content=body.model_dump())
    return body


@router.get("", response_model=list[TransactionOut])
def list_payments(
    status: Optional[str] = Query(
        default=None, description="Filter berdasarkan status: SUCCESS, FAILED, atau REFUND"
    ),
    db: Session = Depends(get_db),
):
    return PaymentController.list_payments(db, status=status)


@router.get("/{transaction_id}", response_model=PaymentResponse)
def get_payment(transaction_id: str, db: Session = Depends(get_db)):
    return PaymentController.get_payment(transaction_id, db)


@router.post("/{transaction_id}/refund", response_model=PaymentResponse)
def refund_payment(transaction_id: str, req: RefundRequest, db: Session = Depends(get_db)):
    http_status, body = PaymentController.refund_payment(transaction_id, req, db)
    return JSONResponse(status_code=http_status, content=body.model_dump())


@router.post("/disbursements", response_model=PaymentResponse)
def disburse(req: DisbursementRequest, db: Session = Depends(get_db)):
    http_status, body = PaymentController.disburse(req, db)
    return JSONResponse(status_code=http_status, content=body.model_dump())
