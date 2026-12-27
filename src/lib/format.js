import { format, isToday, isYesterday } from 'date-fns'
import { id as localeId } from 'date-fns/locale'

const idr = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })

export const rupiah = (n) => `${n < 0 ? '-' : ''}Rp${idr.format(Math.abs(Math.round(n || 0)))}`
export const number = (n) => idr.format(n || 0)

const oneDigit = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
export const starText = (n) => oneDigit.format(n)

export function shortRupiah(n) {
  const abs = Math.abs(n)
  const fmt = (v) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(v)
  if (abs >= 1e9) return `Rp${fmt(n / 1e9)} M`
  if (abs >= 1e6) return `Rp${fmt(n / 1e6)} jt`
  if (abs >= 1e3) return `Rp${fmt(n / 1e3)} rb`
  return rupiah(n)
}

export const parseDigits = (value) => Number(String(value).replace(/\D/g, '')) || 0

export const formatDate = (d, pattern = 'd MMM yyyy') => format(new Date(d), pattern, { locale: localeId })

export function friendlyDate(d) {
  const date = new Date(d)
  if (isToday(date)) return `Hari ini, ${formatDate(date, 'HH.mm')}`
  if (isYesterday(date)) return `Kemarin, ${formatDate(date, 'HH.mm')}`
  return formatDate(date, 'd MMM, HH.mm')
}

/* How a counted drawer compares with what it should hold. */
export const gapText = (n) => (n === 0 ? 'Pas' : n > 0 ? `Lebih ${rupiah(n)}` : `Kurang ${rupiah(-n)}`)
