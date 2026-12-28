import { useMemo, useRef, useState } from 'react'
import { Button, Field } from '../../components/ui'
import Money from '../../components/Money'
import CancelDialog from '../orders/CancelDialog'
import { PriceRows } from '../orders/OrderSummary'
import { check, focusFirstError, nameError, phoneError } from '../auth/validate'
import { hasCoords } from '../../lib/geo'
import { isDeferredPay, PICKUP_SHIPPING, quoteOrder } from '../../lib/orders'
import { useShop } from '../../store/useShop'
import { useUi } from '../../store/useUi'
import { Section, TextButton } from './CheckoutParts'
import ConfirmOrder from './ConfirmOrder'
import DeliveryStep from './DeliveryStep'
import OrderItems from './OrderItems'
import { usablePayment } from './payment'
import PaymentStep from './PaymentStep'
import { BuyBar, Slip } from './Slip'
import VoucherPicker from './VoucherPicker'

const addressErrors = (a, pickup) =>
  check({
    name: nameError(a.name),
    phone: phoneError(a.phone),
    street: !pickup && a.street.trim().length < 8 ? 'Tulis jalan dan nomor rumah supaya kurir bisa menemukannya.' : '',
    city: !pickup && a.city.trim().length < 3 ? 'Tulis kota atau kabupaten.' : '',
  })

