import { format } from 'date-fns'
import { categoryLabel } from '../data/categories'
import { formatDate, rupiah } from './format'
import { lineTotal } from './pricing'

export const VOUCHER_TYPES = [
  { id: 'pct', label: 'Persen' },
  { id: 'rp', label: 'Rupiah' },
  { id: 'ongkir', label: 'Ongkir' },
]
export const VOUCHER_STATES = { aktif: 'Aktif', jadwal: 'Belum mulai', habis: 'Kuota habis', lewat: 'Berakhir', mati: 'Dimatikan' }

/* A voucher is spent while its order stands. Cancelling the order hands it back. */
const holds = (o) => o.status !== 'draf' && o.status !== 'dibatalkan'
export const usesOf = (voucher, orders, accountId) => orders.filter((o) => o.voucher?.id === voucher.id && holds(o) && (!accountId || o.accountId === accountId)).length

export function voucherState(voucher, orders, now = new Date()) {
  const today = format(now, 'yyyy-MM-dd')
  if (!voucher.active) return 'mati'
  if (today < voucher.from) return 'jadwal'
  if (today > voucher.until) return 'lewat'
  return usesOf(voucher, orders) >= voucher.quota ? 'habis' : 'aktif'
}

export const inScope = (voucher, { productId, id, category }) => {
  if (voucher.scope === 'semua') return true
  const [kind, value] = voucher.scope.split(':')
  return kind === 'kat' ? category === value : (productId ?? id) === value
}
export function scopeLabel(voucher, products) {
  const [kind, value] = voucher.scope.split(':')
  if (kind === 'kat') return categoryLabel(value)
  if (kind === 'brg') return products.find((p) => p.id === value)?.name ?? 'Barang yang sudah dihapus'
  return 'Semua barang'
}
export const voucherValue = (v) => (v.type === 'pct' ? `${v.value}%` : v.value >= 1e6 ? `${(v.value / 1e6).toLocaleString('id-ID')} jt` : `${(v.value / 1e3).toLocaleString('id-ID')} rb`)
export const voucherTerms = (v) =>
  [
    v.type === 'pct' ? `Diskon ${v.value}%${v.max ? `, maksimal ${rupiah(v.max)}` : ''}` : v.type === 'rp' ? `Potongan ${rupiah(v.value)}` : `Potongan ongkir sampai ${rupiah(v.value)}`,
    v.min ? `belanja minimal ${rupiah(v.min)}` : '',
  ]
    .filter(Boolean)
    .join(', ')

/* What the voucher takes off: `cut` from the goods, `shipCut` from the delivery fee. */
export function voucherCut(voucher, lines, fee) {
  const base = lines.filter((l) => inScope(voucher, l)).reduce((s, l) => s + lineTotal(l), 0)
  if (voucher.type === 'ongkir') return { cut: 0, shipCut: Math.min(voucher.value, fee) }
  if (voucher.type === 'rp') return { cut: Math.min(voucher.value, base), shipCut: 0 }
  const raw = Math.round((base * voucher.value) / 100)
  return { cut: Math.min(raw, voucher.max || raw, base), shipCut: 0 }
}

/* Why this voucher cannot be used on these lines, or an empty string when it can. */
export function voucherProblem(voucher, { lines, orders, accountId, products, fee }) {
  const state = voucherState(voucher, orders)
  if (state === 'mati') return 'Voucher ini sedang tidak berlaku.'
  if (state === 'jadwal') return `Baru berlaku ${formatDate(voucher.from)}.`
  if (state === 'lewat') return `Sudah berakhir ${formatDate(voucher.until)}.`
  if (state === 'habis') return 'Kuotanya sudah habis.'
  if (voucher.type === 'ongkir' && fee === 0) return 'Tidak perlu voucher ongkir untuk ambil di toko.'
  if (accountId && usesOf(voucher, orders, accountId) >= voucher.perBuyer) return `Sudah Anda pakai ${voucher.perBuyer} kali, batasnya segitu per pembeli.`
  const mine = lines.filter((l) => inScope(voucher, l))
  if (!mine.length) return `Hanya untuk ${scopeLabel(voucher, products)}.`
  const base = mine.reduce((s, l) => s + lineTotal(l), 0)
  return base < voucher.min ? `Kurang ${rupiah(voucher.min - base)} lagi untuk memakainya.` : ''
}
