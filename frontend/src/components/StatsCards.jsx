import {
  Building2,
  CheckCircle2,
  ShieldAlert,
  Wallet,
} from 'lucide-react'
import { formatRupiah } from '../utils/formatters'

export default function StatsCards({ transactions, accounts }) {
  const successTrx = transactions.filter((t) => t.status === 'SUCCESS')
  const failedTrx = transactions.filter((t) => t.status === 'FAILED')
  const refundTrx = transactions.filter((t) => t.status === 'REFUND')
  const sum = (list) => list.reduce((acc, item) => acc + (item.amount || 0), 0)
  const totalVolume = sum(successTrx) - sum(refundTrx)
  const attempts = successTrx.length + failedTrx.length
  const successRate =
    attempts > 0
      ? Math.round((successTrx.length / attempts) * 100)
      : 0

  const activeAccounts = accounts.filter((a) => a.is_active).length
  const inactiveAccounts = accounts.length - activeAccounts

  return (
    <section className="stats-grid" aria-label="Ringkasan Metrik">
      <div className="stat-card stat-card-primary">
        <div className="stat-icon-wrap icon-indigo">
          <Wallet size={20} />
        </div>
        <div className="stat-content">
          <span className="stat-label">Volume Bersih</span>
          <strong className="stat-value">{formatRupiah(totalVolume)}</strong>
          <span className="stat-meta">
            {successTrx.length} pembayaran, {refundTrx.length} refund
          </span>
        </div>
      </div>

      <div className="stat-card">
        <div className="stat-icon-wrap icon-emerald">
          <CheckCircle2 size={20} />
        </div>
        <div className="stat-content">
          <span className="stat-label">Rasio Keberhasilan</span>
          <strong className="stat-value">{successRate}%</strong>
          <span className="stat-meta">
            {successTrx.length} sukses dari {attempts} total percobaan
          </span>
        </div>
      </div>

      <div className="stat-card">
        <div className="stat-icon-wrap icon-rose">
          <ShieldAlert size={20} />
        </div>
        <div className="stat-content">
          <span className="stat-label">Transaksi Ditolak</span>
          <strong className="stat-value">{failedTrx.length}</strong>
          <span className="stat-meta">
            Rekening tidak terdaftar (404) / nonaktif (422)
          </span>
        </div>
      </div>

      <div className="stat-card">
        <div className="stat-icon-wrap icon-amber">
          <Building2 size={20} />
        </div>
        <div className="stat-content">
          <span className="stat-label">Rekening Terdaftar</span>
          <strong className="stat-value">{accounts.length}</strong>
          <span className="stat-meta">
            {activeAccounts} aktif • {inactiveAccounts} nonaktif
          </span>
        </div>
      </div>
    </section>
  )
}
