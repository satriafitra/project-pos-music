import clsx from 'clsx'
import { useMemo, useState } from 'react'
import { startOfDay, subDays } from 'date-fns'
import { DownloadSimpleIcon } from '@phosphor-icons/react'
import { Button, Empty, PageHead, Segmented, Tag } from '../components/ui'
import Money from '../components/Money'
import DayBars, { RankBars } from '../features/charts/DayBars'
import { categoryLabel } from '../data/categories'
import { formatDate, number, rupiah } from '../lib/format'
import { methodLabel, refundedOf } from '../lib/pricing'
import { byMethod, daily, groupLines, revenueOf, salesBetween } from '../lib/reports'
import { saveCsv } from '../lib/csv'
import { useShop } from '../store/useShop'

const RANGES = [
  { id: 7, label: '7 hari' },
  { id: 14, label: '14 hari' },
  { id: 30, label: '30 hari' },
]

const FACT_TONES = ['bg-amber text-coal', 'bg-fern text-white', 'bg-sienna text-white', 'bg-cocoa text-cream']

export default function Reports() {
  const sales = useShop((s) => s.sales)
  const isSample = useShop((s) => s.isSample)
  const [days, setDays] = useState(30)

  const r = useMemo(() => {
    const now = new Date()
    const list = salesBetween(sales, startOfDay(subDays(now, days - 1)), now)
    const revenue = revenueOf(list)
    const cats = groupLines(list, (l) => l.category)
    return {
      list,
      revenue,
      cats,
      items: groupLines(list, (l) => l.productId ?? l.name),
      methods: byMethod(list),
      perDay: daily(list, days, now),
      profit: cats.reduce((s, c) => s + c.profit, 0),
      tax: list.reduce((s, x) => s + (x.total ? x.tax * (1 - refundedOf(x) / x.total) : 0), 0),
      returned: list.reduce((s, x) => s + refundedOf(x), 0),
    }
  }, [sales, days])

  const download = () =>
    saveCsv(
      `laporan-${days}-hari-${formatDate(new Date(), 'yyyy-MM-dd')}.csv`,
      ['Barang', 'Kategori', 'Terjual', 'Omzet', 'Laba kotor'],
      r.items.map((i) => [i.sample.name, categoryLabel(i.sample.category), i.qty, Math.round(i.revenue), Math.round(i.profit)]),
    )

  const facts = [
    ['Laba kotor, tanpa PPN', rupiah(r.profit)],
    ['PPN terkumpul', rupiah(r.tax)],
    ['Rata-rata per nota', rupiah(r.list.length ? r.revenue / r.list.length : 0)],
    ['Uang kembali karena retur', rupiah(r.returned)],
  ]

  return (
    <div className="mx-auto max-w-[1300px] px-4 py-6 sm:py-8 xl:px-6">
      <PageHead title="Laporan" note={`${formatDate(subDays(new Date(), days - 1))} sampai ${formatDate(new Date())}`}>
        {isSample && <span className="self-center"><Tag>Memakai data contoh</Tag></span>}
        <Segmented label="Rentang waktu" options={RANGES} value={days} onChange={setDays} />
        <Button icon={DownloadSimpleIcon} onClick={download} disabled={!r.items.length}>
          Unduh CSV
        </Button>
      </PageHead>

      {r.list.length === 0 ? (
        <Empty title="Belum ada penjualan di rentang ini" body="Laporan terisi sendiri setelah ada nota yang dibayar di kasir." />
      ) : (
        <>
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
            <section aria-labelledby="omzet-harian" className="rounded-panel bg-panel p-5 shadow-soft sm:p-7">
              <h2 id="omzet-harian" className="text-lg font-semibold">
                Omzet per hari
              </h2>
              <Money value={r.revenue} className="wide mb-5 mt-1 block text-[clamp(1.9rem,1.3rem+2.6vw,3.2rem)]" />
              <DayBars key={days} data={r.perDay} />
            </section>
            <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
              {facts.map(([k, v], i) => (
                <div key={k} className={clsx('flex flex-col justify-center rounded-panel px-6 py-4', FACT_TONES[i % 4])}>
                  <dt>{k}</dt>
                  <dd className="wide text-2xl">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
            <section aria-labelledby="kategori" className="rounded-panel bg-panel p-5 shadow-soft sm:p-7">
              <h2 id="kategori" className="wide mb-4 text-xl">
                Kategori mana yang membawa uang?
              </h2>
              <RankBars key={days} rows={r.cats.map((c) => ({ key: c.key, label: categoryLabel(c.key), value: c.revenue }))} />
            </section>
            <section aria-labelledby="metode" className="rounded-panel bg-panel p-5 shadow-soft sm:p-7">
              <h2 id="metode" className="wide mb-4 text-xl">
                Pembeli bayar pakai apa?
              </h2>
              <RankBars key={days} rows={r.methods.map((m) => ({ key: m.key, label: methodLabel(m.key), value: m.value }))} />
            </section>
          </div>

          <section aria-labelledby="barang" className="mt-6 rounded-panel bg-panel p-5 shadow-soft sm:p-7">
            <h2 id="barang" className="wide mb-3 text-xl">
              Omzet dan laba per barang
            </h2>
            <div className="thin-scroll overflow-x-auto" tabIndex={0} role="region" aria-labelledby="barang">
              <table className="w-full min-w-[620px]">
                <thead>
                  <tr className="border-b border-edge text-right text-sm text-soft">
                    <th scope="col" className="py-2 text-left font-semibold">Barang</th>
                    <th scope="col" className="px-3 font-semibold">Terjual</th>
                    <th scope="col" className="px-3 font-semibold">Omzet</th>
                    <th scope="col" className="pl-3 font-semibold">Laba kotor</th>
                  </tr>
                </thead>
                <tbody>
                  {r.items.slice(0, 15).map((i) => (
                    <tr key={i.key} className="border-b border-line text-right">
                      <th scope="row" className="py-2.5 text-left font-semibold">
                        {i.sample.name}
                      </th>
                      <td className="px-3">{number(i.qty)}</td>
                      <td className="px-3">{rupiah(i.revenue)}</td>
                      <td className="pl-3">{rupiah(i.profit)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {r.items.length > 15 && <p className="mt-3 text-soft">15 teratas dari {r.items.length} barang. Daftar lengkap ada di CSV.</p>}
          </section>
        </>
      )}
    </div>
  )
}
