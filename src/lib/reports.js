import { eachDayOfInterval, format, startOfDay, subDays } from 'date-fns'
import { CATEGORIES } from '../data/categories'
import { lineTotal, refundedOf } from './pricing'

export const OPEN_HOUR = 10
export const HOURS = Array.from({ length: 12 }, (_, i) => OPEN_HOUR + i)

export const salesBetween = (sales, from, to) =>
  sales.filter((s) => {
    const t = new Date(s.at)
    return t >= from && t <= to
  })

export const revenueOf = (sales) => sales.reduce((s, x) => s + x.total - refundedOf(x), 0)

const returnedKeys = (sale) => new Set((sale.returns ?? []).flatMap((r) => r.keys))

// Spreads the cart discount over lines so category sums equal the sale total.
export function soldLines(sales) {
  return sales.flatMap((sale) => {
    const gone = returnedKeys(sale)
    const all = sale.lines.reduce((s, l) => s + lineTotal(l), 0) || 1
    const netSale = sale.total - sale.tax
    return sale.lines
      .filter((l) => !gone.has(l.key))
      .map((l) => {
        const share = lineTotal(l) / all
        return { ...l, at: sale.at, revenue: share * sale.total, net: share * netSale, costTotal: (l.cost || 0) * l.qty }
      })
  })
}

export function fretboard(sales) {
  const cells = new Map()
  for (const l of soldLines(sales)) {
    const hour = new Date(l.at).getHours()
    if (!HOURS.includes(hour) || !CATEGORIES.some((c) => c.id === l.category)) continue
    const key = `${l.category}-${hour}`
    const c = cells.get(key) ?? { category: l.category, hour, qty: 0, revenue: 0 }
    c.qty += l.qty
    c.revenue += l.revenue
    cells.set(key, c)
  }
  return cells
}

export function daily(sales, days, now = new Date()) {
  const byDay = new Map()
  for (const s of sales) {
    const k = format(new Date(s.at), 'yyyy-MM-dd')
    byDay.set(k, (byDay.get(k) ?? 0) + s.total - refundedOf(s))
  }
  return eachDayOfInterval({ start: startOfDay(subDays(now, days - 1)), end: startOfDay(now) }).map((d) => ({
    date: d,
    value: byDay.get(format(d, 'yyyy-MM-dd')) ?? 0,
  }))
}

export function groupLines(sales, keyOf) {
  const map = new Map()
  for (const l of soldLines(sales)) {
    const key = keyOf(l)
    const g = map.get(key) ?? { key, sample: l, qty: 0, revenue: 0, profit: 0 }
    g.qty += l.qty
    g.revenue += l.revenue
    g.profit += l.net - l.costTotal
    map.set(key, g)
  }
  return [...map.values()].sort((a, b) => b.revenue - a.revenue)
}

export function byMethod(sales) {
  const map = new Map()
  for (const s of sales) {
    for (const p of s.payments) map.set(p.method, (map.get(p.method) ?? 0) + p.amount)
    for (const r of s.returns ?? []) map.set(r.method, (map.get(r.method) ?? 0) - (r.amount + (r.shipping ?? 0)))
  }
  return [...map]
    .map(([key, value]) => ({ key, value: Math.max(0, value) }))
    .filter((m) => m.value > 0)
    .sort((a, b) => b.value - a.value)
}
