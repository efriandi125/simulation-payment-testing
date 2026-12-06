import { useState } from 'react'
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Plus,
  Trash2,
  XCircle,
} from 'lucide-react'
import {
  BANK_OPTIONS,
  formatDateTime,
  getBankTheme,
} from '../utils/formatters'

export default function AccountManager({
  accounts,
  isLoading,
  onAddAccount,
  onDeleteAccount,
  onUseForPayment,
}) {
  const [accountNumber, setAccountNumber] = useState('')
  const [accountName, setAccountName] = useState('')
  const [bankCode, setBankCode] = useState('BCA')
  const [isActive, setIsActive] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [deletingNum, setDeletingNum] = useState(null)

  const handleCreate = async (e) => {
    e.preventDefault()
    setErrorMsg('')

    const cleanNumber = accountNumber.trim()
    const cleanName = accountName.trim()
    const cleanBank = bankCode.trim().toUpperCase()

    if (!/^\d{5,20}$/.test(cleanNumber)) {
      setErrorMsg('Nomor rekening harus berupa angka (5 hingga 20 digit).')
      return
    }
    if (!cleanName) {
      setErrorMsg('Nama pemilik rekening wajib diisi.')
      return
    }
    if (!cleanBank) {
      setErrorMsg('Kode bank wajib diisi.')
      return
    }

    setSubmitting(true)
    try {
      await onAddAccount({
        account_number: cleanNumber,
        account_name: cleanName,
        bank_code: cleanBank,
        is_active: isActive,
      })
      setAccountNumber('')
      setAccountName('')
      setBankCode('BCA')
      setIsActive(true)
    } catch (err) {
      setErrorMsg(err.message || 'Gagal mendaftarkan rekening')
    } finally {
      setSubmitting(false)
    }
  }

  const handleConfirmDelete = async (accNum) => {
    setDeletingNum(accNum)
    try {
      await onDeleteAccount(accNum)
      setConfirmDelete(null)
    } finally {
      setDeletingNum(null)
    }
  }

  return (
    <div className="accounts-layout">
      {/* Form Pendaftaran Rekening Baru */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <Plus size={18} className="title-icon" />
              Daftarkan Rekening Baru
            </h2>
            <p className="card-subtitle">
              Tambahkan rekening uji ke database (<code>POST /api/v1/accounts</code>)
            </p>
          </div>
        </div>

        <form onSubmit={handleCreate} className="payment-form">
          {errorMsg && <div className="alert alert-error">{errorMsg}</div>}

          <div className="form-group">
            <label htmlFor="acc-number">Nomor Rekening (5-20 digit angka) *</label>
            <input
              id="acc-number"
              type="text"
              inputMode="numeric"
              className="input mono"
              placeholder="Contoh: 8899001122"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="acc-name">Nama Pemilik Rekening *</label>
            <input
              id="acc-name"
              type="text"
              className="input"
              placeholder="Contoh: Dewi Lestari"
              value={accountName}
              onChange={(e) => setAccountName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="acc-bank">Kode Bank *</label>
            <select
              id="acc-bank"
              className="input"
              value={bankCode}
              onChange={(e) => setBankCode(e.target.value)}
            >
              {BANK_OPTIONS.map((bank) => (
                <option key={bank} value={bank}>
                  {bank}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="checkbox-card">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />
              <div>
                <strong>Status Rekening Aktif</strong>
                <p>
                  Nonaktifkan opsi ini jika ingin membuat rekening untuk menguji respons gagal{' '}
                  <code>422 ACCOUNT_INACTIVE</code>.
                </p>
              </div>
            </label>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={submitting}
          >
            <Plus size={16} />
            <span>{submitting ? 'Menyimpan...' : 'Simpan Rekening'}</span>
          </button>
        </form>
      </div>

      {/* Daftar Rekening Terdaftar */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <Building2 size={18} className="title-icon" />
              Daftar Rekening Terdaftar ({accounts.length})
            </h2>
            <p className="card-subtitle">
              Kelola rekening validasi pembayaran (<code>GET</code> &{' '}
              <code>DELETE /api/v1/accounts</code>)
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="empty-table-state">Memuat daftar rekening...</div>
        ) : accounts.length === 0 ? (
          <div className="empty-table-state">
            Belum ada rekening terdaftar di database.
          </div>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>No. Rekening</th>
                  <th>Nama Pemilik</th>
                  <th>Bank</th>
                  <th>Status</th>
                  <th>Terdaftar</th>
                  <th className="text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {accounts.map((acc) => (
                  <tr key={acc.id}>
                    <td>
                      <code className="trx-code">{acc.account_number}</code>
                    </td>
                    <td className="font-medium">{acc.account_name}</td>
                    <td>
                      <span
                        className={`bank-badge ${getBankTheme(acc.bank_code)}`}
                      >
                        {acc.bank_code}
                      </span>
                    </td>
                    <td>
                      {acc.is_active ? (
                        <span className="status-badge badge-success">
                          <CheckCircle2 size={12} />
                          Aktif
                        </span>
                      ) : (
                        <span className="status-badge badge-warning">
                          <XCircle size={12} />
                          Nonaktif
                        </span>
                      )}
                    </td>
                    <td className="text-muted nowrap">
                      {formatDateTime(acc.created_at)}
                    </td>
                    <td className="text-right">
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn btn-outline btn-xs"
                          onClick={() => onUseForPayment(acc)}
                          title="Isi nomor rekening ini di Simulator Pembayaran"
                        >
                          <span>Uji Bayar</span>
                          <ArrowUpRight size={13} />
                        </button>

                        {confirmDelete === acc.account_number ? (
                          <div className="confirm-inline">
                            <button
                              type="button"
                              className="btn btn-danger btn-xs"
                              disabled={deletingNum === acc.account_number}
                              onClick={() =>
                                handleConfirmDelete(acc.account_number)
                              }
                            >
                              {deletingNum === acc.account_number
                                ? '...'
                                : 'Hapus!'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-xs"
                              onClick={() => setConfirmDelete(null)}
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-ghost-danger btn-xs"
                            onClick={() => setConfirmDelete(acc.account_number)}
                            title="Hapus rekening dari database"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
