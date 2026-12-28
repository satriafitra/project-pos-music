import { cartTotals, COD_LIMIT, lineGross, lineTotal, QRIS_LIMIT } from './pricing'
import { makeLine, stockOf, unitsOf, variantLabel, variantOf } from './variants'
import { voucherCut, voucherProblem } from './vouchers'

/* A checkout the buyer has not confirmed yet. It holds no stock and the shop does not see it. */
export const DRAFT = { id: 'draf', label: 'Belum dipesan', short: 'Belum dipesan' }

export const ORDER_STAGES = [
  { id: 'baru', label: 'Menunggu konfirmasi', short: 'Menunggu' },
  { id: 'dikemas', label: 'Dikemas', short: 'Dikemas' },
  { id: 'dikirim', label: 'Dikirim', short: 'Dikirim' },
  { id: 'diterima', label: 'Sampai', short: 'Sampai' },
]
export const CANCELLED = { id: 'dibatalkan', label: 'Dibatalkan', short: 'Dibatalkan' }
/* The buyer follows three frets. An order still waiting for the cashier already sits on the first one. */
export const TRACK_STAGES = ORDER_STAGES.slice(1)
export const ORDER_STATUSES = [...ORDER_STAGES, CANCELLED]
export const statusLabel = (id) => [DRAFT, ...ORDER_STATUSES].find((s) => s.id === id)?.label ?? id
/* An order picked up at the shop is never sent, so its stages have their own names. */
export const stageLabel = (id, pickup) => (pickup && { dikemas: 'Disiapkan', dikirim: 'Siap diambil', diterima: 'Diambil' }[id]) || statusLabel(id)
export const isOpenOrder = (o) => ['baru', 'dikemas', 'dikirim'].includes(o.status)

export const PICKUP_SHIPPING = { id: 'ambil', label: 'Ambil di toko', eta: 'Siap setelah disiapkan kasir', fee: 0 }
export const isPickup = (o) => o?.shipping?.id === PICKUP_SHIPPING.id || o?.shippingId === PICKUP_SHIPPING.id
export const isDeferredPay = (payment) => payment === 'cod' || payment === 'toko'

export const ONLINE_METHODS = [
  { id: 'transfer', label: 'Transfer bank', note: 'Kasir mencocokkan mutasi sebelum pesanan dikemas.' },
  { id: 'qris', label: 'QRIS', note: 'Untuk pesanan sampai Rp10 juta.' },
  { id: 'cod', label: 'Bayar di tempat (COD)', note: 'Bayar ke kurir saat paket sampai.' },
  { id: 'toko', label: 'Bayar di toko', note: 'Coba barangnya dulu, lalu bayar langsung di kasir saat ambil.' },
]

/* The buyer can cancel until the parcel leaves the shop. Staff can also cancel a parcel that came back. */
export const buyerCanCancel = (o) => ['draf', 'baru', 'dikemas'].includes(o.status)
export const staffCanCancel = isOpenOrder

export function orderTotals(lines, settings, fee, { cut = 0, shipCut = 0 } = {}) {
  const t = cartTotals({ lines, discount: { type: 'rp', value: cut }, tradeIn: null }, settings)
  return { gross: t.gross, subtotal: t.subtotal, goods: t.total, tax: t.tax, fee, total: t.total + fee - shipCut, count: t.count }
}
export const qrisAllowed = (total) => total <= QRIS_LIMIT
export const codAllowed = (total, limit = COD_LIMIT) => limit > 0 && total <= limit

/* What a buyer can still order. Units on an open or held ticket at the counter are already spoken for. */
export function freeUnits({ cart, held }, product, variant) {
  const taken = [cart, ...held.map((h) => h.cart)].flatMap((c) => c.lines).filter((l) => l.productId === product.id)
  if (product.serials) return unitsOf(product, variant).filter((sn) => !taken.some((l) => l.serial === sn))
  const mine = variant ? taken.filter((l) => variantOf(product, l.variantId).id === variant.id) : taken
  return Math.max(0, stockOf(product, variant) - mine.reduce((s, l) => s + l.qty, 0))
}
export const freeStock = (state, product, variant) => {
  const free = freeUnits(state, product, variant)
  return Array.isArray(free) ? free.length : free
}

/* Works out a draft with today's prices, stock, and vouchers, so nothing on the page can be out of date. */
export function quoteOrder(state, { items, shippingId, voucherId, accountId }) {
  const lines = []
  const problems = []
  for (const { productId, variantId, qty } of items) {
    const p = state.products.find((x) => x.id === productId)
    if (!p?.price) {
      problems.push('Satu barang sudah tidak dijual lagi.')
      continue
    }
    const variant = variantOf(p, variantId)
    const free = freeStock(state, p, variant)
    if (free < qty) problems.push(`${[p.name, variantLabel(variant)].filter(Boolean).join(', ')} ${free ? `tinggal ${free}` : 'sudah habis'}.`)
    lines.push({ ...makeLine(p, variant), key: `${productId}-${variant?.id ?? ''}`, serial: null, qty })
  }
  const shipping = shippingId === PICKUP_SHIPPING.id ? PICKUP_SHIPPING : (state.settings.shipping.find((x) => x.id === shippingId) ?? state.settings.shipping[0])
  const context = { lines, orders: state.orders, accountId, products: state.products, fee: shipping.fee }
  const voucher = state.vouchers.find((v) => v.id === voucherId)
  const voucherIssue = voucher ? voucherProblem(voucher, context) : ''
  const applied = voucher && !voucherIssue ? { id: voucher.id, code: voucher.code, ...voucherCut(voucher, lines, shipping.fee) } : null
  return { lines, problems, shipping, context, voucher: applied, voucherIssue, totals: orderTotals(lines, state.settings, shipping.fee, applied ?? {}) }
}

export const itemsOf = (order) => {
  const count = groupUnits(order.lines).length
  return (order.lines[0]?.name ?? 'Barang sudah tidak dijual') + (count > 1 ? ` dan ${count - 1} barang lain` : '')
}
/* Serial-numbered units are one line each in the order, but people read them as one item. */
export function groupUnits(lines) {
  const map = new Map()
  for (const l of lines) {
    const id = `${l.productId}-${l.variantId ?? ''}`
    const g = map.get(id) ?? { ...l, id, qty: 0, gross: 0, net: 0, serials: [] }
    g.qty += l.qty
    g.gross += lineGross(l)
    g.net += lineTotal(l)
    if (l.serial) g.serials.push(l.serial)
    map.set(id, g)
  }
  return [...map.values()]
}
