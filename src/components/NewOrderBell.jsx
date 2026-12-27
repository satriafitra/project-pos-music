import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useShop } from '../store/useShop'
import { useUi } from '../store/useUi'

/* Rings when a buyer places an order or says they have paid, also when that happened in another tab. */
export default function NewOrderBell() {
  const orders = useShop((s) => s.orders)
  const { toast, ringAll } = useUi()
  const navigate = useNavigate()
  const seen = useRef(null)
  useEffect(() => {
    const now = new Map(orders.filter((o) => o.status === 'baru').map((o) => [o.id, o]))
    if (seen.current) {
      for (const [id, o] of now) {
        const before = seen.current.get(id)
        if (before && before.claimed === o.claimed) continue
        ringAll()
        toast(before ? `${o.address.name} bilang sudah membayar ${o.no}.` : `Pesanan baru dari ${o.address.name}.`, { label: 'Buka', run: () => navigate(`/pesanan?no=${o.no}`) })
      }
    }
    seen.current = now
  }, [orders, toast, ringAll, navigate])
  return null
}
