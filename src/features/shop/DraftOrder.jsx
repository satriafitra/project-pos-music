import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowSquareOutIcon, MapPinIcon } from '@phosphor-icons/react'
import clsx from 'clsx'
import { Button, Field } from '../../components/ui'
import Money from '../../components/Money'
import CancelDialog from '../orders/CancelDialog'
import { OrderTag } from '../orders/OrderBits'
import { PriceRows } from '../orders/OrderSummary'
import { check, focusFirstError, nameError, phoneError } from '../auth/validate'
import { rupiah } from '../../lib/format'
import { formatCoords, hasCoords, mapsUrl } from '../../lib/geo'
import { codAllowed, isDeferredPay, ONLINE_METHODS, PICKUP_SHIPPING, qrisAllowed, quoteOrder } from '../../lib/orders'
import { COD_LIMIT, lineTotal } from '../../lib/pricing'
import { categoryLabel } from '../../data/categories'
import { useShop } from '../../store/useShop'
import { useUi } from '../../store/useUi'
import LocationPicker from './LocationPicker'
import ProductPhoto from './ProductPhoto'
import VoucherPicker from './VoucherPicker'

const addressErrors = (a, pickup) =>
  check({
    name: nameError(a.name),
    phone: phoneError(a.phone),
    street: !pickup && a.street.trim().length < 8 ? 'Tulis jalan dan nomor rumah supaya kurir bisa menemukannya.' : '',
    city: !pickup && a.city.trim().length < 3 ? 'Tulis kota atau kabupaten.' : '',
  })

function Panel({ id, title, aside, children }) {
  return (
    <section aria-labelledby={id} className="min-w-0 rounded-panel bg-panel p-5 shadow-soft sm:p-7">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 id={id} className="wide text-2xl">
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  )
}

function Option({ name, checked, disabled, onChange, title, note, aside }) {
  return (
    <label
      className={clsx(
        'flex min-h-16 items-center gap-4 rounded-ctl border-2 px-4 py-3 transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-pine',
        checked ? 'border-pine bg-sunken' : 'border-line',
        disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:border-edge',
      )}
    >
      <input type="radio" name={name} className="size-5 shrink-0 accent-pine outline-none" checked={checked} disabled={disabled} onChange={onChange} />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        <span className="block text-sm text-soft">{note}</span>
      </span>
      {aside && <span className="shrink-0 font-semibold">{aside}</span>}
    </label>
  )
}

