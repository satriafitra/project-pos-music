import { useMemo } from 'react'
import { useShop } from '../../store/useShop'

const EMPTY = { sold: 0, stars: 0, count: 0 }

/* Units sold come from the books, at the counter and online. Stars come from reviews. Nothing here is typed in by hand. */
export function useStats() {
  const sales = useShop((s) => s.sales)
  const reviews = useShop((s) => s.reviews)
  return useMemo(() => {
    const map = new Map()
    const at = (id) => map.get(id) ?? map.set(id, { ...EMPTY }).get(id)
    for (const sale of sales) {
      const gone = new Set((sale.returns ?? []).flatMap((r) => r.keys))
      for (const l of sale.lines) if (l.productId && !gone.has(l.key)) at(l.productId).sold += l.qty
    }
    for (const r of reviews) {
      const g = at(r.productId)
      g.stars = (g.stars * g.count + r.stars) / (g.count + 1)
      g.count += 1
    }
    return (id) => map.get(id) ?? EMPTY
  }, [sales, reviews])
}
