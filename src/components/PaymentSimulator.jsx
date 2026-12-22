import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  FileJson,
  Receipt,
  Send,
  Sparkles,
  Wand2,
  XCircle,
} from 'lucide-react'
import {
  BANK_OPTIONS,
  formatDateTime,
  formatRupiah,
  generateReferenceId,
  getBankTheme,
} from '../utils/formatters'

const QUICK_AMOUNTS = [50000, 150000, 500000, 1250000]

export default function PaymentSimulator({
  accounts,
  prefillAccount,
  onClearPrefill,
  onSubmitPayment,
  isSubmitting,
  lastResult,
}) {
  const [accountNumber, setAccountNumber] = useState('1234567890')
  const [amount, setAmount] = useState('150000')
  const [bankCode, setBankCode] = useState('')
  const [referenceId, setReferenceId] = useState(() => generateReferenceId())
  const [description, setDescription] = useState('Pembayaran pesanan pengujian')
  const [viewMode, setViewMode] = useState('receipt') // receipt | json
  const [copiedId, setCopiedId] = useState(false)
  const [formError, setFormError] = useState('')

  useEffect(() => {
    if (prefillAccount) {
      setAccountNumber(prefillAccount.account_number)
      setBankCode(prefillAccount.bank_code || '')
      setReferenceId(generateReferenceId())
      setFormError('')
      onClearPrefill?.()
    }
  }, [prefillAccount, onClearPrefill])

  const applyScenario = (scenario) => {
    setFormError('')
    setReferenceId(generateReferenceId())
    if (scenario === 'success') {
      const firstActive = accounts.find((a) => a.is_active)
      setAccountNumber(firstActive ? firstActive.account_number : '1234567890')
      setBankCode(firstActive ? firstActive.bank_code : 'BCA')
      setAmount('150000')
      setDescription('Simulasi pembayaran sukses (200 OK)')
    } else if (scenario === 'not_found') {
      setAccountNumber('9999999999')
      setBankCode('BCA')
      setAmount('75000')
      setDescription('Simulasi rekening tidak terdaftar (404)')
    } else if (scenario === 'inactive') {
      const firstInactive = accounts.find((a) => !a.is_active)
      setAccountNumber(firstInactive ? firstInactive.account_number : '5566778899')
      setBankCode(firstInactive ? firstInactive.bank_code : 'BRI')
      setAmount('200000')
      setDescription('Simulasi rekening nonaktif (422)')
    } else if (scenario === 'mismatch') {
      const firstActive = accounts.find((a) => a.is_active)
      const targetBank =
        firstActive?.bank_code === 'BNI' ? 'BCA' : 'BNI'
      setAccountNumber(firstActive ? firstActive.account_number : '1234567890')
      setBankCode(targetBank)
      setAmount('100000')
      setDescription('Simulasi kode bank tidak sesuai (404)')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFormError('')

    const cleanAcc = accountNumber.trim()
    const numericAmount = Number(amount)

    if (!cleanAcc) {
      setFormError('Nomor rekening wajib diisi.')
      return
    }
    if (!Number.isInteger(numericAmount) || numericAmount <= 0) {
      setFormError('Nominal pembayaran harus berupa angka bulat lebih dari Rp 0.')
      return
    }

    const payload = {
      account_number: cleanAcc,
      amount: numericAmount,
    }
    if (bankCode.trim()) payload.bank_code = bankCode.trim().toUpperCase()
    if (referenceId.trim()) payload.reference_id = referenceId.trim()
    if (description.trim()) payload.description = description.trim()

    await onSubmitPayment(payload)
    setReferenceId(generateReferenceId())
  }

  const handleCopyTrxId = async (trxId) => {
    if (!trxId) return
    try {
      await navigator.clipboard.writeText(trxId)
      setCopiedId(true)
      setTimeout(() => setCopiedId(false), 1800)
    } catch {
      // ignore clipboard fallback
    }
  }

  const matchedAccount = accounts.find(
    (a) => a.account_number === accountNumber.trim()
  )

  return (
    <div className="simulator-grid">
      {/* Panel Form Simulator */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <Sparkles size={18} className="title-icon" />
              Simulator Pembayaran Masuk
            </h2>
            <p className="card-subtitle">
              Kirim request <code>POST /api/v1/payments</code> untuk menguji aturan validasi rekening
            </p>
          </div>
        </div>

        {/* Preset Skenario Uji Cepat */}
        <div className="scenario-bar">
          <span className="scenario-label">Skenario Uji Cepat:</span>
          <div className="scenario-chips">
            <button
              type="button"
              className="chip chip-success"
              onClick={() => applyScenario('success')}
            >
              <CheckCircle2 size={13} />
              Sukses (200)
            </button>
            <button
              type="button"
              className="chip chip-danger"
              onClick={() => applyScenario('not_found')}
            >
              <XCircle size={13} />
              Tak Terdaftar (404)
            </button>
            <button
              type="button"
              className="chip chip-warning"
              onClick={() => applyScenario('inactive')}
            >
              <AlertTriangle size={13} />
              Nonaktif (422)
            </button>
            <button
              type="button"
              className="chip chip-neutral"
              onClick={() => applyScenario('mismatch')}
            >
              Salah Bank (404)
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="payment-form">
          {formError && <div className="alert alert-error">{formError}</div>}

          <div className="form-group">
            <div className="label-row">
              <label htmlFor="sim-account">Nomor Rekening Tujuan *</label>
              {matchedAccount ? (
                <span
                  className={`account-hint ${
                    matchedAccount.is_active ? 'hint-valid' : 'hint-inactive'
                  }`}
                >
                  {matchedAccount.account_name} ({matchedAccount.bank_code}) •{' '}
                  {matchedAccount.is_active ? 'Aktif' : 'Nonaktif'}
                </span>
              ) : accountNumber.trim() ? (
                <span className="account-hint hint-missing">
                  Belum terdaftar di database
                </span>
              ) : null}
            </div>
            <input
              id="sim-account"
              type="text"
              className="input mono"
              placeholder="Contoh: 1234567890"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              required
            />
            {accounts.length > 0 && (
              <div className="account-quick-select">
                {accounts.slice(0, 5).map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    className={`mini-acc-pill ${
                      accountNumber.trim() === acc.account_number ? 'selected' : ''
                    } ${!acc.is_active ? 'inactive' : ''}`}
                    onClick={() => {
                      setAccountNumber(acc.account_number)
                      setBankCode(acc.bank_code)
                    }}
                    title={`${acc.account_name} - ${acc.is_active ? 'Aktif' : 'Nonaktif'}`}
                  >
                    <span className={`bank-dot ${getBankTheme(acc.bank_code)}`}>
                      {acc.bank_code}
                    </span>
                    <span className="mono">{acc.account_number}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <div className="label-row">
                <label htmlFor="sim-amount">Nominal (IDR) *</label>
                <span className="amount-preview">
                  {formatRupiah(Number(amount) || 0)}
                </span>
              </div>
              <input
                id="sim-amount"
                type="number"
                min="1"
                step="1"
                className="input mono"
                placeholder="150000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
              <div className="quick-amounts">
                {QUICK_AMOUNTS.map((val) => (
                  <button
                    key={val}
                    type="button"
                    className={`amount-chip ${
                      Number(amount) === val ? 'active' : ''
                    }`}
                    onClick={() => setAmount(String(val))}
                  >
                    {formatRupiah(val)}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="sim-bank">Kode Bank (Opsional)</label>
              <select
                id="sim-bank"
                className="input"
                value={bankCode}
                onChange={(e) => setBankCode(e.target.value)}
              >
                <option value="">Otomatis (Tanpa Filter Bank)</option>
                {BANK_OPTIONS.map((bank) => (
                  <option key={bank} value={bank}>
                    {bank}
                  </option>
                ))}
              </select>
              <span className="field-help">
                Jika diisi dan berbeda dengan bank rekening, pembayaran ditolak (404).
              </span>
            </div>
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label htmlFor="sim-ref">Reference / Invoice ID</label>
              <div className="input-with-btn">
                <input
                  id="sim-ref"
                  type="text"
                  className="input mono"
                  placeholder="INV-2026-0001"
                  value={referenceId}
                  onChange={(e) => setReferenceId(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-ghost btn-icon"
                  onClick={() => setReferenceId(generateReferenceId())}
                  title="Buat Reference ID acak baru"
                >
                  <Wand2 size={15} />
                </button>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="sim-desc">Deskripsi Pembayaran</label>
              <input
                id="sim-desc"
                type="text"
                className="input"
                placeholder="Pembayaran order #1"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg btn-block"
            disabled={isSubmitting}
          >
            <Send size={17} />
            <span>
              {isSubmitting ? 'Memproses Pembayaran...' : 'Proses Pembayaran Sekarang'}
            </span>
          </button>
        </form>
      </div>

      {/* Panel Response & Bukti Transaksi */}
      <div className="card response-card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Hasil & Respons Gateway</h2>
            <p className="card-subtitle">
              Inspeksi status HTTP, struk transaksi, dan payload JSON asli
            </p>
          </div>
          {lastResult && (
            <div className="segmented-control">
              <button
                type="button"
                className={viewMode === 'receipt' ? 'active' : ''}
                onClick={() => setViewMode('receipt')}
              >
                <Receipt size={14} />
                Struk
              </button>
              <button
                type="button"
                className={viewMode === 'json' ? 'active' : ''}
                onClick={() => setViewMode('json')}
              >
                <FileJson size={14} />
                JSON
              </button>
            </div>
          )}
        </div>

        {!lastResult ? (
          <div className="empty-response">
            <div className="empty-icon-circle">
              <Receipt size={28} />
            </div>
            <h3>Belum Ada Eksekusi Baru</h3>
            <p>
              Pilih salah satu <strong>Skenario Uji Cepat</strong> atau isi formulir di samping,
              lalu klik <strong>Proses Pembayaran Sekarang</strong> untuk melihat respons gateway.
            </p>
            <div className="rules-summary">
              <div className="rule-row">
                <span className="http-pill http-200">200 OK</span>
                <span>Rekening terdaftar & aktif → <code>PAYMENT_SUCCESS</code></span>
              </div>
              <div className="rule-row">
                <span className="http-pill http-404">404</span>
                <span>Rekening tidak terdaftar / salah bank → <code>ACCOUNT_NOT_FOUND</code></span>
              </div>
              <div className="rule-row">
                <span className="http-pill http-422">422</span>
                <span>Rekening berstatus nonaktif → <code>ACCOUNT_INACTIVE</code></span>
              </div>
            </div>
          </div>
        ) : (
          <div className="result-container">
            {/* Banner Status HTTP */}
            <div
              className={`result-banner ${
                lastResult.httpStatus === 200
                  ? 'banner-success'
                  : lastResult.httpStatus === 422
                    ? 'banner-warning'
                    : 'banner-danger'
              }`}
            >
              <div className="banner-left">
                {lastResult.httpStatus === 200 ? (
                  <CheckCircle2 size={24} />
                ) : lastResult.httpStatus === 422 ? (
                  <AlertTriangle size={24} />
                ) : (
                  <XCircle size={24} />
                )}
                <div>
                  <strong>{lastResult.response.message}</strong>
                  <div className="banner-code mono">{lastResult.response.code}</div>
                </div>
              </div>
              <div className="banner-right">
                <span className="http-status-tag">HTTP {lastResult.httpStatus}</span>
                <span className="latency-tag">{lastResult.latencyMs} ms</span>
              </div>
            </div>

            {viewMode === 'receipt' ? (
              <div className="receipt-details">
                {lastResult.response.data?.transaction_id && (
                  <div className="trx-id-box">
                    <span className="trx-id-label">ID Transaksi</span>
                    <div className="trx-id-value-row">
                      <code className="trx-id-code">
                        {lastResult.response.data.transaction_id}
                      </code>
                      <button
                        type="button"
                        className="btn btn-ghost btn-xs"
                        onClick={() =>
                          handleCopyTrxId(lastResult.response.data.transaction_id)
                        }
                      >
                        {copiedId ? <Check size={14} /> : <Copy size={14} />}
                        <span>{copiedId ? 'Tersalin' : 'Salin'}</span>
                      </button>
                    </div>
                  </div>
                )}

                <dl className="detail-list">
                  <div className="detail-row">
                    <dt>Status Pembayaran</dt>
                    <dd>
                      <span
                        className={`status-badge ${
                          lastResult.response.status === 'success'
                            ? 'badge-success'
                            : 'badge-failed'
                        }`}
                      >
                        {String(lastResult.response.status).toUpperCase()}
                      </span>
                    </dd>
                  </div>

                  <div className="detail-row">
                    <dt>Nominal Transaksi</dt>
                    <dd className="amount-highlight">
                      {formatRupiah(
                        lastResult.response.data?.amount ?? lastResult.requestPayload?.amount
                      )}
                    </dd>
                  </div>

                  <div className="detail-row">
                    <dt>Nomor Rekening</dt>
                    <dd className="mono">
                      {lastResult.response.data?.account_number ||
                        lastResult.requestPayload?.account_number}
                    </dd>
                  </div>

                  {lastResult.response.data?.account_name && (
                    <div className="detail-row">
                      <dt>Nama Pemilik</dt>
                      <dd>{lastResult.response.data.account_name}</dd>
                    </div>
                  )}

                  {(lastResult.response.data?.bank_code ||
                    lastResult.requestPayload?.bank_code) && (
                    <div className="detail-row">
                      <dt>Bank</dt>
                      <dd>
                        <span
                          className={`bank-badge ${getBankTheme(
                            lastResult.response.data?.bank_code ||
                              lastResult.requestPayload?.bank_code
                          )}`}
                        >
                          {lastResult.response.data?.bank_code ||
                            lastResult.requestPayload?.bank_code}
                        </span>
                      </dd>
                    </div>
                  )}

                  {(lastResult.response.data?.reference_id ||
                    lastResult.requestPayload?.reference_id) && (
                    <div className="detail-row">
                      <dt>Reference ID</dt>
                      <dd className="mono">
                        {lastResult.response.data?.reference_id ||
                          lastResult.requestPayload?.reference_id}
                      </dd>
                    </div>
                  )}

                  {(lastResult.response.data?.description ||
                    lastResult.requestPayload?.description) && (
                    <div className="detail-row">
                      <dt>Deskripsi</dt>
                      <dd>
                        {lastResult.response.data?.description ||
                          lastResult.requestPayload?.description}
                      </dd>
                    </div>
                  )}

                  {lastResult.response.data?.created_at && (
                    <div className="detail-row">
                      <dt>Waktu Tercatat</dt>
                      <dd>{formatDateTime(lastResult.response.data.created_at)}</dd>
                    </div>
                  )}
                </dl>
              </div>
            ) : (
              <div className="json-inspector">
                <div className="json-block-label">Request Payload (POST /api/v1/payments)</div>
                <pre className="code-pre">
                  {JSON.stringify(lastResult.requestPayload, null, 2)}
                </pre>
                <div className="json-block-label">
                  Response Body (HTTP {lastResult.httpStatus})
                </div>
                <pre className="code-pre">
                  {JSON.stringify(lastResult.response, null, 2)}
                </pre>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
