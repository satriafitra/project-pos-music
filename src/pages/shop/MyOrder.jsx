import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { addHours } from 'date-fns'
import { QRCodeSVG } from 'qrcode.react'
import { motion } from 'motion/react'
import { ArrowLeftIcon, ArrowSquareOutIcon, CopyIcon, MapPinIcon } from '@phosphor-icons/react'
import { Button, Confirm, Empty, Field } from '../../components/ui'
import Strings from '../../components/Strings'
import { OrderTag } from '../../features/orders/OrderBits'
import OrderSummary from '../../features/orders/OrderSummary'
import OrderTrack from '../../features/orders/OrderTrack'
import CancelDialog from '../../features/orders/CancelDialog'
import RateItems from '../../features/orders/RateItems'
import DraftOrder from '../../features/shop/DraftOrder'
import { formatDate, friendlyDate, rupiah } from '../../lib/format'
import { formatCoords, hasCoords, mapsUrl } from '../../lib/geo'
import { buyerCanCancel, freeStock, groupUnits, isDeferredPay, isPickup, statusLabel } from '../../lib/orders'
import { methodLabel } from '../../lib/pricing'
import { variantOf } from '../../lib/variants'
import { useAccount } from '../../store/useAccount'
import { useShop } from '../../store/useShop'
import { useUi } from '../../store/useUi'

const NEXT = {
  baru: {
    cod: 'Kasir memeriksa pesanan ini, lalu mengemasnya.',
    toko: 'Kasir memeriksa pesanan ini, lalu menyiapkannya agar bisa diambil di toko.',
    paid: 'Selesaikan pembayaran di bawah supaya kasir mulai mengemas.',
    claimed: 'Kasir sedang mencocokkan pembayaran Anda, lalu mengemasnya.',
  },
  dikemas: 'Barang sedang disiapkan. Pesanan masih bisa dibatalkan sampai paket diserahkan ke kurir.',
  dikemasPickup: 'Barang sedang disiapkan di toko. Pesanan masih bisa dibatalkan sebelum berstatus siap diambil.',
  dikirim: 'Paket dalam perjalanan. Cek isinya dulu sebelum menekan Barang sudah sampai.',
  dikirimPickup: 'Barang sudah siap diambil di toko. Cek kondisinya dulu sebelum menyelesaikan pesanan.',
  diterima: 'Pesanan selesai. Simpan nomor serinya untuk servis atau garansi toko.',
}

function PayBox({ order }) {
  const settings = useShop((s) => s.settings)
  const claimPaid = useShop((s) => s.claimPaid)
  const toast = useUi((s) => s.toast)
  const [sender, setSender] = useState(order.paymentProof?.sender ?? '')
  const [ref, setRef] = useState(order.paymentProof?.ref ?? '')
  const bank = settings.bank ?? {}
  const hasBank = Boolean(bank.name || bank.number || bank.holder)
  const deadline = addHours(new Date(order.at), order.payHours ?? settings.payHours ?? 24)
  const overdue = !order.claimed && Date.now() > deadline.getTime()

  const copy = async (text, label) => {
    try {
      await navigator.clipboard.writeText(String(text))
      toast(`${label} disalin.`)
    } catch {
      toast(`${label}: ${text}`)
    }
  }

  return (
    <section aria-labelledby="bayar" className="rounded-panel bg-amber p-5 text-coal shadow-soft sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="bayar" className="wide text-2xl">
          Bayar {rupiah(order.total)}
        </h2>
        <button
          type="button"
          onClick={() => copy(order.total, 'Nominal pembayaran')}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-coal/10 px-3.5 text-sm font-semibold text-coal transition-colors hover:bg-coal/20"
        >
          <CopyIcon weight="bold" size={16} aria-hidden="true" />
          Salin nominal
        </button>
      </div>
      <p className="mt-1 text-sm font-semibold">
        {overdue
          ? `Batas waktu lewat (${formatDate(deadline, 'd MMM yyyy, HH.mm')}). Hubungi toko sebelum membayar.`
          : `Batas pembayaran sampai ${formatDate(deadline, 'd MMM yyyy, HH.mm')}.`}
      </p>
      {order.payment === 'qris' ? (
        <div className="mt-4 flex flex-wrap items-center gap-5">
          <div className="rounded-ctl bg-white p-3">
            <QRCodeSVG value={`CONTOH-BUKAN-QRIS|${order.no}|${order.total}`} size={148} fgColor="#2a1a11" title="Kode QR contoh" />
          </div>
          <p className="min-w-44 flex-1">Kode QR contoh, tidak bisa dibayar. Penjual perlu menyambungkan penyedia QRIS untuk memakai kode asli.</p>
        </div>
      ) : hasBank ? (
        <div className="mt-4 rounded-ctl bg-cream/90 px-4 py-3.5 text-coal">
          {bank.name && <p className="text-sm font-semibold">{bank.name}</p>}
          {bank.number && (
            <div className="mt-0.5 flex flex-wrap items-center justify-between gap-2">
              <p className="wide text-xl tracking-wide">{bank.number}</p>
              <button
                type="button"
                onClick={() => copy(bank.number, 'Nomor rekening')}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-coal/10 px-3 text-sm font-semibold text-coal transition-colors hover:bg-coal/20"
              >
                <CopyIcon weight="bold" size={15} aria-hidden="true" />
                Salin rekening
              </button>
            </div>
          )}
          {bank.holder && <p className="mt-0.5 text-sm">a.n. {bank.holder}</p>}
          {settings.bankInfo && <p className="mt-2 whitespace-pre-line border-t border-coal/15 pt-2 text-sm">{settings.bankInfo}</p>}
        </div>
      ) : (
        <p className="mt-2 whitespace-pre-line">{settings.bankInfo || 'Penjual belum mengisi rekening di Pengaturan. Di toko contoh ini tidak ada uang yang perlu ditransfer.'}</p>
      )}
      {!order.claimed ? (
        <form
          className="mt-4 space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            claimPaid(order.id, { sender, ref })
            toast('Konfirmasi pembayaran dikirim ke kasir.')
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Pengirim / bank asal (opsional)">
              {(p) => <input {...p} className="field bg-cream! text-coal! placeholder:text-coal/60!" maxLength={60} placeholder="Mis. BCA a.n. Budi" value={sender} onChange={(e) => setSender(e.target.value)} />}
            </Field>
            <Field label="Referensi / catatan (opsional)">
              {(p) => <input {...p} className="field bg-cream! text-coal! placeholder:text-coal/60!" maxLength={60} placeholder="Mis. ref 8291 atau jam transfer" value={ref} onChange={(e) => setRef(e.target.value)} />}
            </Field>
          </div>
          <button
            type="submit"
            className="min-h-12 rounded-full bg-green px-6 font-semibold text-cream transition-colors hover:bg-fern"
          >
            Saya sudah bayar
          </button>
        </form>
      ) : (
        <div className="mt-4 space-y-2">
          {order.paymentProof && (order.paymentProof.sender || order.paymentProof.ref) && (
            <p className="rounded-ctl bg-coal/10 px-3.5 py-2 text-sm">
              {[order.paymentProof.sender && `Pengirim: ${order.paymentProof.sender}`, order.paymentProof.ref && `Ref: ${order.paymentProof.ref}`].filter(Boolean).join(' • ')}
            </p>
          )}
          <button
            type="button"
            disabled
            className="min-h-12 rounded-full bg-coal/15 px-6 font-semibold text-coal"
          >
            Menunggu dicek kasir
          </button>
        </div>
      )}
    </section>
  )
}

