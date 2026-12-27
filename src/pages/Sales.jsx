import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { startOfDay, subDays } from 'date-fns'
import { DownloadSimpleIcon } from '@phosphor-icons/react'
import { Button, Empty, PageHead, Segmented, Tag } from '../components/ui'
import SaleDetail from '../features/sales/SaleDetail'
import { formatDate, friendlyDate, number, rupiah } from '../lib/format'
import { methodLabel, outstandingOf, refundedOf } from '../lib/pricing'
import { saveCsv } from '../lib/csv'
import { useShop } from '../store/useShop'

const RANGES = [
  { id: 1, label: 'Hari ini' },
  { id: 7, label: '7 hari' },
  { id: 30, label: '30 hari' },
  { id: 0, label: 'Semua' },
]
const PAGE = 25

export function SaleTag({ sale }) {
  if (sale.status === 'dp') return <Tag tone="act">DP</Tag>
  if (sale.status === 'retur') return <Tag>Retur</Tag>
  if (sale.returns?.length) return <Tag>Retur sebagian</Tag>
  return <Tag tone="done">Lunas</Tag>
}

const itemsText = (sale) => sale.lines[0].name + (sale.lines.length > 1 ? ` dan ${sale.lines.length - 1} lainnya` : '')

export default function Sales() {
  const sales = useShop((s) => s.sales)
  const [params, setParams] = useSearchParams()
  const [range, setRange] = useState(7)
  const [status, setStatus] = useState('')
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(PAGE)
  const openNo = params.get('nota')
  const open = sales.find((s) => s.no === openNo)
  const q = query.trim().toLowerCase()

  const rows = useMemo(() => {
    const from = range ? startOfDay(subDays(new Date(), range - 1)) : new Date(0)
    return sales.filter(
      (s) =>
        new Date(s.at) >= from &&
        (!status || (status === 'retur' ? s.returns?.length > 0 : s.status === status)) &&
        (!q || `${s.no} ${s.customerName ?? ''} ${s.lines.map((l) => `${l.name} ${l.serial ?? ''}`).join(' ')}`.toLowerCase().includes(q)),
    )
  }, [sales, range, status, q])
  const total = rows.reduce((t, s) => t + s.total - refundedOf(s), 0)
  const reset = (fn) => (v) => {
    fn(v)
    setLimit(PAGE)
  }

  const download = () =>
    saveCsv(
      `transaksi-${formatDate(new Date(), 'yyyy-MM-dd')}.csv`,
      ['Nota', 'Waktu', 'Kasir', 'Pelanggan', 'Barang', 'Metode', 'Total', 'PPN', 'Retur', 'Sisa DP', 'Status'],
      rows.map((s) => [
        s.no, formatDate(s.at, 'yyyy-MM-dd HH:mm'), s.cashier, s.customerName ?? '',
        s.lines.map((l) => `${l.qty}x ${l.name}`).join('; '), s.payments.map((p) => methodLabel(p.method)).join('; '),
        s.total, s.tax, refundedOf(s), outstandingOf(s), s.status,
      ]),
    )

  return (
    <div className="mx-auto max-w-[1300px] px-4 py-6 sm:py-8 xl:px-6">
      <PageHead title="Transaksi" note={`${number(rows.length)} nota, ${rupiah(total)} setelah retur`}>
        <Button icon={DownloadSimpleIcon} onClick={download} disabled={!rows.length}>
          Unduh CSV
        </Button>
      </PageHead>

      <div className="mb-5 grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_200px] lg:grid-cols-[minmax(0,1fr)_200px_auto]">
        <div>
          <label htmlFor="cari-nota" className="mb-1.5 block text-sm font-semibold">
            Cari nota, pelanggan, barang, atau nomor seri
          </label>
          <input id="cari-nota" className="field" autoComplete="off" value={query} onChange={(e) => reset(setQuery)(e.target.value)} />
        </div>
        <div>
          <label htmlFor="status-nota" className="mb-1.5 block text-sm font-semibold">
            Status
          </label>
          <select id="status-nota" className="field" value={status} onChange={(e) => reset(setStatus)(e.target.value)}>
            <option value="">Semua status</option>
            <option value="lunas">Lunas</option>
            <option value="dp">DP, belum lunas</option>
            <option value="retur">Ada retur</option>
          </select>
        </div>
        <Segmented label="Rentang waktu" options={RANGES} value={range} onChange={reset(setRange)} className="sm:col-span-2 lg:col-span-1 [&>button]:px-2.5!" />
      </div>

      {rows.length === 0 ? (
        <Empty
          title={sales.length ? 'Tidak ada nota di saringan ini' : 'Belum ada transaksi'}
          body={sales.length ? 'Coba rentang lebih panjang atau kosongkan pencarian.' : 'Nota pertama muncul di sini setelah pembayaran di kasir selesai.'}
        >
          {sales.length ? (
            <Button
              onClick={() => {
                setRange(0)
                setStatus('')
                setQuery('')
              }}
            >
              Tampilkan semua nota
            </Button>
          ) : (
            <Link to="/kasir" className="inline-flex min-h-11 items-center rounded-ctl bg-pine px-4 font-semibold text-on-pine">
              Buka kasir
            </Link>
          )}
        </Empty>
      ) : (
        <>
          <ul className="overflow-hidden rounded-panel bg-panel px-3 shadow-soft sm:px-5 [&>li:last-child]:border-b-0">
            {rows.slice(0, limit).map((s) => (
              <li key={s.id} className="border-b border-line">
                <button
                  type="button"
                  onClick={() => setParams({ nota: s.no })}
                  className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-0.5 px-1 py-3 text-left hover:bg-sunken md:grid-cols-[170px_minmax(0,1fr)_170px_150px_130px]"
                >
                  <span className="order-3 text-sm text-soft md:order-none md:text-base">{friendlyDate(s.at)}</span>
                  <span className="order-1 min-w-0 md:order-none">
                    <span className="block truncate font-semibold">{itemsText(s)}</span>
                    <span className="slim block truncate text-sm text-soft">
                      {s.no}
                      {s.customerName && `, ${s.customerName}`}
                    </span>
                  </span>
                  <span className="hidden truncate md:block">{s.payments.length ? [...new Set(s.payments.map((p) => methodLabel(p.method)))].join(', ') : 'Tukar tambah'}</span>
                  <span className="order-4 justify-self-end md:order-none md:justify-self-start">
                    <span className="flex flex-wrap justify-end gap-1 md:justify-start">
                      <SaleTag sale={s} />
                      {s.channel === 'online' && <Tag>Online</Tag>}
                    </span>
                  </span>
                  <span className="order-2 text-right font-semibold md:order-none">{rupiah(s.total)}</span>
                </button>
              </li>
            ))}
          </ul>
          {rows.length > limit && (
            <Button className="mt-5" onClick={() => setLimit(limit + PAGE)}>
              Tampilkan {Math.min(PAGE, rows.length - limit)} nota lagi
            </Button>
          )}
        </>
      )}
      {open && <SaleDetail key={open.id} sale={open} onClose={() => setParams({})} />}
    </div>
  )
}
