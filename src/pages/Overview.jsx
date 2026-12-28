import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { endOfDay, startOfDay, subDays } from 'date-fns'
import { Button, Empty, PageHead, Segmented, Tag } from '../components/ui'
import Money from '../components/Money'
import Photo from '../components/Photo'
import DayBars from '../features/charts/DayBars'
import Monitor from '../features/monitor/Monitor'
import Fretboard, { FretboardTable } from '../features/charts/Fretboard'
import { categoryLabel } from '../data/categories'
import { formatDate, number, rupiah } from '../lib/format'
import { outstandingOf } from '../lib/pricing'
import { daily, fretboard, groupLines, revenueOf, salesBetween } from '../lib/reports'
import { useShop } from '../store/useShop'

const RANGES = [
  { id: 7, label: '7 hari' },
  { id: 30, label: '30 hari' },
]

function useTodo() {
  const products = useShop((s) => s.products)
  const jobs = useShop((s) => s.jobs)
  const sales = useShop((s) => s.sales)
  const orders = useShop((s) => s.orders)
  return useMemo(() => {
    const today = startOfDay(new Date())
    return [
      ...orders
        .filter((o) => o.status === 'baru')
        .map((o) => ({ id: o.id, to: `/pesanan?no=${o.no}`, what: o.no, why: `Pesanan ${o.address.name} belum dicek` })),
      ...jobs
        .filter((j) => !['siap', 'selesai'].includes(j.stage) && new Date(j.due) < today)
        .map((j) => ({ id: j.id, to: '/servis', what: j.instrument, why: `Servis lewat janji ${formatDate(j.due, 'd MMM')}` })),
      ...jobs.filter((j) => j.stage === 'siap').map((j) => ({ id: j.id, to: '/servis', what: j.instrument, why: 'Servis selesai, kabari pemiliknya' })),
      ...products
        .filter((p) => p.price > 0 && p.stock <= p.minStock)
        .map((p) => ({ id: p.id, to: `/produk?cari=${encodeURIComponent(p.sku)}`, what: p.name, why: p.stock ? `Tinggal ${p.stock}, batas ${p.minStock}` : 'Stok habis' })),
      ...products.filter((p) => !p.price).map((p) => ({ id: p.id, to: `/produk?cari=${encodeURIComponent(p.sku)}`, what: p.name, why: 'Belum diberi harga jual' })),
      ...sales
        .filter((s) => s.status === 'dp')
        .map((s) => ({ id: s.id, to: `/transaksi?nota=${s.no}`, what: s.customerName, why: `Sisa DP ${rupiah(outstandingOf(s))}` })),
    ]
  }, [products, jobs, sales, orders])
}

