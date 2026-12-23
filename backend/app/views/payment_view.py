from datetime import datetime
from typing import Any, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator


class PaymentRequest(BaseModel):
    """[V] View — Skema request pembayaran masuk."""

    account_number: str = Field(..., examples=["1234567890"])
    amount: int = Field(..., gt=0, examples=[150000])
    bank_code: Optional[str] = Field(None, examples=["BCA"])
    reference_id: Optional[str] = Field(None, examples=["INV-2026-0001"])
    description: Optional[str] = Field(None, examples=["Pembayaran order #1"])

    @field_validator("account_number")
    @classmethod
    def clean_number(cls, v: str) -> str:
        return v.strip()

    @field_validator("bank_code")
    @classmethod
    def upper_bank(cls, v: Optional[str]) -> Optional[str]:
        return v.strip().upper() if v else v


class RefundRequest(BaseModel):
    amount: int = Field(..., gt=0)
    account_number: str
    bank_code: str


class DisbursementRequest(BaseModel):
    amount: int = Field(..., gt=0)
    account_number: str
    bank_code: str
    reference_id: str = Field(..., min_length=8, max_length=50)


class PaymentResponse(BaseModel):
    """[V] View — Skema response hasil pembayaran."""

    status: str  # success | failed
    code: str
    message: str
    data: Optional[dict[str, Any]] = None


class TransactionOut(BaseModel):
    """[V] View — Skema daftar log transaksi."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    transaction_id: str
    reference_id: Optional[str] = None
    account_number: str
    bank_code: Optional[str] = None
    amount: int
    description: Optional[str] = None
    status: str
    code: str
    message: str
    created_at: datetime
