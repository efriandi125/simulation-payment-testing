# Mock Payment Gateway — Full-Stack (React 19 + FastAPI MVC + PostgreSQL)

Aplikasi **Mock Payment Gateway** untuk pengujian pembayaran dan validasi nomor rekening secara real-time, terbagi menjadi dua folder terpisah:
- **`backend/`** — REST API menggunakan **FastAPI (MVC Architecture)** + **PostgreSQL** (`port 8020`)
- **`frontend/`** — Dashboard & Simulator menggunakan **React JS terbaru (React 19 + Vite)** (`port 5030`)

## Aturan Validasi Pembayaran
- Nomor rekening **terdaftar & aktif** di database → response **success** (`200 OK` / `PAYMENT_SUCCESS`)
- Nomor rekening **tidak terdaftar** atau bank tidak sesuai → response **failed** (`404 Not Found` / `ACCOUNT_NOT_FOUND`)
- Nomor rekening terdaftar namun **nonaktif** → response **failed** (`422 Unprocessable Entity` / `ACCOUNT_INACTIVE`)
- Seluruh percobaan pembayaran (sukses maupun gagal) otomatis tercatat di tabel `transactions`.

---

## Struktur Proyek

```text
mock-payment-gateway/
├── backend/                     # FastAPI + SQLAlchemy + PostgreSQL (Port 8020)
│   ├── main.py                  # Entrypoint uvicorn
│   ├── requirements.txt
│   ├── .env
│   ├── .env.example
│   ├── tests/                   # Unit test pytest
│   └── app/
│       ├── main.py              # Inisialisasi FastAPI, CORS, lifespan, & router
│       ├── core/                # Konfigurasi .env, koneksi DB, & initial seeder
│       ├── models/              # [M] Model SQLAlchemy (Account & Transaction)
│       ├── views/               # [V] Skema Pydantic request/response
│       ├── controllers/         # [C] Logika bisnis & validasi rekening
│       └── routes/              # Endpoint HTTP (/api/v1/payments & /api/v1/accounts)
└── frontend/                    # React 19 + Vite (Port 5030)
    ├── index.html
    ├── package.json
    ├── vite.config.js           # Server port 5030 + proxy /api & /health ke :8020
    └── src/
        ├── api/gatewayApi.js    # Client HTTP ke backend FastAPI
        ├── components/          # Simulator, Riwayat Transaksi, Manajemen Rekening, Metrik
        ├── utils/formatters.js  # Formatter Rupiah & tanggal
        └── App.jsx
```

---

## 1. Menjalankan Backend (`port 8020`)

Pastikan PostgreSQL sudah aktif dan database `payment_gateway_db` tersedia, lalu sesuaikan `backend/.env`:

```bash
cd backend
source env/bin/activate
uvicorn app.main:app --reload --port 8020
```

- Health Check: `http://localhost:8020/health`
- Swagger UI: `http://localhost:8020/docs`

Saat pertama kali dijalankan, tabel `accounts` & `transactions` dibuat otomatis dan diisi data awal:

| No. Rekening | Nama Pemilik      | Bank    | Aktif |
|--------------|-------------------|---------|-------|
| `1234567890` | Budi Santoso      | BCA     | Ya    |
| `0987654321` | Siti Aminah       | MANDIRI | Ya    |
| `1122334455` | Andi Wijaya       | BNI     | Ya    |
| `5566778899` | Rekening Nonaktif | BRI     | Tidak |

---

## 2. Menjalankan Frontend React (`port 5030`)

```bash
cd frontend
npm install
npm run dev
```

Aplikasi frontend berjalan di: **`http://localhost:5030`**

---

## 3. Endpoint API

- `POST /api/v1/payments` — Proses pembayaran masuk & validasi rekening
- `GET /api/v1/payments` — Daftar riwayat transaksi (opsional `?status=SUCCESS` atau `?status=FAILED`)
- `GET /api/v1/payments/{transaction_id}` — Cek detail status satu transaksi
- `POST /api/v1/payments/disbursements` — Cairkan dana ke rekening tujuan, status `DISBURSEMENT`, aman diulang dengan `reference_id` yang sama
- `POST /api/v1/payments/{transaction_id}/refund` — Refund penuh/sebagian, dicatat dengan status `REFUND` (satu kali per transaksi). Body: `amount`, `account_number`, `bank_code` (isi `WALLET` untuk refund ke saldo aplikasi merchant)
- `GET /api/v1/accounts` — Daftar rekening terdaftar
- `POST /api/v1/accounts` — Daftarkan rekening baru
- `DELETE /api/v1/accounts/{account_number}` — Hapus rekening

---

## 4. Menjalankan Unit Test Backend

```bash
cd backend
./env/bin/pytest -q
```