export default function Overview() {
  const sales = useShop((s) => s.sales)
  const isSample = useShop((s) => s.isSample)
  const [range, setRange] = useState(30)
  const [table, setTable] = useState(false)
  const [all, setAll] = useState(false)
  const todo = useTodo()

  const { today, lastWeek, count } = useMemo(() => {
    const now = new Date()
    const t = salesBetween(sales, startOfDay(now), endOfDay(now))
    const w = subDays(now, 7)
    return { today: revenueOf(t), count: t.length, lastWeek: revenueOf(salesBetween(sales, startOfDay(w), w)) }
  }, [sales])

  const scoped = useMemo(() => salesBetween(sales, startOfDay(subDays(new Date(), range - 1)), new Date()), [sales, range])
  const cells = useMemo(() => fretboard(scoped), [scoped])
  const best = useMemo(() => groupLines(scoped, (l) => l.productId ?? 'servis').filter((g) => g.key !== 'servis').slice(0, 5), [scoped])
  const twoWeeks = useMemo(() => daily(sales, 14), [sales])
  const diff = today - lastWeek
  const visible = all ? todo : todo.slice(0, 6)

  return (
    <div className="mx-auto max-w-[1500px] px-4 py-6 sm:py-8 xl:px-6">
      <PageHead title="Dashboard" note={formatDate(new Date(), 'EEEE, d MMMM yyyy')}>
        {isSample && <Tag>Memakai data contoh</Tag>}
      </PageHead>

      <Monitor />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <section aria-labelledby="omzet" className="rounded-panel bg-panel p-5 shadow-soft sm:p-7">
          <h2 id="omzet" className="text-lg font-semibold">
            Omzet hari ini
          </h2>
          <Money value={today} className="wide mt-1 block text-[clamp(2.2rem,1.4rem+3.6vw,4.2rem)]" />
          <p className="mt-3 text-soft">
            {count === 0 ? 'Belum ada transaksi hari ini.' : `Dari ${count} transaksi.`}{' '}
            {lastWeek > 0 &&
              `${rupiah(Math.abs(diff))} ${diff >= 0 ? 'lebih banyak' : 'lebih sedikit'} dari ${formatDate(subDays(new Date(), 7), 'EEEE')} lalu sampai jam yang sama.`}
          </p>
          {sales.length > 0 && (
            <div className="mt-8">
              <h3 className="mb-1 font-semibold">Omzet 14 hari terakhir</h3>
              <DayBars data={twoWeeks} height={120} />
            </div>
          )}
        </section>

        <section aria-labelledby="tindak" className="rounded-panel bg-panel p-5 shadow-soft sm:p-7">
          <h2 id="tindak" className="text-lg font-semibold">
            Perlu ditindak{todo.length > 0 && `: ${todo.length}`}
          </h2>
          {todo.length === 0 ? (
            <p className="mt-2 text-soft">Tidak ada stok tipis, servis telat, atau DP yang menunggu.</p>
          ) : (
            <>
              <ul className="mt-2 border-t border-line">
                {visible.map((t) => (
                  <li key={`${t.id}-${t.why}`} className="border-b border-line">
                    <Link to={t.to} className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 px-1 py-2 hover:bg-sunken">
                      <span className="font-semibold">{t.what}</span>
                      <span className="text-soft">{t.why}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              {todo.length > 6 && (
                <Button variant="quiet" className="mt-2 -ml-3" onClick={() => setAll(!all)}>
                  {all ? 'Ringkas daftar' : `Tampilkan ${todo.length - 6} lainnya`}
                </Button>
              )}
            </>
          )}
        </section>
      </div>

      <section aria-labelledby="ramai" className="mt-6 rounded-panel bg-panel p-5 shadow-soft sm:p-7">
        <div className="mb-2 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="ramai" className="wide text-2xl">
              Jam berapa barang apa yang laku?
            </h2>
            <p className="mt-1 text-soft">Tiap fret satu jam, tiap senar satu kategori. Makin besar titik, makin banyak barang terjual.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button aria-pressed={table} onClick={() => setTable(!table)}>
              {table ? 'Lihat fretboard' : 'Lihat tabel'}
            </Button>
            <Segmented label="Rentang waktu" options={RANGES} value={range} onChange={setRange} />
          </div>
        </div>
        {cells.size === 0 ? (
          <Empty className="px-0!" title="Fretboard masih kosong" body="Titik pertama muncul setelah ada penjualan di rentang ini." />
        ) : table ? (
          <FretboardTable cells={cells} />
        ) : (
          <Fretboard key={range} cells={cells} />
        )}
      </section>

      {best.length > 0 && (
        <section aria-labelledby="laris" className="mt-12">
          <h2 id="laris" className="wide mb-4 text-2xl">
            Penyumbang omzet terbesar, {range} hari
          </h2>
          <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr_1fr]">
            {best.map((g, i) => (
              <li key={g.key} className={i === 0 ? 'sm:col-span-2 lg:col-span-1' : ''}>
                <Photo id={g.sample.photo} alt="" category={g.sample.category} sizes="(min-width: 1024px) 30vw, 90vw" className="h-56 rounded-b-[20px] rounded-t-[999px] lg:h-72" />
                <p className={i === 0 ? 'wide mt-3 text-lg' : 'mt-3 font-semibold'}>{g.sample.name}</p>
                <p>{rupiah(g.revenue)}</p>
                <p className="text-sm text-soft">
                  {categoryLabel(g.sample.category)}, {number(g.qty)} terjual
                </p>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  )
}