export default function MyOrder() {
  const { no } = useParams()
  const { state } = useLocation()
  const navigate = useNavigate()
  const account = useAccount()
  const order = useShop((s) => s.orders.find((o) => o.no === no && o.accountId === account.id))
  const settings = useShop((s) => s.settings)
  const advanceOrder = useShop((s) => s.advanceOrder)
  const setBasket = useShop((s) => s.setBasket)
  const { toast, ring, ringAll } = useUi()
  const [dialog, setDialog] = useState(null)

  useEffect(() => {
    document.title = `${no} | Senar`
  }, [no])

  if (!order)
    return (
      <Empty title="Pesanan tidak ditemukan" body="Nomor ini tidak ada di akun Anda.">
        <Link to="/toko/pesanan" className="inline-flex min-h-11 items-center rounded-full bg-pine px-5 font-semibold text-on-pine">
          Lihat pesanan saya
        </Link>
      </Empty>
    )

  const back = (
    <Link to="/toko/pesanan" className="mb-3 inline-flex min-h-11 items-center gap-2 font-semibold underline underline-offset-4">
      <ArrowLeftIcon weight="bold" size={18} aria-hidden="true" />
      Pesanan saya
    </Link>
  )
  if (order.status === 'draf')
    return (
      <>
        {back}
        <DraftOrder
          key={order.id}
          order={order}
          onPlaced={() => {
            navigate(`/toko/pesanan/${order.no}`, { replace: true, state: { fresh: true } })
            window.scrollTo(0, 0)
          }}
        />
      </>
    )

  const pickup = isPickup(order)
  const deferred = isDeferredPay(order.payment)
  const next =
    order.status === 'baru'
      ? NEXT.baru[order.payment === 'toko' ? 'toko' : order.payment === 'cod' ? 'cod' : order.claimed ? 'claimed' : 'paid']
      : order.status === 'dikemas' && pickup
        ? NEXT.dikemasPickup
        : order.status === 'dikirim' && pickup
          ? NEXT.dikirimPickup
          : NEXT[order.status]

  const buyAgain = () => {
    const s = useShop.getState()
    const missing = []
    for (const g of groupUnits(order.lines)) {
      const p = s.products.find((x) => x.id === g.productId)
      const variant = variantOf(p, g.variantId)
      const qty = Math.min(g.qty, p?.price ? freeStock(s, p, variant) : 0)
      if (qty) setBasket(g.productId, variant?.id ?? null, qty)
      else missing.push(g.name)
    }
    if (missing.length) toast(`${missing.join(', ')} sedang habis.`)
    navigate('/toko/keranjang')
  }

  return (
    <>
      {back}
      {state?.fresh && (
        <motion.div initial={{ y: -14 }} animate={{ y: 0 }} className="mb-6 overflow-hidden rounded-panel bg-green text-cream">
          <p className="wide px-6 pt-6 text-3xl sm:px-8">Pesanan masuk ke toko</p>
          <p className="px-6 pb-2 pt-1 sm:px-8">Kasir sudah melihatnya di daftar pesanan online.</p>
          <Strings trigger={ring.n} strum className="w-full" />
        </motion.div>
      )}
      <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="wide text-[clamp(1.9rem,1.4rem+2vw,3.2rem)]">{order.no}</h1>
        <OrderTag buyer status={order.status} />
      </div>
      <OrderTrack order={order} />
      {next && <p className="mt-4 max-w-[65ch] text-lg">{next}</p>}
      <div className="mt-4 flex flex-wrap gap-3">
        {order.status === 'dikirim' && (
          <Button variant="pay" className="min-h-13! px-7!" onClick={() => setDialog('receive')}>
            {pickup ? 'Barang sudah diambil' : 'Barang sudah sampai'}
          </Button>
        )}
        {!['baru', 'dikemas', 'dikirim'].includes(order.status) && (
          <Button variant="main" className="min-h-13! px-7!" onClick={buyAgain}>
            {order.status === 'dibatalkan' ? 'Masukkan lagi ke keranjang' : 'Beli lagi'}
          </Button>
        )}
        {buyerCanCancel(order) && (
          <Button variant="warn" className="min-h-13! px-7!" onClick={() => setDialog('cancel')}>
            Batalkan pesanan
          </Button>
        )}
      </div>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <section aria-label="Barang dipesan" className="rounded-panel bg-panel p-5 shadow-soft sm:p-7">
          <OrderSummary order={order} showSerials />
          <p className="mt-4 rounded-ctl bg-sunken px-4 py-2.5">
            Metode pembayaran <strong>{methodLabel(order.payment)}</strong>
          </p>
        </section>
        <div className="space-y-6">
          {order.status === 'diterima' && <RateItems order={order} />}
          {order.status === 'baru' && !deferred && <PayBox order={order} />}
          <section aria-labelledby="alamat" className="rounded-panel bg-panel p-5 shadow-soft sm:p-7">
            <h2 id="alamat" className="wide text-2xl">
              {pickup ? 'Ambil di toko' : 'Dikirim ke'}
            </h2>
            <p className="mt-2 font-semibold">{order.address.name}</p>
            <p>{order.address.phone}</p>
            <p>
              {pickup
                ? `${settings.storeName}${settings.address ? `, ${settings.address}` : ''}`
                : `${order.address.street}, ${order.address.city}`}
            </p>
            {!pickup && hasCoords(order.address) && (
              <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <span className="slim inline-flex items-center gap-1 text-soft">
                  <MapPinIcon weight="fill" size={15} aria-hidden="true" className="text-rust" />
                  {formatCoords(order.address.lat, order.address.lng)}
                </span>
                <a href={mapsUrl(order.address.lat, order.address.lng)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold underline underline-offset-4">
                  Buka di Maps
                  <ArrowSquareOutIcon weight="bold" size={14} aria-hidden="true" />
                </a>
              </p>
            )}
            {order.note && <p className="mt-2 text-soft">Pesan: {order.note}</p>}
            {order.resi && (
              <p className="mt-3 rounded-ctl bg-sunken px-4 py-2.5">
                Nomor resi <strong>{order.resi}</strong>
              </p>
            )}
          </section>
          <section aria-labelledby="riwayat" className="rounded-panel bg-panel p-5 shadow-soft sm:p-7">
            <h2 id="riwayat" className="wide text-2xl">
              Riwayat
            </h2>
            <ol className="mt-2">
              {order.history
                .filter((h) => h.status !== 'draf')
                .reverse()
                .map((h) => (
                <li key={h.status} className="flex justify-between gap-4 border-b border-line py-2.5 last:border-b-0">
                  <span className="font-semibold">{h.status === 'baru' ? 'Pesanan dibuat' : statusLabel(h.status)}</span>
                  <span className="text-right text-soft">{friendlyDate(h.at)}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
      {dialog === 'cancel' && <CancelDialog order={order} by="pembeli" onClose={() => setDialog(null)} />}
      {dialog === 'receive' && (
        <Confirm
          title={pickup ? 'Barang sudah diambil di toko?' : 'Paket sudah di tangan Anda?'}
          body={`${order.payment === 'cod' ? `Pastikan ${rupiah(order.total)} sudah dibayar ke kurir. ` : order.payment === 'toko' ? `Pastikan ${rupiah(order.total)} sudah dibayar di kasir. ` : ''}Setelah ini pesanan selesai dan tidak bisa dibatalkan.`}
          action={pickup ? 'Ya, sudah diambil' : 'Ya, sudah sampai'}
          onConfirm={() => {
            if (!advanceOrder(order.id, 'diterima')) return toast('Status pesanan sudah berubah.')
            ringAll()
            toast('Selamat bermain. Pesanan selesai.')
          }}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  )
}
