import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowSquareOutIcon, MapPinIcon } from '@phosphor-icons/react'
import clsx from 'clsx'
import { Button, Dialog, Empty, Field, PageHead } from '../components/ui'
import ProductPhoto from '../features/shop/ProductPhoto'
import { OrderTag } from '../features/orders/OrderBits'
import OrderSummary from '../features/orders/OrderSummary'
import OrderTrack from '../features/orders/OrderTrack'
import CancelDialog from '../features/orders/CancelDialog'
import { friendlyDate, number, rupiah } from '../lib/format'
import { formatCoords, hasCoords, mapsUrl } from '../lib/geo'
import { isDeferredPay, isPickup, itemsOf, ORDER_STATUSES, staffCanCancel } from '../lib/orders'
import { methodLabel } from '../lib/pricing'
import { useShop } from '../store/useShop'
import { useUi } from '../store/useUi'

const TILES = {
  baru: 'bg-amber text-coal',
  dikemas: 'bg-cocoa text-cream',
  dikirim: 'bg-rust text-white',
  diterima: 'bg-fern text-white',
  dibatalkan: 'bg-sienna text-cream',
}
const actionOf = (o) => {
  if (o.status === 'baru') return 'Cek dan siapkan'
  if (o.status === 'dikemas') return isPickup(o) ? 'Siap diambil' : 'Kirim paket'
  if (o.status === 'dikirim') return isPickup(o) ? 'Tandai sudah diambil' : 'Tandai sampai'
  return ''
}

const payNote = (o) => {
  if (o.payment === 'cod') return o.status === 'diterima' ? 'COD, sudah dibayar' : 'COD, belum dibayar'
  if (o.payment === 'toko') return o.status === 'diterima' ? 'Bayar di toko, lunas' : 'Bayar di toko saat ambil'
  if (o.status !== 'baru') return methodLabel(o.payment)
  return `${methodLabel(o.payment)}, ${o.claimed ? 'pembeli bilang sudah bayar' : 'belum dibayar'}`
}

