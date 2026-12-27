import { useEffect, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import clsx from 'clsx'
import { Button, Field } from '../../components/ui'
import Money from '../../components/Money'
import ProductPhoto from '../../features/shop/ProductPhoto'
import { useBasket } from '../../features/shop/useBasket'
import { check, focusFirstError, nameError, phoneError } from '../../features/auth/validate'
import { rupiah } from '../../lib/format'
import { freeStock, ONLINE_METHODS, orderTotals, qrisAllowed } from '../../lib/orders'
import { useAccount } from '../../store/useAccount'
import { useShop } from '../../store/useShop'
import { useUi } from '../../store/useUi'

function Panel({ title, children }) {
  return (
    <fieldset className="min-w-0 rounded-panel bg-panel p-5 shadow-soft sm:p-7">
      <legend className="wide float-left mb-4 w-full text-2xl">{title}</legend>
      <div className="clear-both">{children}</div>
    </fieldset>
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

export default function Checkout() {
  const account = useAccount()
  const basket = useBasket()
  const state = useShop()
  const { settings, products, placeOrder } = state
  const ringAll = useUi((s) => s.ringAll)
  const [params] = useSearchParams()
  const direct = products.find((p) => p.id === params.get('barang') && p.price > 0)
  const items = direct
    ? [{ product: direct, qty: Math.max(1, Math.min(99, Number.parseInt(params.get('jumlah'), 10) || 1)), free: freeStock(state, direct) }]
    : basket.items

  const [form, setForm] = useState({ name: account.name, phone: account.phone, street: account.address?.street ?? '', city: account.address?.city ?? '', note: '' })
  const [shippingId, setShipping] = useState(settings.shipping[0].id)
  const [method, setMethod] = useState('transfer')
  const [errors, setErrors] = useState({})
  const [placed, setPlaced] = useState(null)

  useEffect(() => {
    document.title = 'Checkout | Senar'
  }, [])

  // The basket is empty right after ordering, so the finished order has to be checked first.
  if (placed) return <Navigate to={`/toko/pesanan/${placed}`} replace state={{ fresh: true }} />
  if (!items.length) return <Navigate to="/toko/keranjang" replace />

  const shipping = settings.shipping.find((s) => s.id === shippingId)
  const lines = items.map((i) => ({ price: i.product.price, qty: i.qty, disc: null }))
  const totals = orderTotals(lines, settings, shipping.fee)
  const qrisOk = qrisAllowed(totals.total)
  const payment = method === 'qris' && !qrisOk ? 'transfer' : method
  const field = (key) => ({
    value: form[key],
    onChange: (e) => {
      setForm({ ...form, [key]: e.target.value })
      setErrors({ ...errors, [key]: undefined, order: undefined })
    },
  })

  const submit = (e) => {
    e.preventDefault()
    const el = e.currentTarget
    const wrong = check({
      name: nameError(form.name),
      phone: phoneError(form.phone),
      street: form.street.trim().length < 8 ? 'Tulis jalan dan nomor rumah supaya kurir bisa menemukannya.' : '',
      city: form.city.trim().length < 3 ? 'Tulis kota atau kabupaten.' : '',
    })
    if (wrong) {
      setErrors(wrong)
      return focusFirstError(el)
    }
    const address = { name: form.name.trim(), phone: form.phone.trim(), street: form.street.trim(), city: form.city.trim() }
    const result = placeOrder(
      items.map((i) => ({ productId: i.product.id, qty: i.qty })),
      { address, shippingId, payment, note: form.note.trim() },
    )
    if (result.error) return setErrors({ order: result.error })
    ringAll()
    setPlaced(result.order.no)
  }

  return (
    <form onSubmit={submit} noValidate>
      <h1 className="wide mb-5 text-[clamp(2.2rem,1.6rem+2vw,3.4rem)]">Checkout</h1>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0 space-y-6">
          <Panel title="Dikirim ke mana?">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nama penerima" error={errors.name}>{(p) => <input {...p} className="field" autoComplete="name" maxLength={60} {...field('name')} />}</Field>
              <Field label="Nomor telepon" error={errors.phone}>{(p) => <input {...p} type="tel" className="field" autoComplete="tel" {...field('phone')} />}</Field>
              <Field label="Alamat" error={errors.street}>{(p) => <input {...p} className="field" autoComplete="street-address" maxLength={160} {...field('street')} />}</Field>
              <Field label="Kota atau kabupaten" error={errors.city}>{(p) => <input {...p} className="field" autoComplete="address-level2" maxLength={60} {...field('city')} />}</Field>
              <Field label="Pesan untuk toko (boleh kosong)" className="sm:col-span-2">{(p) => <input {...p} className="field" autoComplete="off" maxLength={160} {...field('note')} />}</Field>
            </div>
          </Panel>
          <Panel title="Pengiriman">
            <div className="grid gap-3 sm:grid-cols-2">
              {settings.shipping.map((s) => (
                <Option key={s.id} name="kirim" checked={shippingId === s.id} onChange={() => setShipping(s.id)} title={s.label} note={`Perkiraan ${s.eta}`} aside={rupiah(s.fee)} />
              ))}
            </div>
          </Panel>
          <Panel title="Cara bayar">
            <div className="grid gap-3">
              {ONLINE_METHODS.map((m) => {
                const blocked = m.id === 'qris' && !qrisOk
                return <Option key={m.id} name="bayar" checked={payment === m.id} disabled={blocked} onChange={() => setMethod(m.id)} title={m.label} note={blocked ? 'Total ini melewati batas QRIS Rp10 juta.' : m.note} />
              })}
            </div>
          </Panel>
        </div>

        <section aria-label="Ringkasan pesanan" className="overflow-hidden rounded-panel bg-panel shadow-soft lg:sticky lg:top-28">
          <div aria-hidden="true" className="stripes h-3" />
          <div className="p-6">
            <ul className="thin-scroll max-h-72 overflow-y-auto">
              {items.map(({ product, qty }) => (
                <li key={product.id} className="flex items-center gap-3 border-b border-line py-2.5">
                  <ProductPhoto product={product} bare className="size-14 shrink-0 rounded-ctl" sizes="56px" />
                  <span className="min-w-0 flex-1 leading-snug">
                    <span className="block font-semibold">{product.name}</span>
                    <span className="text-sm text-soft">{qty} barang</span>
                  </span>
                  <span className="shrink-0">{rupiah(product.price * qty)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-1 [&>div]:flex [&>div]:justify-between">
              <div>
                <dt className="text-soft">
                  {settings.priceIncludesTax ? 'Termasuk PPN' : 'PPN'} {settings.ppn}%
                </dt>
                <dd>{rupiah(totals.tax)}</dd>
              </div>
              <div>
                <dt className="text-soft">Ongkos kirim</dt>
                <dd>{rupiah(shipping.fee)}</dd>
              </div>
            </dl>
            <p className="mt-4 font-semibold">Total</p>
            <Money value={totals.total} className="wide block text-4xl" />
            {errors.order && (
              <p role="alert" className="mt-3 text-alert">
                {errors.order}{' '}
                <Link to="/toko/keranjang" className="font-semibold underline underline-offset-4">
                  Buka keranjang
                </Link>
              </p>
            )}
            <Button type="submit" variant="pay" className="mt-5 min-h-14! w-full text-lg">
              Buat pesanan
            </Button>
            <p className="mt-3 text-sm text-soft">Bisa dibatalkan selama paket belum dikirim.</p>
          </div>
        </section>
      </div>
    </form>
  )
}
