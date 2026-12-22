import { useCallback, useEffect, useState } from 'react'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import {
  checkHealth,
  createPayment,
  deleteAccount,
  listAccounts,
  listPayments,
  registerAccount,
} from './api/gatewayApi'
import AccountManager from './components/AccountManager'
import Navbar from './components/Navbar'
import PaymentSimulator from './components/PaymentSimulator'
import StatsCards from './components/StatsCards'
import TransactionHistory from './components/TransactionHistory'

export default function App() {
  const [activeTab, setActiveTab] = useState('overview')
  const [health, setHealth] = useState({
    checking: true,
    online: false,
    latencyMs: 0,
  })
  const [accounts, setAccounts] = useState([])
  const [allTransactions, setAllTransactions] = useState([])
  const [filteredTransactions, setFilteredTransactions] = useState([])
  const [statusFilter, setStatusFilter] = useState('ALL')

  const [isLoadingData, setIsLoadingData] = useState(true)
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false)
  const [lastPaymentResult, setLastPaymentResult] = useState(null)
  const [prefillAccount, setPrefillAccount] = useState(null)
  const [toast, setToast] = useState(null)

  const showToast = useCallback((type, message) => {
    setToast({ id: Date.now(), type, message })
  }, [])

  useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(() => setToast(null), 4000)
    return () => clearTimeout(timer)
  }, [toast])

  const fetchAllData = useCallback(async (currentFilter = statusFilter) => {
    setIsLoadingData(true)
    try {
      const healthRes = await checkHealth()
      setHealth({
        checking: false,
        online: healthRes.status === 'ok',
        latencyMs: healthRes.latencyMs,
      })

      const [accData, allTrxData, filteredTrxData] = await Promise.all([
        listAccounts(),
        listPayments('ALL'),
        currentFilter === 'ALL'
          ? Promise.resolve(null)
          : listPayments(currentFilter),
      ])

      setAccounts(accData)
      setAllTransactions(allTrxData)
      setFilteredTransactions(
        currentFilter === 'ALL' ? allTrxData : filteredTrxData
      )
    } catch {
      setHealth({ checking: false, online: false, latencyMs: 0 })
    } finally {
      setIsLoadingData(false)
    }
  }, [statusFilter])

  useEffect(() => {
    fetchAllData('ALL')
  }, [fetchAllData])

  const handleStatusFilterChange = async (nextFilter) => {
    setStatusFilter(nextFilter)
    if (nextFilter === 'ALL') {
      setFilteredTransactions(allTransactions)
      return
    }
    setIsLoadingData(true)
    try {
      const data = await listPayments(nextFilter)
      setFilteredTransactions(data)
    } catch (err) {
      showToast('error', err.message || 'Gagal memfilter riwayat transaksi')
    } finally {
      setIsLoadingData(false)
    }
  }

  const handleSubmitPayment = async (payload) => {
    setIsSubmittingPayment(true)
    try {
      const res = await createPayment(payload)
      setLastPaymentResult({
        ...res,
        requestPayload: payload,
      })

      if (res.httpStatus === 200) {
        showToast(
          'success',
          `Pembayaran berhasil (${res.response.data?.transaction_id})`
        )
      } else {
        showToast(
          'warning',
          `Pembayaran ditolak [${res.httpStatus}]: ${res.response.message}`
        )
      }

      await fetchAllData(statusFilter)
    } catch (err) {
      showToast('error', err.message || 'Gagal menghubungi server pembayaran')
    } finally {
      setIsSubmittingPayment(false)
    }
  }

  const handleAddAccount = async (payload) => {
    const created = await registerAccount(payload)
    showToast(
      'success',
      `Rekening ${created.account_number} (${created.account_name}) berhasil didaftarkan`
    )
    await fetchAllData(statusFilter)
  }

  const handleDeleteAccount = async (accountNumber) => {
    try {
      await deleteAccount(accountNumber)
      showToast('info', `Rekening ${accountNumber} berhasil dihapus`)
      await fetchAllData(statusFilter)
    } catch (err) {
      showToast('error', err.message || 'Gagal menghapus rekening')
      throw err
    }
  }

  const handleUseAccountForPayment = (account) => {
    setPrefillAccount(account)
    setActiveTab('overview')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const clearPrefill = useCallback(() => {
    setPrefillAccount(null)
  }, [])

  return (
    <div className="app-shell">
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        health={health}
        isRefreshing={isLoadingData}
        onRefresh={() => fetchAllData(statusFilter)}
        transactionCount={allTransactions.length}
        accountCount={accounts.length}
      />

      <main className="main-container">
        {!health.checking && !health.online && (
          <div className="offline-banner">
            <AlertCircle size={20} />
            <div className="offline-banner-text">
              <strong>Backend FastAPI Belum Terhubung</strong>
              <span>
                Pastikan server backend berjalan di{' '}
                <code>http://localhost:8020</code> agar fitur pembayaran dan
                database PostgreSQL dapat digunakan.
              </span>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => fetchAllData(statusFilter)}
            >
              Coba Hubungkan Lagi
            </button>
          </div>
        )}

        <StatsCards transactions={allTransactions} accounts={accounts} />

        {activeTab === 'overview' && (
          <div className="stack-lg">
            <PaymentSimulator
              accounts={accounts}
              prefillAccount={prefillAccount}
              onClearPrefill={clearPrefill}
              onSubmitPayment={handleSubmitPayment}
              isSubmitting={isSubmittingPayment}
              lastResult={lastPaymentResult}
            />

            <TransactionHistory
              transactions={allTransactions}
              statusFilter="ALL"
              isLoading={isLoadingData}
              compact
              onViewAll={() => setActiveTab('transactions')}
            />
          </div>
        )}

        {activeTab === 'transactions' && (
          <TransactionHistory
            transactions={filteredTransactions}
            statusFilter={statusFilter}
            onStatusFilterChange={handleStatusFilterChange}
            isLoading={isLoadingData}
          />
        )}

        {activeTab === 'accounts' && (
          <AccountManager
            accounts={accounts}
            isLoading={isLoadingData}
            onAddAccount={handleAddAccount}
            onDeleteAccount={handleDeleteAccount}
            onUseForPayment={handleUseAccountForPayment}
          />
        )}
      </main>

      <footer className="app-footer">
        <div className="footer-inner">
          <span>Mock Payment Gateway • React 19 + FastAPI MVC + PostgreSQL</span>
          <span className="mono">Frontend :5030 • Backend API :8020</span>
        </div>
      </footer>

      {toast && (
        <div className={`toast toast-${toast.type}`} role="status">
          {toast.type === 'success' ? (
            <CheckCircle2 size={18} />
          ) : toast.type === 'error' || toast.type === 'warning' ? (
            <AlertCircle size={18} />
          ) : (
            <Info size={18} />
          )}
          <span>{toast.message}</span>
          <button
            type="button"
            className="toast-close"
            onClick={() => setToast(null)}
            aria-label="Tutup notifikasi"
          >
            <X size={15} />
          </button>
        </div>
      )}
    </div>
  )
}
