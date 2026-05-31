import { format, parseISO } from 'date-fns'

export const VAT_RATE = 0.16
export const WHT_RATE = 0.15

export function calcVAT(taxValue) {
  return Number((Number(taxValue) * VAT_RATE).toFixed(2))
}
export function calcWHT(taxValue) {
  return Number((Number(taxValue) * WHT_RATE).toFixed(2))
}
export function calcBalance(taxValue, amountPaid) {
  return Number((Number(taxValue) - Number(amountPaid || 0)).toFixed(2))
}
export function deriveStatus(taxValue, amountPaid) {
  const paid = Number(amountPaid || 0)
  if (paid <= 0) return 'Unpaid'
  if (paid >= Number(taxValue)) return 'Fully Paid'
  return 'Partially Paid'
}

export function formatCurrency(amount, currency = 'ZMW') {
  const symbol = currency === 'USD' ? '$' : 'K'
  const num = Number(amount || 0).toLocaleString('en-ZM', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  return `${symbol} ${num}`
}

export function formatDate(dateStr) {
  if (!dateStr) return '—'
  try { return format(parseISO(dateStr), 'dd/MM/yyyy') } catch { return dateStr }
}

export function todayISO() {
  return new Date().toISOString().split('T')[0]
}

export const SUBJECTS = [
  'Civil', 'Criminal', 'Transfer of Shares', 'Conveyancing',
  'Employment', 'Commercial', 'Family', 'Constitutional', 'Other',
]

export function statusVariant(status) {
  if (status === 'Fully Paid') return 'success'
  if (status === 'Partially Paid') return 'warning'
  return 'danger'
}
