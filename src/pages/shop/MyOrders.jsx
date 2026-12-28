import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { CaretRightIcon } from '@phosphor-icons/react'
import clsx from 'clsx'
import ProductPhoto from '../../features/shop/ProductPhoto'
import { OrderTag } from '../../features/orders/OrderBits'
import { friendlyDate, rupiah } from '../../lib/format'
import { groupUnits, isDeferredPay, isPickup, itemsOf, quoteOrder } from '../../lib/orders'
import { useAccount } from '../../store/useAccount'
import { useShop } from '../../store/useShop'

const VIEWS = [
  { id: 'semua', label: 'Semua', test: () => true },
  { id: 'draf', label: 'Belum dipesan', test: (o) => o.status === 'draf' },
  { id: 'dikemas', label: 'Dikemas', test: (o) => o.status === 'baru' || o.status === 'dikemas' },
  { id: 'dikirim', label: 'Dikirim', test: (o) => o.status === 'dikirim' },
  { id: 'sampai', label: 'Sampai', test: (o) => o.status === 'diterima' },
  { id: 'batal', label: 'Dibatalkan', test: (o) => o.status === 'dibatalkan' },
]
const waitsForPay = (o) => o.status === 'baru' && !isDeferredPay(o.payment) && !o.claimed

/* What the buyer can do next with an order, as the last line of its card. */
function nextStep(o, reviews) {
  if (o.status === 'draf') return 'Lanjut pesan atau batalkan'
  if (waitsForPay(o)) return 'Selesaikan pembayaran'
  if (o.status === 'dikirim') return isPickup(o) ? 'Siap diambil di toko' : 'Konfirmasi kalau sudah sampai'
  if (o.status === 'diterima' && !reviews.some((r) => r.orderNo === o.no)) return 'Beri ulasan'
  return 'Lihat detail'
}

export default function MyOrders() {
  const account = useAccount()
  const allOrders = useShop((s) => s.orders)
  const products = useShop((s) => s.products)
  const vouchers = useShop((s) => s.vouchers)
  const reviews = useShop((s) => s.reviews)
  const settings = useShop((s) => s.settings)
  const cart = useShop((s) => s.cart)
  const held = useShop((s) => s.held)
  // A draft shows today's price, the same number its own page shows.
  const orders = useMemo(() => {
    const quoteState = { orders: allOrders, products, vouchers, settings, cart, held }
    return allOrders
      .filter((o) => o.accountId === account.id)
      .map((o) => (o.status === 'draf' ? { ...o, total: quoteOrder(quoteState, o).totals.total } : o))
  }, [allOrders, products, vouchers, settings, cart, held, account.id])
  const [view, setView] = useState('semua')
  const rows = useMemo(() => orders.filter(VIEWS.find((v) => v.id === view).test), [orders, view])

  useEffect(() => {
    document.title = 'Pesanan saya | Senar'
  }, [])

  return (
    <>
      <h1 className="wide mb-4 text-[clamp(2.2rem,1.6rem+2vw,3.4rem)]">Pesanan saya</h1>
      {orders.length > 0 && (
        <div role="group" aria-label="Saring pesanan" className="-mx-4 mb-6 flex gap-1 overflow-x-auto border-b border-line px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
          {VIEWS.map((v) => {
            const count = orders.filter(v.test).length
            const on = view === v.id
            return (
              <button key={v.id} type="button" aria-pressed={on} onClick={() => setView(v.id)} className={clsx('relative min-h-13 shrink-0 whitespace-nowrap px-3.5 text-[17px] transition-colors', on ? 'font-bold text-ink' : 'text-soft hover:text-ink')}>
                {v.label} <span className="slim text-sm">{count}</span>
                {on && <motion.span layoutId="garis-pesanan" aria-hidden="true" className="stripes absolute inset-x-3 bottom-0.5 h-1.5 rounded-full" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
              </button>
            )
          })}
        </div>
      )}
      {rows.length === 0 ? (
        <div className="rounded-panel bg-panel p-8 shadow-soft">
          <p className="wide text-2xl">{orders.length ? 'Tidak ada pesanan di saringan ini' : 'Belum ada pesanan'}</p>
          <p className="mt-1 text-soft">{orders.length ? 'Pilih Semua untuk melihat pesanan lainnya.' : 'Setelah checkout, status paketnya bisa diikuti dari sini.'}</p>
          {!orders.length && (
            <Link to="/toko" className="mt-5 inline-flex min-h-12 items-center rounded-full bg-pine px-6 font-semibold text-on-pine">
              Mulai belanja
            </Link>
          )}
        </div>
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {rows.map((o) => (
            <motion.li key={o.id} layout="position" transition={{ duration: 0.25 }}>
              <Link to={`/toko/pesanan/${o.no}`} className="group flex h-full flex-col rounded-panel bg-panel p-5 shadow-soft transition-transform duration-200 hover:-translate-y-1 sm:p-6">
                <span className="flex flex-wrap items-center justify-between gap-2">
                  <span className="slim text-soft">
                    {o.no}, {friendlyDate(o.at)}
                  </span>
                  <OrderTag buyer status={o.status} />
                </span>
                <span className="mt-4 flex items-center gap-4">
                  <span className="flex shrink-0 -space-x-10">
                    {groupUnits(o.lines)
                      .slice(0, 3)
                      .map((g) => (
                        <ProductPhoto key={g.id} product={g} bare className="size-20 rounded-ctl ring-4 ring-panel" sizes="80px" />
                      ))}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold leading-snug group-hover:underline">{itemsOf(o)}</span>
                    {o.lines[0]?.variantLabel && <span className="block text-sm text-soft">{o.lines[0].variantLabel}</span>}
                    <span className="wide mt-1 block text-xl">{rupiah(o.total)}</span>
                  </span>
                </span>
                <span className={clsx('mt-4 flex items-center justify-between gap-3 border-t border-line pt-3 font-semibold', (o.status === 'draf' || o.status === 'dikirim' || waitsForPay(o)) && 'text-alert')}>
                  {nextStep(o, reviews)}
                  <CaretRightIcon weight="bold" size={16} aria-hidden="true" className="transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            </motion.li>
          ))}
        </ul>
      )}
    </>
  )
}
