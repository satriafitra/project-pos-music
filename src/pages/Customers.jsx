import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PencilSimpleIcon, PlusIcon } from '@phosphor-icons/react'
import { Button, Dialog, Empty, PageHead } from '../components/ui'
import CustomerForm from '../features/customers/CustomerForm'
import { formatDate, friendlyDate, number, rupiah } from '../lib/format'
import { outstandingOf, refundedOf } from '../lib/pricing'
import { JOB_STAGES, useShop } from '../store/useShop'

function Detail({ customer, sales, onClose, onEdit }) {
  const jobs = useShop((s) => s.jobs).filter((j) => j.customerId === customer.id)
  const owned = sales.flatMap((s) => {
    const gone = new Set((s.returns ?? []).flatMap((r) => r.keys))
    return s.lines.filter((l) => l.serial && !gone.has(l.key)).map((l) => ({ ...l, at: s.at }))
  })
  return (
    <Dialog
      side
      title={customer.name}
      onClose={onClose}
      footer={
        <Button icon={PencilSimpleIcon} onClick={onEdit}>
          Ubah data pelanggan
        </Button>
      }
    >
      <p>
        <a className="font-semibold underline underline-offset-4" href={`tel:${customer.phone.replace(/[^\d+]/g, '')}`}>
          {customer.phone}
        </a>
      </p>
      <p className="mt-1 text-soft">Tercatat sejak {formatDate(customer.since)}</p>
      {customer.note && <p className="mt-4 rounded-ctl bg-surf p-3 text-coal">{customer.note}</p>}

      <h3 className="wide mt-8 text-lg">Alat yang dibeli di sini</h3>
      {owned.length ? (
        <ul className="mt-2 divide-y divide-line">
          {owned.map((l) => (
            <li key={l.key} className="py-2">
              <p className="font-semibold">{l.name}</p>
              <p className="slim text-sm text-soft">
                SN {l.serial}, {formatDate(l.at)}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-soft">Belum ada pembelian barang bernomor seri.</p>
      )}

      <h3 className="wide mt-8 text-lg">Servis</h3>
      {jobs.length ? (
        <ul className="mt-2 divide-y divide-line">
          {jobs.map((j) => (
            <li key={j.id} className="py-2">
              <p className="font-semibold">{j.instrument}</p>
              <p className="text-sm text-soft">
                {j.issue}. {JOB_STAGES.find((s) => s.id === j.stage)?.label ?? 'Selesai'}.
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-soft">Belum pernah servis.</p>
      )}

      <h3 className="wide mt-8 text-lg">Nota</h3>
      {sales.length ? (
        <ul className="mt-2 divide-y divide-line">
          {sales.map((s) => (
            <li key={s.id}>
              <Link to={`/transaksi?nota=${s.no}`} className="flex min-h-12 items-center justify-between gap-3 hover:underline">
                <span>
                  {friendlyDate(s.at)} <span className="slim block text-sm text-soft">{s.no}</span>
                </span>
                <span className="font-semibold">{rupiah(s.total)}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-soft">Belum ada nota.</p>
      )}
    </Dialog>
  )
}

export default function Customers() {
  const customers = useShop((s) => s.customers)
  const sales = useShop((s) => s.sales)
  const [query, setQuery] = useState('')
  const [openId, setOpenId] = useState(null)
  const [form, setForm] = useState(null)
  const q = query.trim().toLowerCase()

  const rows = useMemo(() => {
    const by = Map.groupBy ? Map.groupBy(sales, (s) => s.customerId) : sales.reduce((m, s) => m.set(s.customerId, [...(m.get(s.customerId) ?? []), s]), new Map())
    return customers
      .map((c) => {
        const mine = by.get(c.id) ?? []
        return {
          ...c,
          sales: mine,
          spent: mine.reduce((t, s) => t + s.total - refundedOf(s), 0),
          owes: mine.reduce((t, s) => t + outstandingOf(s), 0),
        }
      })
      .filter((c) => !q || `${c.name} ${c.phone} ${c.note}`.toLowerCase().includes(q))
      .sort((a, b) => b.spent - a.spent)
  }, [customers, sales, q])
  const open = rows.find((r) => r.id === openId)

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-6 sm:py-8 xl:px-6">
      <PageHead title="Pelanggan" note={`${number(customers.length)} orang, diurutkan dari belanja terbanyak`}>
        <Button variant="main" icon={PlusIcon} onClick={() => setForm({})}>
          Pelanggan baru
        </Button>
      </PageHead>
      <label htmlFor="cari-orang" className="mb-1.5 block text-sm font-semibold">
        Cari nama, telepon, atau catatan
      </label>
      <input id="cari-orang" className="field mb-5 max-w-md" autoComplete="off" value={query} onChange={(e) => setQuery(e.target.value)} />

      {rows.length === 0 ? (
        <Empty
          title={customers.length ? 'Tidak ada pelanggan yang cocok' : 'Belum ada pelanggan'}
          body={customers.length ? `Tidak ada yang cocok dengan "${query}".` : 'Simpan pelanggan supaya nomor seri gitar dan riwayat servisnya mudah dicari.'}
        >
          <Button variant="main" onClick={() => setForm({ name: query })}>
            Simpan pelanggan baru
          </Button>
        </Empty>
      ) : (
        <ul className="overflow-hidden rounded-panel bg-panel px-3 shadow-soft sm:px-5 [&>li:last-child]:border-b-0">
          {rows.map((c) => (
            <li key={c.id} className="border-b border-line">
              <button
                type="button"
                onClick={() => setOpenId(c.id)}
                className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 px-1 py-3.5 text-left hover:bg-sunken md:grid-cols-[minmax(0,1.1fr)_minmax(0,1.4fr)_auto]"
              >
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{c.name}</span>
                  <span className="slim text-sm text-soft">{c.phone}</span>
                </span>
                <span className="hidden truncate text-soft md:block">{c.note}</span>
                <span className="text-right">
                  <span className="block font-semibold">{rupiah(c.spent)}</span>
                  <span className={`text-sm ${c.owes ? 'font-semibold text-alert' : 'text-soft'}`}>
                    {c.owes ? `Sisa DP ${rupiah(c.owes)}` : `${c.sales.length} nota`}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {open && !form && (
        <Detail customer={open} sales={open.sales} onClose={() => setOpenId(null)} onEdit={() => setForm({ id: open.id, name: open.name, phone: open.phone, note: open.note })} />
      )}
      {form && <CustomerForm initial={form} onClose={() => setForm(null)} onSaved={(id) => setOpenId(id)} />}
    </div>
  )
}
