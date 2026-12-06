const idrFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

const dateTimeFormatter = new Intl.DateTimeFormat('id-ID', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
})

export function formatRupiah(amount) {
  const num = Number(amount)
  if (!Number.isFinite(num)) return 'Rp 0'
  return idrFormatter.format(num)
}

export function formatDateTime(isoString) {
  if (!isoString) return '-'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return isoString
  return dateTimeFormatter.format(date)
}

export function generateReferenceId() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  const rand = Math.floor(1000 + Math.random() * 9000)
  return `INV-${y}${m}${d}-${rand}`
}

export const BANK_OPTIONS = [
  'BCA',
  'MANDIRI',
  'BNI',
  'BRI',
  'BSI',
  'CIMB',
  'PERMATA',
  'DANAMON',
]

export function getBankTheme(bankCode) {
  const code = (bankCode || '').toUpperCase()
  switch (code) {
    case 'BCA':
      return 'bank-bca'
    case 'MANDIRI':
      return 'bank-mandiri'
    case 'BNI':
      return 'bank-bni'
    case 'BRI':
      return 'bank-bri'
    case 'BSI':
      return 'bank-bsi'
    default:
      return 'bank-default'
  }
}
