import { useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { CATEGORIES } from '../../data/categories'
import { can } from '../../lib/access'
import { freeStock } from '../../lib/orders'
import { netPrice, listPrice, variantLabel, variantOf } from '../../lib/variants'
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
    const items = basket.flatMap(({ productId, variantId, qty }) => {
      const product = products.find((p) => p.id === productId)
      if (!product) return []
      const variant = variantOf(product, variantId)
      return [{ key: `${productId}-${variant?.id ?? ''}`, product, variant, qty, price: netPrice(product, variant), list: listPrice(product, variant), free: product.price ? freeStock({ cart, held }, product, variant) : 0 }]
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
  return (product, { variant = null, qty = 1, img } = {}) => {
    if (!can(account, 'belanja')) {
      navigate('/masuk', { state: { from: pathname + search, why: 'Masuk dulu supaya keranjangnya tersimpan.' } })
      return false
    }
    const state = useShop.getState()
    const had = state.baskets[account.id]?.find((i) => i.productId === product.id && (variantOf(product, i.variantId)?.id ?? null) === (variant?.id ?? null))?.qty ?? 0
    const free = freeStock(state, product, variant)
    const name = [product.name, variantLabel(variant)].filter(Boolean).join(', ')
    if (had + qty > free) {
      toast(free === 0 ? `${name} sudah habis.` : `Stok ${name} hanya ${free}, dan ${had} sudah di keranjang.`)
      return false
    }
    setBasket(product.id, variant?.id ?? null, had + qty)
    ringString(CATEGORIES.findIndex((c) => c.id === product.category))
    fly(img)
    toast(`${name} masuk keranjang.`)
    return true
  }
}

/* Checkout goes straight to the order in "Pesanan saya", where the buyer confirms or cancels it. */
export function useStartOrder() {
  const account = useAccount()
  const startOrder = useShop((s) => s.startOrder)
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  return (items) => {
    if (!can(account, 'belanja')) return navigate('/masuk', { state: { from: pathname + search, why: 'Masuk dulu supaya pesanannya tersimpan di akun Anda.' } })
    navigate(`/toko/pesanan/${startOrder(items).no}`)
  }
}
