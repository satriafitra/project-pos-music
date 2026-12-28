import { motion } from 'motion/react'
import clsx from 'clsx'
import { isDeferredPay, isPickup, stageLabel, TRACK_STAGES } from '../../lib/orders'
import { friendlyDate } from '../../lib/format'

/* Progress on a guitar neck: each stage is a fret, and the played note is where the parcel is now. */
export default function OrderTrack({ order, className = 'rounded-ctl' }) {
  const pickup = isPickup(order)
  const waiting = order.status === 'baru'
  const at = waiting ? 0 : TRACK_STAGES.findIndex((s) => s.id === order.status)
  const placed = order.history.some((h) => h.status === 'baru')
  const when = (id) => order.history.find((h) => h.status === id)?.at
  if (at < 0) {
    return (
      <div className="rounded-ctl bg-sunken px-5 py-4">
        <p className="wide text-xl">Pesanan dibatalkan {order.cancel?.by === 'pembeli' ? 'pembeli' : 'toko'}</p>
        <p className="mt-1 text-soft">
          {order.cancel && `${friendlyDate(order.cancel.at)}. Alasan: ${order.cancel.reason}.`} {placed ? 'Stok barang sudah dikembalikan.' : 'Pesanan ini belum sempat dikirim ke toko.'}
        </p>
      </div>
    )
  }
  return (
    <div className={clsx('overflow-hidden bg-cocoa text-cream', className)}>
      <div className="relative h-20 border-l-[7px] border-cream">
        {[24, 50, 76].map((top, i) => (
          <span key={top} aria-hidden="true" className="absolute inset-x-0 bg-cream/35" style={{ top: `${top}%`, height: 1 + i }} />
        ))}
        <motion.span
          aria-hidden="true"
          className="absolute left-0 top-1/2 h-[5px] w-full origin-left -translate-y-1/2 bg-amber"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: (at + 0.5) / TRACK_STAGES.length }}
          transition={{ duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }}
        />
        <div aria-hidden="true" className="absolute inset-0 grid grid-cols-3">
          {TRACK_STAGES.map((s, i) => (
            <span key={s.id} className="relative grid place-items-center border-r-[3px] border-cream/45 last:border-r-0">
              <motion.span
                className={clsx('block rounded-full', i <= at ? 'bg-amber' : 'border-2 border-cream/60 bg-cocoa', i === at ? 'size-9 ring-[6px] ring-amber/30' : 'size-5')}
                initial={{ scale: 0.4 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 300, damping: 16, delay: 0.12 * Math.min(i, at) }}
              />
            </span>
          ))}
        </div>
      </div>
      <ol className="grid grid-cols-3 border-l-[7px] border-transparent py-3">
        {TRACK_STAGES.map((s, i) => (
          <li key={s.id} aria-current={i === at ? 'step' : undefined} className="px-1 text-center leading-tight">
            <span className={clsx('slim block text-[13px] sm:text-[15px]', i === at && 'font-bold')}>{stageLabel(s.id, pickup)}</span>
            <span className="slim block text-[12px] text-on-bar-soft sm:text-[13px]">{waiting && i === 0 ? (order.claimed || isDeferredPay(order.payment) ? 'Menunggu dicek kasir' : 'Menunggu pembayaran') : i <= at && when(s.id) ? friendlyDate(when(s.id)) : <span className="sr-only">belum</span>}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
