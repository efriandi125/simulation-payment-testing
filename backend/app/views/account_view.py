from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator


class AccountCreate(BaseModel):
    """[V] View — Skema input pendaftaran rekening baru."""

    account_number: str = Field(..., examples=["1234567890"])
    account_name: str = Field(..., examples=["Budi Santoso"])
    bank_code: str = Field("BCA", examples=["BCA"])
    is_active: bool = True

    @field_validator("account_number")
    @classmethod
    def digits_only(cls, v: str) -> str:
        v = v.strip()
        if not v.isdigit() or not (5 <= len(v) <= 20):
            raise ValueError("account_number harus angka, 5-20 digit")
        return v

    @field_validator("bank_code")
    @classmethod
    def upper_bank(cls, v: str) -> str:
        return v.strip().upper()


class AccountOut(BaseModel):
    """[V] View — Skema output data rekening terdaftar."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    account_number: str
    account_name: str
    bank_code: str
    is_active: bool
    created_at: datetime
