const RAW_BASE_URL = import.meta.env.VITE_API_BASE_URL || ''
export const API_BASE_URL = RAW_BASE_URL.replace(/\/$/, '')

async function parseJsonSafe(res) {
  const text = await res.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return { detail: text }
  }
}

function extractErrorMessage(body, status) {
  if (!body) return `Permintaan gagal (HTTP ${status})`
  if (typeof body.message === 'string') return body.message
  if (typeof body.detail === 'string') return body.detail
  if (Array.isArray(body.detail) && body.detail.length > 0) {
    return body.detail
      .map((err) => {
        const field = Array.isArray(err.loc) ? err.loc[err.loc.length - 1] : ''
        const msg = err.msg || 'Input tidak valid'
        return field ? `${field}: ${msg}` : msg
      })
      .join('; ')
  }
  return `Permintaan gagal (HTTP ${status})`
}

export async function checkHealth() {
  const start = performance.now()
  const res = await fetch(`${API_BASE_URL}/health`)
  const latencyMs = Math.round(performance.now() - start)
  const data = await parseJsonSafe(res)
  if (!res.ok) {
    throw new Error(extractErrorMessage(data, res.status))
  }
  return { ...data, latencyMs }
}

/**
 * POST /api/v1/payments
 * Catatan penting: backend mengembalikan PaymentResponse baik pada 200 (sukses),
 * 404 (rekening tidak terdaftar), maupun 422 (rekening nonaktif).
 * Kita kembalikan httpStatus & body secara utuh agar simulator dapat menampilkan hasil validasi.
 */
export async function createPayment(payload) {
  const start = performance.now()
  const res = await fetch(`${API_BASE_URL}/api/v1/payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const latencyMs = Math.round(performance.now() - start)
  const body = await parseJsonSafe(res)

  // Jika PaymentResponse dari controller (punya field status & code)
  if (body && typeof body === 'object' && 'code' in body && 'message' in body) {
    return {
      httpStatus: res.status,
      ok: res.ok,
      latencyMs,
      response: body,
    }
  }

  // Jika error validasi Pydantic 422 atau error jaringan/server lain
  throw new Error(extractErrorMessage(body, res.status))
}

export async function listPayments(statusFilter = '') {
  const params = new URLSearchParams()
  if (statusFilter && statusFilter !== 'ALL') {
    params.set('status', statusFilter)
  }
  const qs = params.toString() ? `?${params.toString()}` : ''
  const res = await fetch(`${API_BASE_URL}/api/v1/payments${qs}`)
  const body = await parseJsonSafe(res)
  if (!res.ok) {
    throw new Error(extractErrorMessage(body, res.status))
  }
  return Array.isArray(body) ? body : []
}

export async function getPaymentById(transactionId) {
  const cleanId = encodeURIComponent(transactionId.trim())
  const res = await fetch(`${API_BASE_URL}/api/v1/payments/${cleanId}`)
  const body = await parseJsonSafe(res)
  if (!res.ok) {
    throw new Error(extractErrorMessage(body, res.status))
  }
  return {
    httpStatus: res.status,
    response: body,
  }
}

export async function listAccounts() {
  const res = await fetch(`${API_BASE_URL}/api/v1/accounts`)
  const body = await parseJsonSafe(res)
  if (!res.ok) {
    throw new Error(extractErrorMessage(body, res.status))
  }
  return Array.isArray(body) ? body : []
}

export async function registerAccount(payload) {
  const res = await fetch(`${API_BASE_URL}/api/v1/accounts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const body = await parseJsonSafe(res)
  if (!res.ok) {
    throw new Error(extractErrorMessage(body, res.status))
  }
  return body
}

export async function deleteAccount(accountNumber) {
  const cleanNum = encodeURIComponent(accountNumber.trim())
  const res = await fetch(`${API_BASE_URL}/api/v1/accounts/${cleanNum}`, {
    method: 'DELETE',
  })
  if (!res.ok) {
    const body = await parseJsonSafe(res)
    throw new Error(extractErrorMessage(body, res.status))
  }
  return true
}
