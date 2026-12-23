import os
import tempfile

# Pakai database sementara, harus di-set sebelum import app
_tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp.name}"

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402

def test_registered_account_success():
    with TestClient(app) as c:
        r = c.post("/api/v1/payments", json={"account_number": "1234567890", "amount": 100000, "reference_id": "INV-1"})
        assert r.status_code == 200
        body = r.json()
        assert body["status"] == "success"
        assert body["data"]["account_name"] == "Budi Santoso"
        assert body["data"]["transaction_id"].startswith("TRX-")


def test_unregistered_account_failed():
    with TestClient(app) as c:
        r = c.post("/api/v1/payments", json={"account_number": "9999999999", "amount": 5000})
        assert r.status_code == 404
        assert r.json()["code"] == "ACCOUNT_NOT_FOUND"


def test_inactive_account_failed():
    with TestClient(app) as c:
        r = c.post("/api/v1/payments", json={"account_number": "5566778899", "amount": 5000})
        assert r.status_code == 422
        assert r.json()["code"] == "ACCOUNT_INACTIVE"


def test_bank_code_mismatch():
    with TestClient(app) as c:
        r = c.post("/api/v1/payments", json={"account_number": "1234567890", "amount": 5000, "bank_code": "BNI"})
        assert r.status_code == 404


def test_invalid_amount_rejected():
    with TestClient(app) as c:
        r = c.post("/api/v1/payments", json={"account_number": "1234567890", "amount": 0})
        assert r.status_code == 422


def test_register_then_pay_then_lookup():
    with TestClient(app) as c:
        assert c.post("/api/v1/accounts", json={"account_number": "7777788888", "account_name": "Test"}).status_code == 201
        assert c.post("/api/v1/accounts", json={"account_number": "7777788888", "account_name": "Test"}).status_code == 409
        r = c.post("/api/v1/payments", json={"account_number": "7777788888", "amount": 1000})
        assert r.status_code == 200
        trx_id = r.json()["data"]["transaction_id"]
        assert c.get(f"/api/v1/payments/{trx_id}").json()["status"] == "success"
        assert c.delete("/api/v1/accounts/7777788888").status_code == 204
        assert c.post("/api/v1/payments", json={"account_number": "7777788888", "amount": 1000}).status_code == 404


def test_partial_refund_is_recorded_once():
    with TestClient(app) as c:
        paid = c.post("/api/v1/payments", json={"account_number": "1234567890", "amount": 100000})
        url = f"/api/v1/payments/{paid.json()['data']['transaction_id']}/refund"
        body = {"amount": 70000, "account_number": "1234567890", "bank_code": "BCA"}
        first, second = c.post(url, json=body), c.post(url, json=body)
        assert first.status_code == second.status_code == 200
        assert first.json()["data"]["status"] == "REFUND"
        assert first.json()["data"]["transaction_id"] == second.json()["data"]["transaction_id"]


def test_refund_rejects_excess_and_unknown():
    with TestClient(app) as c:
        paid = c.post("/api/v1/payments", json={"account_number": "1234567890", "amount": 1000})
        trx = paid.json()["data"]["transaction_id"]
        body = {"amount": 2000, "account_number": "1234567890", "bank_code": "BCA"}
        assert c.post(f"/api/v1/payments/{trx}/refund", json=body).status_code == 422
        assert c.post("/api/v1/payments/TRX-TIDAKADA/refund", json=body).status_code == 404


def test_refund_to_wallet():
    with TestClient(app) as c:
        paid = c.post("/api/v1/payments", json={"account_number": "1234567890", "amount": 1000})
        trx = paid.json()["data"]["transaction_id"]
        r = c.post(f"/api/v1/payments/{trx}/refund",
                   json={"amount": 1000, "account_number": "WALLET-1", "bank_code": "WALLET"})
        assert r.status_code == 200
        assert r.json()["data"]["status"] == "REFUND"


def test_disbursement_is_idempotent():
    with TestClient(app) as c:
        body = {"amount": 5000, "account_number": "1234567890", "bank_code": "BCA", "reference_id": "WD-TEST-0001"}
        first = c.post("/api/v1/payments/disbursements", json=body)
        second = c.post("/api/v1/payments/disbursements", json=body)
        assert first.json()["data"]["status"] == "DISBURSEMENT"
        assert first.json()["data"]["transaction_id"] == second.json()["data"]["transaction_id"]
