import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { Segmented } from '../../components/ui'
import ProductPhoto from '../../features/shop/ProductPhoto'
import { OrderTag } from '../../features/orders/OrderBits'
import { friendlyDate, rupiah } from '../../lib/format'
import { groupUnits, isOpenOrder, itemsOf } from '../../lib/orders'
import { useAccount } from '../../store/useAccount'
import { useShop } from '../../store/useShop'

const VIEWS = [
  { id: 'semua', label: 'Semua', test: () => true },
  { id: 'jalan', label: 'Berjalan', test: isOpenOrder },
  { id: 'selesai', label: 'Diterima', test: (o) => o.status === 'diterima' },
  { id: 'batal', label: 'Dibatalkan', test: (o) => o.status === 'dibatalkan' },
]

export default function MyOrders() {
  const account = useAccount()
  const orders = useShop((s) => s.orders).filter((o) => o.accountId === account.id)
  const [view, setView] = useState('semua')
  const rows = orders.filter(VIEWS.find((v) => v.id === view).test)

  useEffect(() => {
    document.title = 'Pesanan saya | Senar'
  }, [])

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <h1 className="wide text-[clamp(2.2rem,1.6rem+2vw,3.4rem)]">Pesanan saya</h1>
        {orders.length > 0 && <Segmented label="Saring pesanan" options={VIEWS} value={view} onChange={setView} className="max-sm:w-full [&>button]:max-sm:px-1.5!" />}
      </div>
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
                  <OrderTag status={o.status} />
                </span>
                <span className="mt-4 flex items-center gap-4">
                  <span className="flex shrink-0 -space-x-7">
                    {groupUnits(o.lines)
                      .slice(0, 3)
                      .map((g) => (
                        <ProductPhoto key={g.productId} product={g} bare className="size-18 rounded-full ring-4 ring-panel" sizes="72px" />
                      ))}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold leading-snug group-hover:underline">{itemsOf(o)}</span>
                    <span className="wide mt-1 block text-xl">{rupiah(o.total)}</span>
                  </span>
                </span>
              </Link>
            </motion.li>
          ))}
        </ul>
      )}
    </>
  )
}