/* A checkout waiting for the buyer's decision. Everything that sets the price is on this page, with two ways out. */
export default function DraftOrder({ order, onPlaced }) {
  const products = useShop((s) => s.products)
  const orders = useShop((s) => s.orders)
  const vouchers = useShop((s) => s.vouchers)
  const settings = useShop((s) => s.settings)
  const cart = useShop((s) => s.cart)
  const held = useShop((s) => s.held)
  const patchDraft = useShop((s) => s.patchDraft)
  const placeOrder = useShop((s) => s.placeOrder)
  const ringAll = useUi((s) => s.ringAll)
  const quote = useMemo(
    () => quoteOrder({ products, orders, vouchers, settings, cart, held }, order),
    [products, orders, vouchers, settings, cart, held, order],
  )
  const { totals, voucher, shipping } = quote
  const pickup = shipping.id === PICKUP_SHIPPING.id
  const payment = usablePayment(order.payment, { total: totals.total, shippingId: shipping.id, settings })
  const saved = totals.gross - totals.subtotal + (voucher?.cut ?? 0) + (voucher?.shipCut ?? 0)
  const [form, setForm] = useState(order.address)
  const [editing, setEditing] = useState(() => Boolean(addressErrors(order.address, pickup)))
  const [errors, setErrors] = useState({})
  const [failed, setFailed] = useState('')
  const [dialog, setDialog] = useState(null)
  const delivery = useRef(null)

  const patch = (value) => {
    setFailed('')
    patchDraft(order.id, value)
  }
  const chooseShipping = (id) => {
    const nextPickup = id === PICKUP_SHIPPING.id
    const next = { shippingId: id }
    if (nextPickup && order.payment === 'cod') next.payment = 'toko'
    if (!nextPickup && order.payment === 'toko') next.payment = 'transfer'
    if (!nextPickup && addressErrors(form, false)) setEditing(true)
    patch(next)
  }
  const field = (key) => ({
    value: form[key] ?? '',
    onChange: (e) => {
      setForm({ ...form, [key]: e.target.value })
      setErrors({ ...errors, [key]: undefined })
    },
  })
  const applyLocation = ({ lat, lng, street, city }) => {
    setForm((prev) => ({ ...prev, lat, lng, ...(street ? { street } : {}), ...(city ? { city } : {}) }))
    setErrors((prev) => ({ ...prev, street: undefined, city: undefined }))
  }

  /* Returns the address to deliver to, or null after pointing at what is missing. */
  const saveAddress = () => {
    const wrong = addressErrors(form, pickup)
    if (wrong) {
      setErrors(wrong)
      setEditing(true)
      focusFirstError(delivery.current)
      return null
    }
    const clean = {
      name: (form.name ?? '').trim(),
      phone: (form.phone ?? '').trim(),
      street: (form.street ?? '').trim(),
      city: (form.city ?? '').trim(),
      ...(hasCoords(form) ? { lat: form.lat, lng: form.lng } : { lat: null, lng: null }),
    }
    patch({ address: clean })
    setForm(clean)
    setEditing(false)
    return clean
  }

  const askPlace = () => saveAddress() && setDialog('place')
  const place = () => {
    setDialog(null)
    if (!saveAddress()) return
    if (payment !== order.payment) patch({ payment })
    const result = placeOrder(order.id, totals.total)
    if (result.error) return setFailed(result.error)
    ringAll()
    onPlaced(result.order)
  }

  const blocked = quote.problems.length > 0
  const failure = failed && (
    <p role="alert" className="mt-4 font-semibold text-alert">
      {failed}
    </p>
  )

  return (
    <>
      <div className="mb-8">
        <h1 className="wide text-[clamp(1.9rem,1.4rem+2vw,3.2rem)]">Cek pesanan Anda</h1>
        <p className="mt-1 text-soft">{order.no}. Barang baru disiapkan setelah Anda menekan Pesan sekarang.</p>
      </div>
      <div className="grid items-start gap-x-10 gap-y-2 lg:grid-cols-[minmax(0,1fr)_380px] xl:gap-x-14">
        <div className="min-w-0">
          <Section id="barang" title="Barang">
            <OrderItems lines={quote.lines} />
            {blocked && (
              <div role="alert" className="mt-5 text-alert">
                <p className="font-semibold">{quote.problems.join(' ')}</p>
                <p>Batalkan pesanan ini, lalu pilih jumlah atau varian lain.</p>
              </div>
            )}
          </Section>

          <Section id="kirim" title="Pengiriman" ref={delivery}>
              <DeliveryStep
                shipping={shipping}
                options={[...settings.shipping, PICKUP_SHIPPING]}
                onShipping={chooseShipping}
                address={order.address}
                editing={editing}
                onEdit={() => setEditing(true)}
                field={field}
                errors={errors}
                form={form}
                onLocation={applyLocation}
                onSave={saveAddress}
              />
              <Field label="Pesan untuk toko (boleh kosong)" className="mt-6">
                {(p) => <input {...p} className="field" autoComplete="off" maxLength={160} value={order.note} onChange={(e) => patch({ note: e.target.value })} />}
              </Field>
          </Section>

          <Section id="voucher" title="Voucher">
            <VoucherPicker vouchers={vouchers} context={quote.context} fee={shipping.fee} value={order.voucherId} onChange={(voucherId) => patch({ voucherId })} />
            {quote.voucherIssue && (
              <p role="alert" className="mt-3 font-semibold text-alert">
                Voucher tidak jadi dipakai. {quote.voucherIssue}
              </p>
            )}
          </Section>

          <Section id="bayar" title="Pembayaran">
            <PaymentStep total={totals.total} shippingId={shipping.id} settings={settings} chosen={order.payment} onChange={(id) => patch({ payment: id })} />
          </Section>
        </div>

        <Slip aria-labelledby="rincian" className="lg:sticky lg:top-28">
          <h2 id="rincian" className="wide text-2xl">
            Rincian harga
          </h2>
          <PriceRows order={{ ...totals, voucher, shipping, ppn: settings.ppn, taxIncluded: settings.priceIncludesTax }} />
          {saved > 0 && (
            <p className="mt-3 font-semibold text-alert">
              Anda hemat <Money value={saved} />
            </p>
          )}
          <div className="max-lg:hidden">
            {failure}
            <Button variant="pay" className="mt-6 min-h-14! w-full text-lg" disabled={blocked} onClick={askPlace}>
              Pesan sekarang
            </Button>
          </div>
          <p className="mt-4 text-sm text-soft">
            {isDeferredPay(payment)
              ? 'Setelah dipesan, masih bisa dibatalkan selama barang belum diserahkan.'
              : `Selesaikan pembayaran dalam ${settings.payHours ?? 24} jam agar stok tetap terjaga. Masih bisa dibatalkan sebelum dikirim.`}
          </p>
          <TextButton className="mt-1 text-alert" onClick={() => setDialog('cancel')}>
            Batalkan pesanan
          </TextButton>
        </Slip>
      </div>
      <div className="lg:hidden">{failure}</div>
      <BuyBar>
        <p className="min-w-0 leading-tight">
          <span className="block text-sm text-soft">Total</span>
          <Money value={totals.total} className="wide text-xl" />
        </p>
        <Button variant="pay" className="ml-auto min-h-13! px-6! max-[359px]:px-4!" disabled={blocked} onClick={askPlace}>
          Pesan sekarang
        </Button>
      </BuyBar>
      {dialog === 'place' && <ConfirmOrder quote={quote} address={order.address} payment={payment} pickup={pickup} onPlace={place} onClose={() => setDialog(null)} />}
      {dialog === 'cancel' && <CancelDialog order={order} by="pembeli" onClose={() => setDialog(null)} />}
    </>
  )
}
