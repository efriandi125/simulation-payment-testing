import { useState } from 'react'
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  Filter,
  Search,
  X,
  XCircle,
} from 'lucide-react'
import { getPaymentById } from '../api/gatewayApi'
import {
  formatDateTime,
  formatRupiah,
  getBankTheme,
} from '../utils/formatters'

export default function TransactionHistory({
  transactions,
  statusFilter,
  onStatusFilterChange,
  isLoading,
  compact = false,
  onViewAll,
}) {
  const [searchQuery, setSearchQuery] = useState('')
  const [lookupId, setLookupId] = useState('')
  const [lookupLoading, setLookupLoading] = useState(false)
  const [lookupError, setLookupError] = useState('')
  const [selectedDetail, setSelectedDetail] = useState(null)

  const filteredTransactions = transactions.filter((trx) => {
    if (!searchQuery.trim()) return true
    const q = searchQuery.trim().toLowerCase()
    return (
      trx.transaction_id?.toLowerCase().includes(q) ||
      trx.account_number?.toLowerCase().includes(q) ||
      trx.reference_id?.toLowerCase().includes(q) ||
      trx.description?.toLowerCase().includes(q) ||
      trx.code?.toLowerCase().includes(q) ||
      trx.bank_code?.toLowerCase().includes(q)
    )
  })

  const visibleRows = compact
    ? filteredTransactions.slice(0, 6)
    : filteredTransactions

  const inspectTransaction = async (transactionId) => {
    if (!transactionId?.trim()) return
    setLookupError('')
    setLookupLoading(true)
    try {
      const res = await getPaymentById(transactionId.trim())
      setSelectedDetail(res)
    } catch (err) {
      setLookupError(err.message || 'Transaksi tidak ditemukan')
    } finally {
      setLookupLoading(false)
    }
  }

  const handleLookupSubmit = async (e) => {
    e.preventDefault()
    if (!lookupId.trim()) return
    await inspectTransaction(lookupId)
  }

  return (
    <div className="card">
      <div className="card-header card-header-wrap">
        <div>
          <h2 className="card-title">
            {compact ? 'Transaksi Terbaru' : 'Log Riwayat Seluruh Transaksi'}
          </h2>
          <p className="card-subtitle">
            {compact
              ? 'Aktivitas pembayaran masuk terakhir yang tercatat di PostgreSQL'
              : 'Data dari endpoint GET /api/v1/payments & cek detail GET /api/v1/payments/{id}'}
          </p>
        </div>

        {compact && onViewAll ? (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={onViewAll}
          >
            <span>Lihat Semua</span>
            <ArrowRight size={14} />
          </button>
        ) : (
          <div className="filter-pills" role="group" aria-label="Filter Status">
            <Filter size={14} className="filter-icon" />
            {[
              { id: 'ALL', label: 'Semua' },
              { id: 'SUCCESS', label: 'Sukses' },
              { id: 'FAILED', label: 'Gagal' },
              { id: 'REFUND', label: 'Refund' },
              { id: 'DISBURSEMENT', label: 'Pencairan' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                className={`filter-pill ${
                  statusFilter === item.id ? 'active' : ''
                }`}
                onClick={() => onStatusFilterChange?.(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {!compact && (
        <div className="history-toolbar">
          <div className="search-input-wrap">
            <Search size={16} className="search-icon" />
            <input
              type="text"
              className="input input-with-leading"
              placeholder="Filter tabel (ID transaksi, rekening, invoice, kode)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <form onSubmit={handleLookupSubmit} className="lookup-form">
            <input
              type="text"
              className="input mono"
              placeholder="Cek spesifik TRX-XXXX via API..."
              value={lookupId}
              onChange={(e) => setLookupId(e.target.value)}
            />
            <button
              type="submit"
              className="btn btn-secondary"
              disabled={lookupLoading || !lookupId.trim()}
            >
              {lookupLoading ? 'Mencari...' : 'Cek Status'}
            </button>
          </form>
        </div>
      )}

      {lookupError && (
        <div className="alert alert-error toolbar-alert">
          <span>{lookupError}</span>
          <button
            type="button"
            className="btn-close-inline"
            onClick={() => setLookupError('')}
          >
            <X size={14} />
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="empty-table-state">Memuat riwayat transaksi...</div>
      ) : visibleRows.length === 0 ? (
        <div className="empty-table-state">
          Belum ada data transaksi yang sesuai dengan filter saat ini.
        </div>
      ) : (
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID Transaksi</th>
                <th>Waktu</th>
                <th>Rekening & Bank</th>
                <th>Ref / Deskripsi</th>
                <th>Nominal</th>
                <th>Status & Kode</th>
                <th className="text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((trx) => {
                const isSuccess = trx.status === 'SUCCESS'
                const isRefund = ['REFUND', 'DISBURSEMENT'].includes(trx.status)
                return (
                  <tr key={trx.id || trx.transaction_id}>
                    <td>
                      <code className="trx-code">{trx.transaction_id}</code>
                    </td>
                    <td className="text-muted nowrap">
                      {formatDateTime(trx.created_at)}
                    </td>
                    <td>
                      <div className="acc-cell">
                        <span className="mono font-medium">
                          {trx.account_number}
                        </span>
                        {trx.bank_code && (
                          <span
                            className={`bank-badge ${getBankTheme(
                              trx.bank_code
                            )}`}
                          >
                            {trx.bank_code}
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="status-cell">
                        <span className="mono text-muted">
                          {trx.reference_id || '-'}
                        </span>
                        {trx.description && (
                          <span className="code-sub">{trx.description}</span>
                        )}
                      </div>
                    </td>
                    <td className="font-semibold nowrap">
                      {formatRupiah(trx.amount)}
                    </td>
                    <td>
                      <div className="status-cell">
                        <span
                          className={`status-badge ${
                            isSuccess ? 'badge-success' : isRefund ? 'badge-warning' : 'badge-failed'
                          }`}
                        >
                          {isSuccess || isRefund ? (
                            <CheckCircle2 size={12} />
                          ) : (
                            <XCircle size={12} />
                          )}
                          {trx.status}
                        </span>
                        <span className="code-sub mono">{trx.code}</span>
                      </div>
                    </td>
                    <td className="text-right">
                      <button
                        type="button"
                        className="btn btn-ghost btn-xs"
                        onClick={() => inspectTransaction(trx.transaction_id)}
                        title="Panggil GET /api/v1/payments/{transaction_id}"
                      >
                        <Eye size={14} />
                        <span>Detail</span>
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal Detail Transaksi */}
      {selectedDetail && (
        <div
          className="modal-backdrop"
          onClick={() => setSelectedDetail(null)}
          role="presentation"
        >
          <div
            className="modal-panel"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-trx-title"
          >
            <div className="modal-header">
              <div>
                <h3 id="modal-trx-title">Detail Status Transaksi</h3>
                <p className="card-subtitle">
                  Respons langsung dari{' '}
                  <code>
                    GET /api/v1/payments/
                    {selectedDetail.response?.data?.transaction_id}
                  </code>
                </p>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={() => setSelectedDetail(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="modal-body">
              <div
                className={`result-banner ${
                  ['success', 'refund', 'disbursement'].includes(selectedDetail.response?.status)
                    ? 'banner-success'
                    : 'banner-danger'
                }`}
              >
                <div className="banner-left">
                  {['success', 'refund', 'disbursement'].includes(selectedDetail.response?.status) ? (
                    <CheckCircle2 size={22} />
                  ) : (
                    <XCircle size={22} />
                  )}
                  <div>
                    <strong>{selectedDetail.response?.message}</strong>
                    <div className="banner-code mono">
                      {selectedDetail.response?.code}
                    </div>
                  </div>
                </div>
                <span className="http-status-tag">
                  {String(selectedDetail.response?.status).toUpperCase()}
                </span>
              </div>

              <dl className="detail-list">
                <div className="detail-row">
                  <dt>Transaction ID</dt>
                  <dd className="mono">
                    {selectedDetail.response?.data?.transaction_id}
                  </dd>
                </div>
                <div className="detail-row">
                  <dt>Nomor Rekening</dt>
                  <dd className="mono">
                    {selectedDetail.response?.data?.account_number}
                  </dd>
                </div>
                <div className="detail-row">
                  <dt>Bank</dt>
                  <dd>{selectedDetail.response?.data?.bank_code || '-'}</dd>
                </div>
                <div className="detail-row">
                  <dt>Reference ID</dt>
                  <dd className="mono">
                    {selectedDetail.response?.data?.reference_id || '-'}
                  </dd>
                </div>
                <div className="detail-row">
                  <dt>Deskripsi</dt>
                  <dd>{selectedDetail.response?.data?.description || '-'}</dd>
                </div>
                <div className="detail-row">
                  <dt>Nominal</dt>
                  <dd className="amount-highlight">
                    {formatRupiah(selectedDetail.response?.data?.amount)}
                  </dd>
                </div>
                <div className="detail-row">
                  <dt>Waktu Transaksi</dt>
                  <dd>
                    {formatDateTime(selectedDetail.response?.data?.created_at)}
                  </dd>
                </div>
              </dl>

              <div className="json-block-label">Raw JSON Response</div>
              <pre className="code-pre">
                {JSON.stringify(selectedDetail.response, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
