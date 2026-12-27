import { cartTotals, QRIS_LIMIT } from './pricing'

export const ORDER_STAGES = [
  { id: 'baru', label: 'Menunggu konfirmasi', short: 'Menunggu' },
  { id: 'dikemas', label: 'Dikemas', short: 'Dikemas' },
  { id: 'dikirim', label: 'Dikirim', short: 'Dikirim' },
  { id: 'diterima', label: 'Diterima', short: 'Diterima' },
]
export const CANCELLED = { id: 'dibatalkan', label: 'Dibatalkan', short: 'Dibatalkan' }
export const ORDER_STATUSES = [...ORDER_STAGES, CANCELLED]
export const statusLabel = (id) => ORDER_STATUSES.find((s) => s.id === id)?.label ?? id
export const isOpenOrder = (o) => o.status !== 'diterima' && o.status !== 'dibatalkan'

export const ONLINE_METHODS = [
  { id: 'transfer', label: 'Transfer bank', note: 'Kasir mencocokkan mutasi sebelum pesanan dikemas.' },
  { id: 'qris', label: 'QRIS', note: 'Untuk pesanan sampai Rp10 juta.' },
  { id: 'cod', label: 'Bayar di tempat (COD)', note: 'Bayar ke kurir saat paket sampai.' },
]

/* The buyer can cancel until the parcel leaves the shop. Staff can also cancel a parcel that came back. */
export const buyerCanCancel = (o) => o.status === 'baru' || o.status === 'dikemas'
export const staffCanCancel = isOpenOrder

export function orderTotals(lines, settings, fee) {
  const t = cartTotals({ lines, discount: null, tradeIn: null }, settings)
  return { goods: t.total, subtotal: t.subtotal, tax: t.tax, fee, total: t.total + fee, count: t.count }
}
export const qrisAllowed = (total) => total <= QRIS_LIMIT

/* What a buyer can still order. Units on an open or held ticket at the counter are already spoken for. */
export function freeUnits({ cart, held }, product) {
  const taken = [cart, ...held.map((h) => h.cart)].flatMap((c) => c.lines).filter((l) => l.productId === product.id)
  if (product.serials) return product.serials.filter((sn) => !taken.some((l) => l.serial === sn))
  return Math.max(0, product.stock - taken.reduce((s, l) => s + l.qty, 0))
}
export const freeStock = (state, product) => {
  const free = freeUnits(state, product)
  return Array.isArray(free) ? free.length : free
}

export const itemsOf = (order) => {
  const count = new Set(order.lines.map((l) => l.productId)).size
  return order.lines[0].name + (count > 1 ? ` dan ${count - 1} barang lain` : '')
}
/* Serial-numbered units are one line each in the order, but people read them as one item. */
export function groupUnits(lines) {
  const map = new Map()
  for (const l of lines) {
    const g = map.get(l.productId) ?? { ...l, qty: 0, serials: [] }
    g.qty += l.qty
    if (l.serial) g.serials.push(l.serial)
    map.set(l.productId, g)
  }
  return [...map.values()]
}
