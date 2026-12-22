import {
  Activity,
  Building2,
  CreditCard,
  ExternalLink,
  History,
  LayoutDashboard,
  RefreshCw,
} from 'lucide-react'

const TABS = [
  { id: 'overview', label: 'Simulator & Ringkasan', icon: LayoutDashboard },
  { id: 'transactions', label: 'Riwayat Transaksi', icon: History },
  { id: 'accounts', label: 'Rekening Terdaftar', icon: Building2 },
]

export default function Navbar({
  activeTab,
  onSelectTab,
  health,
  isRefreshing,
  onRefresh,
  transactionCount,
  accountCount,
}) {
  return (
    <header className="top-header">
      <div className="header-inner">
        <div className="brand-group">
          <div className="brand-logo" aria-hidden="true">
            <CreditCard size={22} />
          </div>
          <div>
            <div className="brand-title-row">
              <h1 className="brand-title">Mock Payment Gateway</h1>
              <span className="version-pill">v1.0 • MVC</span>
            </div>
            <p className="brand-subtitle">
              Simulator Validasi Rekening & Pemantauan Transaksi Real-Time
            </p>
          </div>
        </div>

        <div className="header-actions">
          <div
            className={`health-badge ${
              health.online ? 'health-online' : 'health-offline'
            }`}
            title={
              health.online
                ? `Terhubung ke FastAPI Backend (${health.latencyMs} ms)`
                : 'Backend FastAPI belum dapat dihubungi di port 8020'
            }
          >
            <span className="health-dot" />
            <Activity size={14} />
            <span>
              {health.checking
                ? 'Mengecek API...'
                : health.online
                  ? `API Online (${health.latencyMs}ms)`
                  : 'API Offline'}
            </span>
          </div>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onRefresh}
            disabled={isRefreshing}
            title="Muat ulang seluruh data"
          >
            <RefreshCw size={15} className={isRefreshing ? 'spin' : ''} />
            <span>Segarkan</span>
          </button>

          <a
            href="http://localhost:8020/docs"
            target="_blank"
            rel="noreferrer"
            className="btn btn-outline btn-sm"
            title="Buka dokumentasi Swagger FastAPI"
          >
            <span>Swagger API</span>
            <ExternalLink size={14} />
          </a>
        </div>
      </div>

      <nav className="nav-tabs-bar" aria-label="Navigasi Utama">
        <div className="nav-tabs-inner">
          {TABS.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            const badge =
              tab.id === 'transactions'
                ? transactionCount
                : tab.id === 'accounts'
                  ? accountCount
                  : null
            return (
              <button
                key={tab.id}
                type="button"
                className={`nav-tab ${isActive ? 'active' : ''}`}
                onClick={() => onSelectTab(tab.id)}
              >
                <Icon size={16} />
                <span>{tab.label}</span>
                {badge !== null && <span className="tab-counter">{badge}</span>}
              </button>
            )
          })}
        </div>
      </nav>
    </header>
  )
}
