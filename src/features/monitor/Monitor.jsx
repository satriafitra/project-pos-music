import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { endOfDay, startOfDay } from 'date-fns'
import clsx from 'clsx'
import { Button, Segmented } from '../../components/ui'
import Money from '../../components/Money'
import { formatDate, friendlyDate, rupiah } from '../../lib/format'
import { ORDER_STATUSES } from '../../lib/orders'
import { shiftCash } from '../../lib/pricing'
import { usesOf, voucherState } from '../../lib/vouchers'
import { revenueOf, salesBetween } from '../../lib/reports'
import { ROLE_IDS, ROLES, roleLabel } from '../../lib/access'
import { useShop } from '../../store/useShop'

const FILL = { baru: 'bg-amber text-coal', dikemas: 'bg-cocoa text-cream', dikirim: 'bg-rust text-white', diterima: 'bg-fern text-white', dibatalkan: 'bg-sienna text-cream' }
const ROLE_DOT = { admin: 'bg-amber', kasir: 'bg-rust', pengguna: 'bg-fern' }
const CARD = 'rounded-panel bg-panel p-5 shadow-soft sm:p-7'
const SHORT = 7

function Pipeline() {
  const orders = useShop((s) => s.orders)
  return (
    <section aria-labelledby="jalur" className={CARD}>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="jalur" className="wide text-2xl">
          Pesanan online sekarang
        </h2>
        <Link to="/pesanan" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
          Buka semua pesanan
        </Link>
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {ORDER_STATUSES.map((s) => {
          const mine = orders.filter((o) => o.status === s.id)
          return (
            <li key={s.id} className="max-sm:first:col-span-2">
              <Link to={`/pesanan?status=${s.id}`} className={clsx('block h-full rounded-[20px] px-4 py-3 transition-transform duration-200 hover:-translate-y-1', FILL[s.id])}>
                <motion.span key={mine.length} initial={{ y: -8 }} animate={{ y: 0 }} className="wide block text-4xl">
                  {mine.length}
                </motion.span>
                <span className="block font-semibold">{s.short}</span>
                <span className="slim block text-sm">{rupiah(mine.reduce((t, o) => t + o.total, 0))}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function Channels() {
  const sales = useShop((s) => s.sales)
  const { online, counter } = useMemo(() => {
    const now = new Date()
    const today = salesBetween(sales, startOfDay(now), endOfDay(now))
    const part = (list) => ({ value: revenueOf(list), count: list.length })
    return { online: part(today.filter((s) => s.channel === 'online')), counter: part(today.filter((s) => s.channel !== 'online')) }
  }, [sales])
  const all = online.value + counter.value
  const rows = [
    { label: 'Di kasir', fill: 'bg-amber', ...counter },
    { label: 'Online', fill: 'bg-rust', ...online },
  ]
  return (
    <section aria-labelledby="kanal" className={CARD}>
      <h2 id="kanal" className="wide text-2xl">
        Omzet hari ini dari mana?
      </h2>
      <div className="mt-4 space-y-4">
        {rows.map((r) => (
          <div key={r.label}>
            <p className="flex items-baseline justify-between gap-3">
              <span className="font-semibold">{r.label}</span>
              <span>
                <Money value={r.value} className="font-semibold" /> <span className="text-sm text-soft">{r.count} nota</span>
              </span>
            </p>
            <div aria-hidden="true" className="mt-1.5 h-4 rounded-full bg-sunken">
              <motion.div className={clsx('h-full origin-left rounded-full', r.fill)} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }} style={{ width: `${all > 0 ? Math.max(0, (r.value / all) * 100) : 0}%` }} />
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

/* Running vouchers, how far each one is used, and what the promotions have cost so far. */
function Promos() {
  const orders = useShop((s) => s.orders)
  const vouchers = useShop((s) => s.vouchers)
  const discounted = useShop((s) => s.products.filter((p) => p.price > 0 && p.discount > 0).length)
  const live = vouchers.filter((v) => voucherState(v, orders) === 'aktif')
  const given = orders.filter((o) => o.voucher && o.status !== 'dibatalkan').reduce((t, o) => t + o.voucher.cut + o.voucher.shipCut, 0)
  return (
    <section aria-labelledby="promo-kini" className={CARD}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="promo-kini" className="wide text-2xl">
          Promo berjalan
        </h2>
        <Link to="/promo" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
          Atur promo
        </Link>
      </div>
      <p>
        {discounted} barang sedang diskon. Voucher sudah memotong {rupiah(given)}.
      </p>
      <ul className="mt-3">
        {live.slice(0, 4).map((v) => (
          <li key={v.id} className="flex items-center justify-between gap-3 border-b border-line py-2.5 last:border-b-0">
            <span className="font-semibold">{v.code}</span>
            <span className="text-soft">
              {usesOf(v, orders)} dari {v.quota} terpakai
            </span>
          </li>
        ))}
      </ul>
      {!live.length && <p className="mt-2 text-soft">Tidak ada voucher yang aktif.</p>}
    </section>
  )
}

function Drawer() {
  const shift = useShop((s) => s.shift)
  const sales = useShop((s) => s.sales)
  const last = useShop((s) => s.shifts[0])
  const accounts = useShop((s) => s.accounts)
  const cash = shift && shiftCash(shift, sales)
  return (
    <section aria-labelledby="laci-kini" className="relative overflow-hidden rounded-panel bg-green p-5 text-cream shadow-soft sm:p-7">
      <span aria-hidden="true" className="rings absolute inset-0 [--u:22px]" />
      <div className="on-bar relative max-w-[78%]">
        <h2 id="laci-kini" className="wide text-2xl">
          {shift ? `${shift.cashier} sedang jaga` : 'Kasir belum dibuka'}
        </h2>
        {shift ? (
          <>
            <p className="mt-1">
              Sejak pukul {formatDate(shift.openedAt, 'HH.mm')}, {sales.filter((s) => s.shiftId === shift.id).length} nota
            </p>
            <p className="mt-3">Seharusnya di laci</p>
            <p className="wide text-3xl">{rupiah(cash.expected)}</p>
          </>
        ) : (
          <p className="mt-1">{last ? `Shift terakhir ditutup ${last.cashier}, ${friendlyDate(last.closedAt).toLowerCase()}.` : 'Belum ada shift yang tercatat.'}</p>
        )}
        <div className="mt-3 flex flex-wrap gap-x-5">
          <Link to="/shift" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
            Lihat shift
          </Link>
          <Link to="/akun" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
            {accounts.length} akun
          </Link>
        </div>
      </div>
    </section>
  )
}

const WHO = [{ id: '', label: 'Semua' }, ...ROLE_IDS.map((id) => ({ id, label: ROLES[id].label }))]

function Activity() {
  const log = useShop((s) => s.log)
  const [role, setRole] = useState('')
  const [all, setAll] = useState(false)
  const rows = log.filter((l) => !role || l.role === role)
  return (
    <section aria-labelledby="aktivitas" className={CARD}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        <h2 id="aktivitas" className="wide text-2xl">
          Aktivitas toko
        </h2>
        <Segmented label="Saring aktivitas" options={WHO} value={role} onChange={setRole} className="[&>button]:px-2.5!" />
      </div>
      {rows.length === 0 ? (
        <p className="py-4 text-soft">Belum ada aktivitas{role && ` dari ${roleLabel(role).toLowerCase()}`}. Penjualan, pesanan, dan perubahan data tercatat di sini.</p>
      ) : (
        <ul>
          <AnimatePresence initial={false}>
            {rows.slice(0, all ? 60 : SHORT).map((l) => (
              <motion.li key={l.id} layout="position" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }} className="border-b border-line last:border-b-0">
                <Link to={l.to} className="flex min-h-13 items-center gap-3 px-1 py-2 hover:bg-sunken">
                  <span aria-hidden="true" className={clsx('size-3 shrink-0 rounded-full', ROLE_DOT[l.role] ?? 'bg-edge')} />
                  <span className="min-w-0 flex-1 leading-snug">
                    <strong>{l.who}</strong> {l.text}
                    <span className="block text-sm text-soft">
                      {l.role && `${roleLabel(l.role)}, `}
                      {friendlyDate(l.at).toLowerCase()}
                    </span>
                  </span>
                </Link>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
      {rows.length > SHORT && (
        <Button variant="quiet" className="mt-2 -ml-3" onClick={() => setAll(!all)}>
          {all ? 'Ringkas daftar' : `Tampilkan ${Math.min(rows.length, 60) - SHORT} lainnya`}
        </Button>
      )}
    </section>
  )
}

/* What is happening in the shop right now. It updates by itself when a cashier or buyer acts in another tab. */
export default function Monitor() {
  return (
    <div className="mb-6 space-y-6">
      <Pipeline />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Activity />
          <Promos />
        </div>
        <div className="space-y-6">
          <Drawer />
          <Channels />
        </div>
      </div>
    </div>
  )
}