/* A checkout waiting for the buyer's decision. Everything that sets the price is on this page, with two ways out. */
export default function DraftOrder({ order, onPlaced }) {
  const state = useShop()
  const { patchDraft, placeOrder, settings, vouchers } = state
  const ringAll = useUi((s) => s.ringAll)
  const quote = quoteOrder(state, order)
  const { totals, voucher } = quote
  const pickup = quote.shipping.id === PICKUP_SHIPPING.id
  const [form, setForm] = useState(order.address)
  const [editing, setEditing] = useState(() => Boolean(addressErrors(order.address, pickup)))
  const [errors, setErrors] = useState({})
  const [failed, setFailed] = useState('')
  const [cancelling, setCancelling] = useState(false)
  const address = useRef(null)

  const codLimit = settings.codLimit ?? COD_LIMIT
  const qrisOk = qrisAllowed(totals.total)
  const codOk = !pickup && codAllowed(totals.total, codLimit)
  const tokoOk = pickup
  const payment =
    order.payment === 'qris' && !qrisOk
      ? 'transfer'
      : order.payment === 'cod' && !codOk
        ? pickup
          ? 'toko'
          : 'transfer'
        : order.payment === 'toko' && !tokoOk
          ? 'transfer'
          : order.payment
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
    setForm((prev) => ({
      ...prev,
      lat,
      lng,
      ...(street ? { street } : {}),
      ...(city ? { city } : {}),
    }))
    setErrors((prev) => ({ ...prev, street: undefined, city: undefined }))
  }

  /* Returns the address to deliver to, or null after pointing at what is missing. */
  const saveAddress = () => {
    const wrong = addressErrors(form, pickup)
    if (wrong) {
      setErrors(wrong)
      setEditing(true)
      focusFirstError(address.current)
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

  const place = () => {
    if (!saveAddress()) return
    if (payment !== order.payment) patch({ payment })
    const result = placeOrder(order.id, totals.total)
    if (result.error) return setFailed(result.error)
    ringAll()
    onPlaced(result.order)
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="wide text-[clamp(1.9rem,1.4rem+2vw,3.2rem)]">Cek pesanan Anda</h1>
        <OrderTag status="draf" />
        <p className="w-full text-soft">{order.no}. Barang baru disiapkan setelah Anda menekan Pesan sekarang.</p>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_390px]">
        <div className="min-w-0 space-y-6">
          <div ref={address}>
            <Panel id="alamat" title={pickup ? 'Data penerima' : 'Alamat pengiriman'} aside={!editing && <Button onClick={() => setEditing(true)}>{pickup ? 'Ubah data' : 'Ubah alamat'}</Button>}>
              {editing ? (
                <form
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault()
                    saveAddress()
                  }}
                  className="grid gap-4 sm:grid-cols-2"
                >
                  <Field label="Nama penerima" error={errors.name}>{(p) => <input {...p} className="field" autoComplete="name" maxLength={60} {...field('name')} />}</Field>
                  <Field label="Nomor telepon" error={errors.phone}>{(p) => <input {...p} type="tel" className="field" autoComplete="tel" {...field('phone')} />}</Field>
                  {!pickup && (
                    <>
                      <LocationPicker lat={form.lat} lng={form.lng} onPick={applyLocation} />
                      <Field label="Alamat" error={errors.street}>{(p) => <input {...p} className="field" autoComplete="street-address" maxLength={160} {...field('street')} />}</Field>
                      <Field label="Kota atau kabupaten" error={errors.city}>{(p) => <input {...p} className="field" autoComplete="address-level2" maxLength={60} {...field('city')} />}</Field>
                    </>
                  )}
                  <Button type="submit" variant="main" className="sm:col-span-2 sm:justify-self-start">
                    {pickup ? 'Simpan data' : 'Simpan alamat'}
                  </Button>
                </form>
              ) : (
                <address className="not-italic">
                  <strong>{order.address.name}</strong>, {order.address.phone}
                  <br />
                  {pickup
                    ? `Ambil langsung di ${settings.storeName}${settings.address ? `, ${settings.address}` : ''}`
                    : `${order.address.street}, ${order.address.city}`}
                  {!pickup && hasCoords(order.address) && (
                    <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                      <span className="slim inline-flex items-center gap-1 text-soft">
                        <MapPinIcon weight="fill" size={15} aria-hidden="true" className="text-rust" />
                        {formatCoords(order.address.lat, order.address.lng)}
                      </span>
                      <a
                        href={mapsUrl(order.address.lat, order.address.lng)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold underline underline-offset-4"
                      >
                        Lihat titik di peta
                        <ArrowSquareOutIcon weight="bold" size={14} aria-hidden="true" />
                      </a>
                    </span>
                  )}
                </address>
              )}
            </Panel>
          </div>

          <Panel id="barang" title="Barang yang dipesan">
            <ul>
              {quote.lines.map((l) => {
                const list = l.price * l.qty
                const net = lineTotal(l)
                return (
                  <li key={l.key} className="flex gap-4 border-b border-line py-4 first:pt-0 last:border-b-0 last:pb-0">
                    <ProductPhoto product={l} bare className="size-22 shrink-0 rounded-ctl" sizes="88px" />
                    <div className="flex min-w-0 flex-1 flex-wrap justify-between gap-x-6 gap-y-1">
                      <div className="min-w-0 sm:flex-1">
                        <Link to={`/toko/barang/${l.productId}`} className="-my-2.5 inline-block py-2.5 font-semibold leading-snug hover:underline">
                          {l.name}
                        </Link>
                        <p className="text-sm text-soft">{categoryLabel(l.category)}</p>
                        {l.variantLabel && <p className="text-sm">Varian: {l.variantLabel}</p>}
                      </div>
                      <p className="sm:text-right">
                        {l.qty} x {rupiah(net / l.qty)}
                        {net < list && (
                          <span className="block text-sm">
                            <s className="text-soft">{rupiah(list / l.qty)}</s> <strong className="text-alert">-{l.disc.value}%</strong>
                          </span>
                        )}
                      </p>
                    </div>
                  </li>
                )
              })}
            </ul>
            {quote.problems.length > 0 && (
              <div role="alert" className="mt-4 rounded-ctl bg-sunken px-4 py-3 text-alert">
                <p className="font-semibold">{quote.problems.join(' ')}</p>
                <p>Batalkan pesanan ini, lalu pilih jumlah atau varian lain.</p>
              </div>
            )}
          </Panel>

          <Panel id="kirim" title="Pengiriman">
            <fieldset className="grid gap-3 sm:grid-cols-2">
              <legend className="sr-only">Pilih pengiriman</legend>
              {[...settings.shipping, PICKUP_SHIPPING].map((s) => (
                <Option
                  key={s.id}
                  name="kirim"
                  checked={quote.shipping.id === s.id}
                  onChange={() => chooseShipping(s.id)}
                  title={s.label}
                  note={s.id === PICKUP_SHIPPING.id ? s.eta : `Perkiraan ${s.eta}`}
                  aside={s.fee ? rupiah(s.fee) : 'Gratis'}
                />
              ))}
            </fieldset>
            <Field label="Pesan untuk toko (boleh kosong)" className="mt-4">
              {(p) => <input {...p} className="field" autoComplete="off" maxLength={160} value={order.note} onChange={(e) => patch({ note: e.target.value })} />}
            </Field>
          </Panel>

          <Panel id="voucher" title="Voucher diskon">
            <VoucherPicker vouchers={vouchers} context={quote.context} fee={quote.shipping.fee} value={order.voucherId} onChange={(voucherId) => patch({ voucherId })} />
          </Panel>

          <Panel id="bayar" title="Metode pembayaran">
            <fieldset className="grid gap-3">
              <legend className="sr-only">Pilih metode pembayaran</legend>
              {ONLINE_METHODS.map((m) => {
                const blocked = (m.id === 'qris' && !qrisOk) || (m.id === 'cod' && !codOk) || (m.id === 'toko' && !tokoOk)
                const note =
                  m.id === 'qris' && !qrisOk
                    ? 'Total ini melewati batas QRIS Rp10 juta.'
                    : m.id === 'cod'
                      ? pickup
                        ? 'COD hanya untuk pengiriman lewat kurir.'
                        : !codLimit
                          ? 'COD sedang dinonaktifkan oleh toko.'
                          : !codOk
                            ? `Total ini melewati batas COD ${rupiah(codLimit)}.`
                            : `Bayar ke kurir saat paket sampai, maksimal ${rupiah(codLimit)}.`
                      : m.id === 'toko' && !tokoOk
                        ? 'Pilih pengiriman Ambil di toko untuk bayar langsung di kasir.'
                        : m.note
                return <Option key={m.id} name="bayar" checked={payment === m.id} disabled={blocked} onChange={() => patch({ payment: m.id })} title={m.label} note={note} />
              })}
            </fieldset>
            {payment === 'transfer' && (settings.bank?.number || settings.bank?.name) && (
              <p className="mt-3 rounded-ctl bg-sunken px-4 py-2.5 text-sm">
                Rekening tujuan:{' '}
                <strong>
                  {[settings.bank.name, settings.bank.number].filter(Boolean).join(' ')}
                  {settings.bank.holder ? ` a.n. ${settings.bank.holder}` : ''}
                </strong>
              </p>
            )}
            {payment !== order.payment && (
              <p role="status" className="mt-3 rounded-ctl bg-sunken px-4 py-2.5 text-sm text-soft">
                Metode pembayaran dialihkan ke <strong>{ONLINE_METHODS.find((m) => m.id === payment)?.label}</strong> karena pilihan sebelumnya tidak berlaku untuk pesanan ini.
              </p>
            )}
          </Panel>
        </div>

        <section aria-labelledby="rincian" className="overflow-hidden rounded-panel bg-panel shadow-soft lg:sticky lg:top-28">
          <div aria-hidden="true" className="stripes h-3" />
          <div className="p-6">
            <h2 id="rincian" className="wide text-2xl">
              Rincian harga
            </h2>
            <PriceRows order={{ ...totals, voucher, shipping: quote.shipping, ppn: settings.ppn, taxIncluded: settings.priceIncludesTax }} />
            {quote.voucherIssue && (
              <p role="alert" className="mt-3 rounded-ctl bg-sunken px-4 py-2.5">
                Voucher tidak jadi dipakai. {quote.voucherIssue}
              </p>
            )}
            {totals.gross - totals.subtotal + (voucher?.cut ?? 0) + (voucher?.shipCut ?? 0) > 0 && (
              <p className="mt-4 rounded-ctl bg-amber px-4 py-2.5 font-semibold text-coal">
                Anda hemat <Money value={totals.gross - totals.subtotal + (voucher?.cut ?? 0) + (voucher?.shipCut ?? 0)} />
              </p>
            )}
            {failed && (
              <p role="alert" className="mt-4 font-semibold text-alert">
                {failed}
              </p>
            )}
            <div className="mt-5 grid gap-3">
              <Button variant="pay" className="min-h-14! text-lg" disabled={quote.problems.length > 0} onClick={place}>
                Pesan sekarang
              </Button>
              <Button variant="warn" className="min-h-13!" onClick={() => setCancelling(true)}>
                Batalkan pesanan
              </Button>
            </div>
            <p className="mt-3 text-sm text-soft">
              {isDeferredPay(payment)
                ? 'Setelah dipesan, masih bisa dibatalkan selama barang belum diserahkan.'
                : `Selesaikan pembayaran dalam ${settings.payHours ?? 24} jam agar stok tetap terjaga. Masih bisa dibatalkan sebelum dikirim.`}
            </p>
          </div>
        </section>
      </div>
      {cancelling && <CancelDialog order={order} by="pembeli" onClose={() => setCancelling(false)} />}
    </>
  )
}
