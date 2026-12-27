import { discountAmount } from './pricing'

/* A product may come in several colours and versions. Units with a serial number are tied to a variant through `unitOf`;
   everything else keeps a count on the variant itself. An unknown variant always means the first one. */
export const variantOf = (product, id) => product?.variants?.find((v) => v.id === id) ?? product?.variants?.[0] ?? null
export const variantLabel = (v) => (v ? [v.color, v.version].filter(Boolean).join(', ') : '')
export const variantOfUnit = (product, serial) => variantOf(product, product.unitOf?.[serial])
export const unitsOf = (product, variant) => (variant ? product.serials.filter((sn) => variantOfUnit(product, sn).id === variant.id) : product.serials)
export const stockOf = (product, variant) => (product.serials ? unitsOf(product, variant).length : variant ? variant.stock : product.stock)

export const listPrice = (product, variant) => product.price + (variant?.add ?? 0)
export function netPrice(product, variant) {
  const list = listPrice(product, variant)
  return list - discountAmount({ type: 'pct', value: product.discount }, list)
}
/* The variant with the lowest price sets the price on a card. */
export function cheapest(product) {
  const list = product.variants?.length ? product.variants : [null]
  return list.reduce((a, b) => (listPrice(product, b) < listPrice(product, a) ? b : a))
}

export const makeLine = (product, variant) => ({
  productId: product.id,
  category: product.category,
  name: product.name,
  sku: product.sku,
  photo: variant?.photo ?? product.photo,
  price: listPrice(product, variant),
  cost: product.cost,
  variantId: variant?.id ?? null,
  variantLabel: variantLabel(variant),
  disc: product.discount ? { type: 'pct', value: product.discount } : { type: 'rp', value: 0 },
})
