import { rupiah } from '../../lib/format'
import { ONLINE_METHODS } from '../../lib/orders'
import { COD_LIMIT } from '../../lib/pricing'
import { Choices } from './CheckoutParts'
import { blockedBy, usablePayment } from './payment'

/* Only methods that work are offered. The others are named below with the reason, so they are not mistaken for choices. */
export default function PaymentStep({ total, shippingId, settings, chosen, onChange }) {
  const codLimit = settings.codLimit ?? COD_LIMIT
  const why = blockedBy({ total, shippingId, codLimit })
  const payment = usablePayment(chosen, { total, shippingId, settings })
  const bank = settings.bank ?? {}
  const account = [bank.name, bank.number].filter(Boolean).join(' ')
  const note = (m) => {
    if (m.id === 'cod') return `Bayar ke kurir saat paket sampai, maksimal ${rupiah(codLimit)}.`
    if (m.id === 'transfer' && account) return `Ke ${account}${bank.holder ? ` a.n. ${bank.holder}` : ''}. ${m.note}`
    return m.note
  }
  const blocked = ONLINE_METHODS.filter((m) => why[m.id])
  return (
    <>
      <Choices name="bayar" legend="Pilih metode pembayaran" value={payment} onChange={onChange} options={ONLINE_METHODS.filter((m) => !why[m.id]).map((m) => ({ id: m.id, title: m.label, note: note(m) }))} />
      {payment !== chosen && (
        <p role="status" className="mt-3 font-semibold">
          Pembayaran dialihkan ke {ONLINE_METHODS.find((m) => m.id === payment)?.label}, karena pilihan sebelumnya tidak berlaku untuk pesanan ini.
        </p>
      )}
      {blocked.length > 0 && (
        <div className="mt-4 text-sm text-soft">
          <p>Belum bisa dipakai untuk pesanan ini:</p>
          <ul className="mt-1 space-y-0.5">
            {blocked.map((m) => (
              <li key={m.id}>
                <span className="font-semibold">{m.label}</span>, {why[m.id]}.
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  )
}
