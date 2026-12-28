export const QRIS_LIMIT = 10_000_000
export const COD_LIMIT = 5_000_000

export const METHODS = [
  { id: 'tunai', label: 'Tunai' },
  { id: 'qris', label: 'QRIS' },
  { id: 'kartu', label: 'Kartu debit/kredit' },
  { id: 'transfer', label: 'Transfer bank' },
]
export const methodLabel = (id) =>
  id === 'cod' ? 'COD lewat kurir' : id === 'toko' ? 'Bayar di toko' : (METHODS.find((m) => m.id === id)?.label ?? id)

export function discountAmount(disc, base) {
  if (!disc?.value) return 0
  const raw = disc.type === 'pct' ? (base * Math.min(disc.value, 100)) / 100 : disc.value
  return Math.min(Math.round(raw), base)
}

export const lineGross = (l) => l.price * l.qty
export const lineTotal = (l) => lineGross(l) - discountAmount(l.disc, lineGross(l))

export function cartTotals(cart, settings) {
  const gross = cart.lines.reduce((s, l) => s + lineGross(l), 0)
  const subtotal = cart.lines.reduce((s, l) => s + lineTotal(l), 0)
  const cartDiscount = discountAmount(cart.discount, subtotal)
  const net = subtotal - cartDiscount
  const rate = settings.ppn
  const tax = settings.priceIncludesTax
    ? Math.round((net * rate) / (100 + rate))
    : Math.round((net * rate) / 100)
  const total = settings.priceIncludesTax ? net : net + tax
  const tradeIn = Math.min(cart.tradeIn?.value ?? 0, total)
  return {
    gross,
    subtotal,
    discount: gross - net,
    cartDiscount,
    tax,
    total,
    tradeIn,
    due: total - tradeIn,
    count: cart.lines.reduce((s, l) => s + l.qty, 0),
  }
}

export const paidOf = (sale) => sale.payments.reduce((s, p) => s + p.amount, 0)
export const outstandingOf = (sale) =>
  sale.status === 'dp' ? Math.max(0, sale.due - paidOf(sale)) : 0
export const refundedOf = (sale) => (sale.returns ?? []).reduce((s, r) => s + r.amount, 0)

// Refunds are proportional to what each line contributed after cart-level discounts.
export function refundValue(sale, keys) {
  const all = sale.lines.reduce((s, l) => s + lineTotal(l), 0)
  if (!all) return 0
  const picked = sale.lines.filter((l) => keys.includes(l.key)).reduce((s, l) => s + lineTotal(l), 0)
  const share = Math.round((picked / all) * sale.total)
  return Math.min(share, Math.max(0, paidOf(sale) - refundedOf(sale)))
}

export function cashSuggestions(amount) {
  const steps = [10_000, 50_000, 100_000, 500_000, 1_000_000]
  const set = new Set(steps.map((s) => Math.ceil(amount / s) * s).filter((v) => v > amount))
  return [amount, ...[...set].sort((a, b) => a - b)].slice(0, 4)
}

export function shiftCash(shift, sales) {
  let cashIn = 0
  let cashOut = 0
  for (const s of sales) {
    for (const p of s.payments) if (p.shiftId === shift.id && p.method === 'tunai') cashIn += p.amount
    for (const r of s.returns ?? []) if (r.shiftId === shift.id && r.method === 'tunai') cashOut += r.amount
  }
  const moves = shift.moves.reduce((t, m) => t + (m.type === 'masuk' ? m.amount : -m.amount), 0)
  return { cashIn, cashOut, moves, expected: shift.openingCash + cashIn - cashOut + moves }
}