function OrderPanel({ order, onClose }) {
  const advanceOrder = useShop((s) => s.advanceOrder)
  const { toast, ringAll } = useUi()
  const [paid, setPaid] = useState(false)
  const [resi, setResi] = useState('')
  const [error, setError] = useState('')
  const [cancelling, setCancelling] = useState(false)
  const pickup = isPickup(order)
  const prepaid = !isDeferredPay(order.payment)

  const move = (status, extra) => {
    if (!advanceOrder(order.id, status, extra)) return toast('Status pesanan sudah berubah di tempat lain.')
    setError('')
    ringAll()
    toast(
      status === 'dikemas'
        ? `${order.no} mulai disiapkan.`
        : status === 'dikirim'
          ? pickup
            ? `${order.no} siap diambil. Pembeli diberi tahu.`
            : `${order.no} dikirim. Pembeli diberi tahu.`
          : `${order.no} selesai.`,
    )
  }
  const run = () => {
    if (order.status === 'baru') {
      if (prepaid && !paid) return setError('Centang dulu setelah uangnya benar-benar masuk.')
      return move('dikemas')
    }
    if (order.status === 'dikemas') {
      if (!pickup && resi.trim().length < 4) return setError('Isi nomor resi, minimal 4 karakter.')
      return move('dikirim', { resi: pickup ? '' : resi.trim() })
    }
    move('diterima')
  }

  return (
    <Dialog
      side
      width={560}
      title={order.no}
      onClose={onClose}
      footer={
        staffCanCancel(order) && (
          <div className="flex flex-wrap gap-2">
            <Button variant="warn" onClick={() => setCancelling(true)}>
              Batalkan
            </Button>
            <Button variant="pay" className="min-h-13! flex-1 text-lg" onClick={run}>
              {actionOf(order)}
            </Button>
          </div>
        )
      }
    >
      <div className="space-y-6">
        <OrderTrack order={order} />
        {order.status === 'baru' && prepaid && (
          <div className="rounded-ctl bg-sunken px-4 py-3">
            <p>{order.claimed ? 'Pembeli bilang sudah membayar.' : 'Pembeli belum mengabarkan pembayaran.'} Cocokkan mutasi sebelum mengemas.</p>
            {order.paymentProof && (order.paymentProof.sender || order.paymentProof.ref) && (
              <p className="mt-2 rounded-ctl bg-panel px-3 py-2 text-sm">
                {order.paymentProof.sender && (
                  <span className="block">
                    Pengirim: <strong>{order.paymentProof.sender}</strong>
                  </span>
                )}
                {order.paymentProof.ref && (
                  <span className="block">
                    Referensi: <strong>{order.paymentProof.ref}</strong>
                  </span>
                )}
              </p>
            )}
            <label className="mt-1 flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
              <input
                type="checkbox"
                className="size-5 shrink-0 accent-pine"
                checked={paid}
                aria-describedby={error ? 'pesanan-salah' : undefined}
                onChange={(e) => {
                  setPaid(e.target.checked)
                  setError('')
                }}
              />
              Uang {rupiah(order.total)} sudah masuk
            </label>
            {error && (
              <p id="pesanan-salah" role="alert" className="text-alert">
                {error}
              </p>
            )}
          </div>
        )}
        {order.status === 'dikemas' && !pickup && (
          <Field label="Nomor resi" hint="Pembeli melihat nomor ini di halaman pesanannya" error={error}>
            {(p) => (
              <input
                {...p}
                className="field"
                autoComplete="off"
                maxLength={40}
                value={resi}
                onChange={(e) => {
                  setResi(e.target.value)
                  setError('')
                }}
              />
            )}
          </Field>
        )}
        {order.status === 'dikemas' && pickup && <p className="rounded-ctl bg-sunken px-4 py-3">Pesanan ambil di toko, tidak perlu nomor resi. Klik Siap diambil setelah barang siap di meja kasir.</p>}
        {order.status === 'dikirim' && !prepaid && (
          <p className="rounded-ctl bg-sunken px-4 py-3">
            {order.payment === 'toko'
              ? `Tandai sudah diambil setelah pembeli membayar ${rupiah(order.total)} di kasir.`
              : `Tandai sampai setelah kurir menerima ${rupiah(order.total)}. Uangnya dicatat sebagai COD, tidak masuk hitungan laci.`}
          </p>
        )}
        <section aria-labelledby="penerima">
          <h3 id="penerima" className="wide text-xl">
            Penerima
          </h3>
          <p className="mt-1 font-semibold">{order.address.name}</p>
          <p>{order.address.phone}</p>
          <p>{pickup ? 'Ambil langsung di toko' : `${order.address.street}, ${order.address.city}`}</p>
          {!pickup && hasCoords(order.address) && (
            <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <span className="slim inline-flex items-center gap-1 text-soft">
                <MapPinIcon weight="fill" size={15} aria-hidden="true" className="text-rust" />
                {formatCoords(order.address.lat, order.address.lng)}
              </span>
              <a href={mapsUrl(order.address.lat, order.address.lng)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold underline underline-offset-4">
                Buka titik di Maps
                <ArrowSquareOutIcon weight="bold" size={14} aria-hidden="true" />
              </a>
            </p>
          )}
          {order.note && <p className="mt-2 rounded-ctl bg-sunken px-4 py-2.5">Pesan pembeli: {order.note}</p>}
          {order.resi && <p className="mt-2">Resi {order.resi}</p>}
        </section>
        <section aria-labelledby="isi-paket">
          <h3 id="isi-paket" className="wide text-xl">
            Isi paket
          </h3>
          <OrderSummary order={order} showSerials />
          <p className="mt-2 text-soft">
            {payNote(order)}
            {order.saleNo && `. Tercatat di nota ${order.saleNo}`}
          </p>
        </section>
      </div>
      {cancelling && <CancelDialog order={order} by="toko" onClose={() => setCancelling(false)} />}
    </Dialog>
  )
}

export default function Orders() {
  const all = useShop((s) => s.orders)
  const orders = useMemo(() => all.filter((o) => o.status !== 'draf'), [all])
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const status = params.get('status') ?? ''
  const open = orders.find((o) => o.no === params.get('no'))
  const q = query.trim().toLowerCase()
  const rows = useMemo(
    () =>
      orders.filter(
        (o) => (!status || o.status === status) && (!q || `${o.no} ${o.address.name} ${o.resi} ${o.lines.map((l) => `${l.name} ${l.variantLabel ?? ''} ${l.serial ?? ''}`).join(' ')}`.toLowerCase().includes(q)),
      ),
    [orders, status, q],
  )
  const change = (patch) => setParams(Object.fromEntries(Object.entries({ status, ...patch }).filter(([, v]) => v)))
  const waiting = useMemo(() => orders.filter((o) => o.status === 'baru').length, [orders])

  return (
    <div className="mx-auto max-w-[1300px] px-4 py-6 sm:py-8 xl:px-6">
      <PageHead title="Pesanan online" note={waiting ? `${waiting} pesanan menunggu dicek` : 'Tidak ada pesanan yang menunggu dicek'} />

      <div role="group" aria-label="Saring status" className="-mx-4 mb-5 flex gap-3 overflow-x-auto px-4 py-1 [scrollbar-width:none] lg:mx-0 lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-0">
        {ORDER_STATUSES.map((s) => {
          const on = status === s.id
          return (
            <button
              key={s.id}
              type="button"
              aria-pressed={on}
              onClick={() => change({ status: on ? '' : s.id })}
              className={clsx('relative min-w-36 shrink-0 rounded-[22px] px-4 py-3 text-left transition-transform duration-200 hover:-translate-y-1 active:scale-[0.97]', TILES[s.id])}
            >
              <span className="wide block text-3xl">{orders.filter((o) => o.status === s.id).length}</span>
              <span className="font-semibold">{s.short}</span>
              {on && <motion.span layoutId="status-pesanan" className="absolute inset-0 rounded-[22px] border-[3px] border-ink ring-3 ring-inset ring-paper" transition={{ type: 'spring', stiffness: 420, damping: 32 }} />}
            </button>
          )
        })}
      </div>
      <div className="mb-5">
        <label htmlFor="cari-pesanan" className="mb-1.5 block text-sm font-semibold">
          Cari nomor pesanan, pembeli, barang, atau resi
        </label>
        <input id="cari-pesanan" className="field" autoComplete="off" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      {rows.length === 0 ? (
        <Empty title={orders.length ? 'Tidak ada pesanan di saringan ini' : 'Belum ada pesanan online'} body={orders.length ? 'Pilih status lain atau kosongkan pencarian.' : 'Pesanan pembeli muncul di sini begitu mereka menekan Pesan sekarang.'}>
          {orders.length > 0 && (
            <Button
              onClick={() => {
                setQuery('')
                setParams({})
              }}
            >
              Tampilkan semua pesanan
            </Button>
          )}
        </Empty>
      ) : (
        <>
          <p className="mb-2 text-soft">{number(rows.length)} pesanan</p>
          <ul className="grid gap-4 xl:grid-cols-2">
            {rows.map((o) => (
              <motion.li key={o.id} layout="position" transition={{ duration: 0.25 }}>
                <button
                  type="button"
                  onClick={() => change({ no: o.no })}
                  className="group flex size-full items-center gap-4 rounded-panel bg-panel p-4 text-left shadow-soft transition-transform duration-200 hover:-translate-y-1 sm:p-5"
                >
                  <ProductPhoto product={o.lines[0]} bare className="h-24 w-20 shrink-0 rounded-b-[12px] rounded-t-[999px]" sizes="80px" />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                      <span className="slim text-sm text-soft">
                        {o.no}, {friendlyDate(o.at)}
                      </span>
                      <OrderTag status={o.status} />
                    </span>
                    <span className="mt-1 block font-semibold leading-snug">{itemsOf(o)}</span>
                    <span className="block">
                      {o.address.name}, <span className="text-soft">{payNote(o)}</span>
                    </span>
                    <span className="mt-1.5 flex flex-wrap items-baseline justify-between gap-2">
                      <span className="wide text-xl">{rupiah(o.total)}</span>
                      {actionOf(o) && <span className="font-semibold underline underline-offset-4 group-hover:text-alert">{actionOf(o)}</span>}
                    </span>
                  </span>
                </button>
              </motion.li>
            ))}
          </ul>
        </>
      )}
      {open && <OrderPanel key={`${open.id}-${open.status}`} order={open} onClose={() => change({ no: '' })} />}
    </div>
  )
}
