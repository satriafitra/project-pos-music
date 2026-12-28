import { rupiah } from '../../lib/format'
import { codAllowed, PICKUP_SHIPPING, qrisAllowed } from '../../lib/orders'
import { COD_LIMIT } from '../../lib/pricing'

/* Why each method cannot pay for this order, or an empty string when it can. */
export function blockedBy({ total, shippingId, codLimit }) {
  const pickup = shippingId === PICKUP_SHIPPING.id
  return {
    transfer: '',
    qris: qrisAllowed(total) ? '' : 'total melewati batas Rp10 juta',
    cod: pickup ? 'hanya untuk pengiriman lewat kurir' : !codLimit ? 'sedang dinonaktifkan toko' : codAllowed(total, codLimit) ? '' : `total melewati batas ${rupiah(codLimit)}`,
    toko: pickup ? '' : 'pilih Ambil di toko dulu di bagian Pengiriman',
  }
}

/* The method this order really uses: the chosen one, or the closest that still works after the total or delivery changed. */
export function usablePayment(chosen, order) {
  const why = blockedBy({ ...order, codLimit: order.settings.codLimit ?? COD_LIMIT })
  if (!why[chosen]) return chosen
  return chosen === 'cod' && !why.toko ? 'toko' : 'transfer'
}
