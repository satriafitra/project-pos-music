import Strings from '../../components/Strings'
import { friendlyDate } from '../../lib/format'
import { isDeferredPay, isPickup } from '../../lib/orders'
import { useUi } from '../../store/useUi'
import OrderTrack from './OrderTrack'

/* The state of an order in the buyer's words: what is happening, and what happens next. */
function describe(order) {
  const pickup = isPickup(order)
  switch (order.status) {
    case 'baru':
      if (order.payment === 'toko') return ['Menunggu dicek kasir', 'Kasir memeriksa pesanan ini, lalu menyiapkannya agar bisa diambil di toko.']
      if (isDeferredPay(order.payment)) return ['Menunggu dicek kasir', 'Kasir memeriksa pesanan ini, lalu mengemasnya.']
      if (order.claimed) return ['Pembayaran sedang dicek', 'Kasir mencocokkan pembayaran Anda, lalu mengemas barangnya.']
      return ['Tinggal dibayar', 'Kasir mulai mengemas setelah pembayaran Anda cocok.']
    case 'dikemas':
      return pickup
        ? ['Sedang disiapkan', 'Pesanan masih bisa dibatalkan sebelum berstatus siap diambil.']
        : ['Sedang dikemas', 'Pesanan masih bisa dibatalkan sampai paket diserahkan ke kurir.']
    case 'dikirim':
      return pickup
        ? ['Siap diambil di toko', 'Cek kondisi barangnya dulu sebelum menyelesaikan pesanan.']
        : ['Dalam perjalanan', 'Cek isi paketnya dulu sebelum menekan Barang sudah sampai.']
    case 'diterima':
      return [pickup ? 'Sudah diambil' : 'Sudah sampai', 'Simpan nomor serinya untuk servis atau garansi toko.']
    default: {
      const { by, reason, at } = order.cancel ?? {}
      const placed = order.history.some((h) => h.status === 'baru')
      return ['Pesanan dibatalkan', `${by === 'pembeli' ? 'Anda' : 'Toko'} membatalkannya${at ? ` ${friendlyDate(at).toLowerCase()}` : ''}${reason ? `, alasannya: ${reason}` : ''}. ${placed ? 'Stok barang sudah dikembalikan.' : 'Pesanan ini belum sempat dikirim ke toko.'}`]
    }
  }
}

/* The guitar neck carries the whole status: the words on top, the frets below, and the one action that fits this stage. */
export default function OrderStatus({ order, fresh, children }) {
  const ring = useUi((s) => s.ring)
  const [title, note] = describe(order)
  const cancelled = order.status === 'dibatalkan'
  const placedAt = order.history.find((h) => h.status === 'baru')?.at ?? order.at
  return (
    <section aria-labelledby="status" className={cancelled ? 'rounded-panel bg-sunken' : 'on-bar overflow-hidden rounded-panel bg-cocoa text-cream'}>
      {fresh && (
        <div className="bg-green">
          <p role="status" className="px-5 pt-4 font-semibold sm:px-8">
            Pesanan masuk ke toko. Kasir sudah melihatnya.
          </p>
          <Strings trigger={ring.n} strum gap={5} className="w-full" />
        </div>
      )}
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5 px-5 py-6 sm:px-8 sm:py-8">
        <div className="min-w-0">
          <p className={cancelled ? 'text-soft' : 'text-on-bar-soft'}>
            {order.no}, {friendlyDate(placedAt).toLowerCase()}
          </p>
          <h1 id="status" className="wide mt-1 text-[clamp(2rem,1.3rem+2.8vw,3.6rem)]">
            {title}
          </h1>
          <p className="mt-2 max-w-[56ch] text-lg">{note}</p>
        </div>
        {children}
      </div>
      {!cancelled && <OrderTrack order={order} className="border-t border-cream/25" />}
    </section>
  )
}
