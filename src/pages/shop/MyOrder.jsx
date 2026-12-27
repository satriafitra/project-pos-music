import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { motion } from 'motion/react'
import { ArrowLeftIcon } from '@phosphor-icons/react'
import { Button, Confirm, Empty } from '../../components/ui'
import Strings from '../../components/Strings'
import { OrderTag } from '../../features/orders/OrderBits'
import OrderSummary from '../../features/orders/OrderSummary'
import OrderTrack from '../../features/orders/OrderTrack'
import CancelDialog from '../../features/orders/CancelDialog'
import { friendlyDate, rupiah } from '../../lib/format'
import { buyerCanCancel, freeStock, groupUnits, statusLabel } from '../../lib/orders'
import { methodLabel } from '../../lib/pricing'
import { useAccount } from '../../store/useAccount'
import { useShop } from '../../store/useShop'
import { useUi } from '../../store/useUi'

const NEXT = {
  baru: { cod: 'Kasir akan memeriksa pesanan ini, lalu mengemasnya.', paid: 'Selesaikan pembayaran di bawah supaya kasir bisa mengemasnya.', claimed: 'Kasir sedang mencocokkan pembayaran Anda.' },
  dikemas: 'Barang sedang disiapkan. Pesanan masih bisa dibatalkan sampai paket diserahkan ke kurir.',
  dikirim: 'Paket dalam perjalanan. Cek isinya dulu sebelum menekan Pesanan diterima.',
  diterima: 'Pesanan selesai. Simpan nomor serinya untuk servis atau garansi toko.',
}

function PayBox({ order }) {
  const bankInfo = useShop((s) => s.settings.bankInfo)
  const claimPaid = useShop((s) => s.claimPaid)
  const toast = useUi((s) => s.toast)
  return (
    <section aria-labelledby="bayar" className="rounded-panel bg-amber p-5 text-coal shadow-soft sm:p-7">
      <h2 id="bayar" className="wide text-2xl">
        Bayar {rupiah(order.total)}
      </h2>
      {order.payment === 'qris' ? (
        <div className="mt-4 flex flex-wrap items-center gap-5">
          <div className="rounded-ctl bg-white p-3">
            <QRCodeSVG value={`CONTOH-BUKAN-QRIS|${order.no}|${order.total}`} size={148} fgColor="#2a1a11" title="Kode QR contoh" />
          </div>
          <p className="min-w-44 flex-1">Kode QR contoh, tidak bisa dibayar. Penjual perlu menyambungkan penyedia QRIS untuk memakai kode asli.</p>
        </div>
      ) : (
        <p className="mt-2 whitespace-pre-line">{bankInfo || 'Penjual belum mengisi rekening di Pengaturan. Di toko contoh ini tidak ada uang yang perlu ditransfer.'}</p>
      )}
      <button
        type="button"
        disabled={order.claimed}
        onClick={() => {
          claimPaid(order.id)
          toast('Kasir sudah diberi tahu.')
        }}
        className="mt-5 min-h-12 rounded-full bg-green px-6 font-semibold text-cream transition-colors enabled:hover:bg-fern disabled:bg-coal/15 disabled:text-coal"
      >
        {order.claimed ? 'Menunggu dicek kasir' : 'Saya sudah bayar'}
      </button>
    </section>
  )
}

export default function MyOrder() {
  const { no } = useParams()
  const { state } = useLocation()
  const navigate = useNavigate()
  const account = useAccount()
  const order = useShop((s) => s.orders.find((o) => o.no === no && o.accountId === account.id))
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

  const next = order.status === 'baru' ? NEXT.baru[order.payment === 'cod' ? 'cod' : order.claimed ? 'claimed' : 'paid'] : NEXT[order.status]

  const buyAgain = () => {
    const s = useShop.getState()
    const missing = []
    for (const g of groupUnits(order.lines)) {
      const p = s.products.find((x) => x.id === g.productId)
      const qty = Math.min(g.qty, p?.price ? freeStock(s, p) : 0)
      if (qty) setBasket(g.productId, qty)
      else missing.push(g.name)
    }
    if (missing.length) toast(`${missing.join(', ')} sedang habis.`)
    navigate('/toko/keranjang')
  }

  return (
    <>
      <Link to="/toko/pesanan" className="mb-3 inline-flex min-h-11 items-center gap-2 font-semibold underline underline-offset-4">
        <ArrowLeftIcon weight="bold" size={18} aria-hidden="true" />
        Pesanan saya
      </Link>
      {state?.fresh && (
        <motion.div initial={{ y: -14 }} animate={{ y: 0 }} className="mb-6 overflow-hidden rounded-panel bg-green text-cream">
          <p className="wide px-6 pt-6 text-3xl sm:px-8">Pesanan masuk ke toko</p>
          <p className="px-6 pb-2 pt-1 sm:px-8">Kasir sudah melihatnya di daftar pesanan online.</p>
          <Strings trigger={ring.n} strum className="w-full" />
        </motion.div>
      )}
      <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="wide text-[clamp(1.9rem,1.4rem+2vw,3.2rem)]">{order.no}</h1>
        <OrderTag status={order.status} />
      </div>
      <OrderTrack order={order} />
      {next && <p className="mt-4 max-w-[65ch] text-lg">{next}</p>}
      <div className="mt-4 flex flex-wrap gap-3">
        {order.status === 'dikirim' && (
          <Button variant="pay" className="min-h-13! px-7!" onClick={() => setDialog('receive')}>
            Pesanan diterima
          </Button>
        )}
        {!['baru', 'dikemas', 'dikirim'].includes(order.status) && (
          <Button variant="main" className="min-h-13! px-7!" onClick={buyAgain}>
            Beli lagi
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
          <p className="mt-3 text-soft">Dibayar dengan {methodLabel(order.payment)}</p>
        </section>
        <div className="space-y-6">
          {order.status === 'baru' && order.payment !== 'cod' && <PayBox order={order} />}
          <section aria-labelledby="alamat" className="rounded-panel bg-panel p-5 shadow-soft sm:p-7">
            <h2 id="alamat" className="wide text-2xl">
              Dikirim ke
            </h2>
            <p className="mt-2 font-semibold">{order.address.name}</p>
            <p>{order.address.phone}</p>
            <p>
              {order.address.street}, {order.address.city}
            </p>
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
              {[...order.history].reverse().map((h) => (
                <li key={h.status} className="flex justify-between gap-4 border-b border-line py-2.5 last:border-b-0">
                  <span className="font-semibold">{statusLabel(h.status)}</span>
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
          title="Paket sudah di tangan Anda?"
          body={`${order.payment === 'cod' ? `Pastikan ${rupiah(order.total)} sudah dibayar ke kurir. ` : ''}Setelah ini pesanan selesai dan tidak bisa dibatalkan.`}
          action="Ya, sudah diterima"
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
