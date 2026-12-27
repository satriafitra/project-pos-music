import { useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { CATEGORIES } from '../../data/categories'
import { can } from '../../lib/access'
import { freeStock } from '../../lib/orders'
import { useAccount } from '../../store/useAccount'
import { useShop } from '../../store/useShop'
import { useUi } from '../../store/useUi'

const NONE = []

/* The signed-in buyer's basket, joined with today's price and stock. */
export function useBasket() {
  const account = useAccount()
  const basket = useShop((s) => (account ? s.baskets[account.id] : null) ?? NONE)
  const products = useShop((s) => s.products)
  const cart = useShop((s) => s.cart)
  const held = useShop((s) => s.held)
  return useMemo(() => {
    const items = basket.flatMap(({ productId, qty }) => {
      const product = products.find((p) => p.id === productId)
      return product ? [{ product, qty, free: product.price ? freeStock({ cart, held }, product) : 0 }] : []
    })
    return { items, count: items.reduce((s, i) => s + i.qty, 0) }
  }, [basket, products, cart, held])
}

/* Adding asks a guest to sign in first, then brings them back to the same page. */
export function useAddToBasket() {
  const account = useAccount()
  const setBasket = useShop((s) => s.setBasket)
  const { toast, fly, ringString } = useUi()
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  return (product, { qty = 1, img } = {}) => {
    if (!can(account, 'belanja')) {
      navigate('/masuk', { state: { from: pathname + search, why: 'Masuk dulu supaya keranjangnya tersimpan.' } })
      return false
    }
    const state = useShop.getState()
    const had = state.baskets[account.id]?.find((i) => i.productId === product.id)?.qty ?? 0
    const free = freeStock(state, product)
    if (had + qty > free) {
      toast(free === 0 ? `${product.name} sudah habis.` : `Stok ${product.name} hanya ${free}, dan ${had} sudah di keranjang.`)
      return false
    }
    setBasket(product.id, had + qty)
    ringString(CATEGORIES.findIndex((c) => c.id === product.category))
    fly(img)
    toast(`${product.name} masuk keranjang.`)
    return true
  }
}
