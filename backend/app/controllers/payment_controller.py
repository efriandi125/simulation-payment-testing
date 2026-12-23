import uuid
from typing import Optional

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.account import Account
from app.models.transaction import Transaction
from app.views.payment_view import PaymentRequest, PaymentResponse, RefundRequest, DisbursementRequest


class PaymentController:
    """[C] Controller — Logika bisnis validasi rekening & pencatatan pembayaran."""

    @staticmethod
    def _record_failed(
        db: Session,
        req: PaymentRequest,
        code: str,
        message: str,
        http_status: int,
    ) -> tuple[int, PaymentResponse]:
        trx = Transaction(
            transaction_id=f"TRX-{uuid.uuid4().hex[:16].upper()}",
            reference_id=req.reference_id,
            account_number=req.account_number,
            bank_code=req.bank_code,
            amount=req.amount,
            description=req.description,
            status="FAILED",
            code=code,
            message=message,
        )
        db.add(trx)
        db.commit()
        body = PaymentResponse(
            status="failed",
            code=code,
            message=message,
            data={
                "transaction_id": trx.transaction_id,
                "reference_id": trx.reference_id,
                "description": trx.description,
            },
        )
        return http_status, body

    @staticmethod
    def create_payment(
        req: PaymentRequest, db: Session
    ) -> tuple[int, PaymentResponse]:
        account = db.scalar(
            select(Account).where(Account.account_number == req.account_number)
        )

        if account is None or (req.bank_code and account.bank_code != req.bank_code):
            return PaymentController._record_failed(
                db, req, "ACCOUNT_NOT_FOUND", "Nomor rekening tidak terdaftar", 404
            )

        if not account.is_active:
            return PaymentController._record_failed(
                db, req, "ACCOUNT_INACTIVE", "Rekening tidak aktif", 422
            )

        trx = Transaction(
            transaction_id=f"TRX-{uuid.uuid4().hex[:16].upper()}",
            reference_id=req.reference_id,
            account_number=account.account_number,
            bank_code=account.bank_code,
            amount=req.amount,
            description=req.description,
            status="SUCCESS",
            code="PAYMENT_SUCCESS",
            message="Pembayaran berhasil",
        )
        db.add(trx)
        db.commit()
        db.refresh(trx)

        response = PaymentResponse(
            status="success",
            code=trx.code,
            message=trx.message,
            data={
                "transaction_id": trx.transaction_id,
                "reference_id": trx.reference_id,
                "account_number": account.account_number,
                "account_name": account.account_name,
                "bank_code": account.bank_code,
                "amount": trx.amount,
                "description": trx.description,
                "created_at": trx.created_at.isoformat(),
            },
        )
        return 200, response

    @staticmethod
    def refund_payment(
        transaction_id: str, req: RefundRequest, db: Session
    ) -> tuple[int, PaymentResponse]:
        def failed(http_status: int, code: str, message: str):
            return http_status, PaymentResponse(status="failed", code=code, message=message)

        # Kunci transaksi asal supaya refund tidak tercatat dua kali
        original = db.scalar(
            select(Transaction)
            .where(Transaction.transaction_id == transaction_id)
            .with_for_update()
        )
        if original is None or original.status != "SUCCESS":
            return failed(404, "TRANSACTION_NOT_FOUND", "Transaksi asal tidak ditemukan")

        reference = f"RF-{transaction_id}"
        trx = db.scalar(
            select(Transaction).where(
                Transaction.reference_id == reference, Transaction.status == "REFUND"
            )
        )
        if trx is None:
            if req.amount > original.amount:
                return failed(422, "AMOUNT_TOO_LARGE", "Refund melebihi pembayaran")
            bank_code = req.bank_code.upper()
            # WALLET = saldo di aplikasi merchant, bukan rekening bank
            if bank_code != "WALLET":
                account = db.scalar(
                    select(Account).where(Account.account_number == req.account_number)
                )
                if account is None or account.bank_code != bank_code:
                    return failed(404, "ACCOUNT_NOT_FOUND", "Rekening refund tidak terdaftar")
                if not account.is_active:
                    return failed(422, "ACCOUNT_INACTIVE", "Rekening refund tidak aktif")
            trx = Transaction(
                transaction_id=f"TRX-{uuid.uuid4().hex[:16].upper()}",
                reference_id=reference,
                account_number=req.account_number,
                bank_code=bank_code,
                amount=req.amount,
                description=f"Refund {transaction_id}",
                status="REFUND",
                code="REFUND_SUCCESS",
                message="Refund berhasil",
            )
            db.add(trx)
            db.commit()

        return 200, PaymentResponse(
            status="success",
            code=trx.code,
            message=trx.message,
            data={"transaction_id": trx.transaction_id, "amount": trx.amount, "status": trx.status},
        )

    @staticmethod
    def disburse(req: DisbursementRequest, db: Session) -> tuple[int, PaymentResponse]:
        def failed(http_status: int, code: str, message: str):
            return http_status, PaymentResponse(status="failed", code=code, message=message)

        # Kunci rekening tujuan supaya reference_id yang sama tidak dicairkan dua kali
        account = db.scalar(
            select(Account).where(Account.account_number == req.account_number).with_for_update()
        )
        trx = db.scalar(
            select(Transaction).where(
                Transaction.reference_id == req.reference_id, Transaction.status == "DISBURSEMENT"
            )
        )
        if trx is None:
            if account is None or account.bank_code != req.bank_code.upper():
                return failed(404, "ACCOUNT_NOT_FOUND", "Rekening tujuan tidak terdaftar")
            if not account.is_active:
                return failed(422, "ACCOUNT_INACTIVE", "Rekening tujuan tidak aktif")
            trx = Transaction(
                transaction_id=f"TRX-{uuid.uuid4().hex[:16].upper()}",
                reference_id=req.reference_id,
                account_number=account.account_number,
                bank_code=account.bank_code,
                amount=req.amount,
                description="Penarikan saldo wallet",
                status="DISBURSEMENT",
                code="DISBURSEMENT_SUCCESS",
                message="Pencairan berhasil",
            )
            db.add(trx)
            db.commit()

        return 200, PaymentResponse(
            status="success",
            code=trx.code,
            message=trx.message,
            data={"transaction_id": trx.transaction_id, "amount": trx.amount, "status": trx.status},
        )

    @staticmethod
    def list_payments(
        db: Session, status: Optional[str] = None
    ) -> list[Transaction]:
        stmt = select(Transaction)
        if status and status.strip():
            stmt = stmt.where(Transaction.status == status.strip().upper())
        stmt = stmt.order_by(Transaction.created_at.desc(), Transaction.id.desc())
        return list(db.scalars(stmt).all())

    @staticmethod
    def get_payment(transaction_id: str, db: Session) -> PaymentResponse:
        trx = db.scalar(
            select(Transaction).where(Transaction.transaction_id == transaction_id)
        )
        if trx is None:
            raise HTTPException(status_code=404, detail="Transaksi tidak ditemukan")

        return PaymentResponse(
            status=trx.status.lower(),
            code=trx.code,
            message=trx.message,
            data={
                "transaction_id": trx.transaction_id,
                "reference_id": trx.reference_id,
                "account_number": trx.account_number,
                "bank_code": trx.bank_code,
                "amount": trx.amount,
                "description": trx.description,
                "created_at": trx.created_at.isoformat(),
            },
        )
