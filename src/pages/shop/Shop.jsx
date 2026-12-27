import { useCallback, useEffect, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { CaretRightIcon, CopyIcon, MapPinIcon } from '@phosphor-icons/react'
import clsx from 'clsx'
import { Button, Empty } from '../../components/ui'
import ProductCard, { CARD_GRID } from '../../features/shop/ProductCard'
import VoucherTicket from '../../features/shop/VoucherTicket'
import { useStats } from '../../features/shop/useStats'
import { CATEGORIES, categoryLabel } from '../../data/categories'
import { number } from '../../lib/format'
import { freeStock } from '../../lib/orders'
import { cheapest, netPrice } from '../../lib/variants'
import { inScope, voucherState } from '../../lib/vouchers'
import { useAccount } from '../../store/useAccount'
import { useShop } from '../../store/useShop'
import { useUi } from '../../store/useUi'

const SORTS = {
  '': ['Paling sesuai', null],
  laku: ['Paling banyak terjual', (a, b) => b.stats.sold - a.stats.sold],
  rating: ['Rating tertinggi', (a, b) => b.stats.stars - a.stats.stars || b.stats.count - a.stats.count],
  diskon: ['Diskon terbesar', (a, b) => (b.p.discount ?? 0) - (a.p.discount ?? 0)],
  murah: ['Harga terendah', (a, b) => a.price - b.price],
  mahal: ['Harga tertinggi', (a, b) => b.price - a.price],
  nama: ['Nama A sampai Z', (a, b) => a.p.name.localeCompare(b.p.name, 'id')],
}
const PRICES = {
  '': ['Semua harga', 0, Infinity],
  a: ['Di bawah Rp1 juta', 0, 1e6],
  b: ['Rp1 juta sampai Rp10 juta', 1e6, 1e7],
  c: ['Rp10 juta sampai Rp25 juta', 1e7, 2.5e7],
  d: ['Di atas Rp25 juta', 2.5e7, Infinity],
}

function Hero({ name, onPick }) {
  const still = useReducedMotion()
  const swing = (deg) => (still ? {} : { animate: { rotate: [deg, -deg, deg] }, transition: { duration: 5.5, repeat: Infinity, ease: 'easeInOut' } })
  return (
    <section className="relative mb-8 overflow-hidden rounded-[34px] bg-fern px-6 py-7 text-white sm:px-10 sm:py-9">
      <span aria-hidden="true" className="rings absolute inset-y-0 right-0 hidden w-[62%] sm:block [--u:46px]" />
      <motion.img src="/landing/gitar-klasik.webp" alt="" className="absolute -top-10 right-[25%] hidden h-[128%] w-auto origin-top drop-shadow-[0_14px_12px_rgb(42_26_17/0.4)] md:block" {...swing(2.2)} />
      <motion.img src="/landing/gitar-jazzmaster.webp" alt="" className="absolute -top-14 right-[7%] hidden h-[136%] w-auto origin-top drop-shadow-[0_14px_12px_rgb(42_26_17/0.4)] sm:block" {...swing(-2.8)} />
      <div className="relative sm:max-w-[56%] md:max-w-[50%]">
        <h1 className="wide text-[clamp(1.9rem,1.3rem+2.2vw,3.1rem)]">{name ? `${name}, mau main apa hari ini?` : 'Gitar mana yang mau dibawa pulang?'}</h1>
        <div className="mt-5 flex flex-wrap gap-4">
          <button type="button" onClick={() => onPick('elektrik')} className="press min-h-13 rounded-full bg-amber px-6 text-lg font-semibold text-coal [--deep:#8f5611]">
            Gitar elektrik
          </button>
          <button type="button" onClick={() => onPick('akustik')} className="press min-h-13 rounded-full bg-cream px-6 text-lg font-semibold text-coal [--deep:#b89f7c]">
            Gitar akustik
          </button>
        </div>
      </div>
    </section>
  )
}

const TABS = [{ id: 'semua', label: 'Untuk Anda' }, { id: 'promo', label: 'Lagi diskon' }, ...CATEGORIES]

/* Categories as a row of tabs. The line under the open one is the shop's own three stripes. */
function Tabs({ value, onChange }) {
  return (
    <div role="group" aria-label="Kategori" className="-mx-4 flex min-w-0 flex-1 gap-1 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:px-0">
      {TABS.map((t) => (
        <button
          key={t.id}
          type="button"
          aria-pressed={value === t.id}
          onClick={() => onChange(t.id)}
          className={clsx('group relative min-h-13 shrink-0 whitespace-nowrap px-3.5 text-[17px] transition-colors', value === t.id ? 'font-bold text-ink' : 'text-soft hover:text-ink')}
        >
          {t.label}
          {value === t.id ? (
            <motion.span layoutId="garis-kategori" aria-hidden="true" className="stripes absolute inset-x-3 bottom-0.5 h-1.5 rounded-full" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />
          ) : (
            <span aria-hidden="true" className="absolute inset-x-3 bottom-0.5 h-1.5 origin-left scale-x-0 rounded-full bg-line transition-transform duration-300 group-hover:scale-x-100" />
          )}
        </button>
      ))}
    </div>
  )
}

function Vouchers({ list, products }) {
  const toast = useUi((s) => s.toast)
  const copy = async (code) => {
    try {
      await navigator.clipboard.writeText(code)
      toast(`${code} disalin. Tempel di halaman pesanan.`)
    } catch {
      toast(`Kodenya ${code}. Tulis di halaman pesanan.`)
    }
  }
  if (!list.length) return null
  return (
    <section aria-labelledby="judul-voucher" className="mb-9">
      <h2 id="judul-voucher" className="wide mb-3 text-2xl">
        Voucher dari toko
      </h2>
      <ul className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-1 [scrollbar-width:none] xl:mx-0 xl:grid xl:grid-cols-[repeat(auto-fit,minmax(290px,1fr))] xl:overflow-visible xl:px-0">
        {list.map((v) => (
          <li key={v.id} className="w-80 shrink-0 drop-shadow-[0_8px_10px_rgb(74_44_26/0.16)] transition-transform duration-200 hover:-translate-y-1 lg:w-auto">
            <VoucherTicket voucher={v} products={products} className="h-full rounded-ctl">
              <button type="button" onClick={() => copy(v.code)} className="-mb-2 inline-flex min-h-11 items-center gap-2 self-start font-semibold underline underline-offset-4">
                <CopyIcon weight="bold" size={17} aria-hidden="true" />
                Salin kode
              </button>
            </VoucherTicket>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Pick({ id, label, value, onChange, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">
        {label}
      </label>
      <select id={id} className="field" value={value} onChange={(e) => onChange(e.target.value)}>
        {children}
      </select>
    </div>
  )
}

export default function Shop() {
  const account = useAccount()
  const products = useShop((s) => s.products)
  const cart = useShop((s) => s.cart)
  const held = useShop((s) => s.held)
  const vouchers = useShop((s) => s.vouchers)
  const orders = useShop((s) => s.orders)
  const statsOf = useStats()
  const [params, setParams] = useSearchParams()
  const get = (key) => params.get(key) ?? ''
  const q = get('cari').trim().toLowerCase()
  const category = TABS.some((c) => c.id === get('kategori')) ? get('kategori') : 'semua'
  const title = TABS.find((t) => t.id === category).label
  const brand = get('merek')
  const price = PRICES[get('harga')] ? get('harga') : ''
  const sort = SORTS[get('urut')] ? get('urut') : ''
  const ready = get('ada') === '1'
  const filtered = Boolean(q || category !== 'semua' || brand || price || ready)

  useEffect(() => {
    document.title = category === 'semua' ? 'Toko | Senar' : `${title} | Senar`
  }, [category, title])

  // The banner holds the page's main heading, and it steps aside once someone starts filtering.
  const Title = filtered ? 'h1' : 'h2'

  const change = (patch) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v)
      else next.delete(k)
    }
    setParams(next, { replace: true })
  }
  const pickCategory = (id) => change({ kategori: id === 'semua' ? '' : id, merek: '' })

  const live = useMemo(() => vouchers.filter((v) => voucherState(v, orders) === 'aktif'), [vouchers, orders])
  const offered = useMemo(
    () =>
      products
        .filter((p) => p.price > 0)
        .map((p) => {
          const unit = netPrice(p, cheapest(p))
          return { p, price: unit, free: freeStock({ cart, held }, p), stats: statsOf(p.id), voucher: live.find((v) => v.type !== 'ongkir' && inScope(v, p) && unit >= v.min) }
        }),
    [products, cart, held, statsOf, live],
  )
  const inTab = useCallback((p) => category === 'semua' || (category === 'promo' ? p.discount > 0 : p.category === category), [category])
  const brands = useMemo(() => [...new Set(offered.filter(({ p }) => inTab(p)).map(({ p }) => p.brand))].sort(), [offered, inTab])
  const rows = useMemo(() => {
    const [, min, max] = PRICES[price]
    const words = q.split(/\s+/)
    const list = offered.filter(({ p, free, price: unit }) => {
      const text = `${p.name} ${p.brand} ${categoryLabel(p.category)} ${p.specs.join(' ')} ${(p.variants ?? []).map((v) => `${v.color} ${v.version}`).join(' ')}`.toLowerCase()
      return inTab(p) && (!brand || p.brand === brand) && unit >= min && unit < max && (!ready || free > 0) && words.every((w) => text.includes(w))
    })
    const order = SORTS[sort][1] ?? (category === 'promo' ? SORTS.diskon[1] : null)
    return order ? list.sort(order) : list.sort((a, b) => (b.free > 0) - (a.free > 0))
  }, [offered, inTab, category, brand, price, ready, sort, q])

  return (
    <>
      {!filtered && (
        <>
          <Hero name={account?.role === 'pengguna' ? account.name.split(' ')[0] : ''} onPick={pickCategory} />
          <Vouchers list={live} products={products} />
        </>
      )}
      <div className="flex flex-col-reverse gap-x-8 border-b border-line lg:flex-row lg:items-center">
        <Tabs value={category} onChange={pickCategory} />
        {account && (
          <Link to="/toko/akun" className="inline-flex min-h-11 shrink-0 items-center gap-1.5 self-start hover:underline lg:self-auto">
            <MapPinIcon weight="bold" size={19} aria-hidden="true" />
            <span>
              Dikirim ke <strong>{account.address?.city || 'alamat belum diisi'}</strong>
            </span>
            <CaretRightIcon weight="bold" size={13} aria-hidden="true" />
          </Link>
        )}
      </div>

      <section id="hasil" aria-labelledby="judul-hasil" className="scroll-mt-24 pt-7">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div>
            <Title id="judul-hasil" className="wide text-3xl">
              {q ? `Hasil untuk "${get('cari').trim()}"` : title}
            </Title>
            <p role="status" className="text-soft">
              {number(rows.length)} barang
            </p>
          </div>
          <div className="grid w-full grid-cols-2 items-end gap-3 md:w-auto md:grid-cols-[170px_210px_170px_auto]">
            <Pick id="merek" label="Merek" value={brand} onChange={(merek) => change({ merek })}>
              <option value="">Semua merek</option>
              {brands.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </Pick>
            <Pick id="harga" label="Harga" value={price} onChange={(harga) => change({ harga })}>
              {Object.entries(PRICES).map(([id, [label]]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </Pick>
            <Pick id="urut" label="Urutkan" value={sort} onChange={(urut) => change({ urut })}>
              {Object.entries(SORTS).map(([id, [label]]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </Pick>
            <label className="flex min-h-11 cursor-pointer items-center gap-2.5 whitespace-nowrap font-semibold">
              <input type="checkbox" className="size-5 accent-pine" checked={ready} onChange={(e) => change({ ada: e.target.checked ? '1' : '' })} />
              Stok ada
            </label>
          </div>
        </div>
        {rows.length === 0 ? (
          <Empty title="Belum ketemu" body={offered.length ? 'Tidak ada barang yang cocok dengan pencarian dan saringan ini.' : 'Penjual belum memajang barang di toko ini.'}>
            {offered.length > 0 && <Button onClick={() => setParams({}, { replace: true })}>Tampilkan semua barang</Button>}
          </Empty>
        ) : (
          <ul className={CARD_GRID}>
            {rows.map(({ p, free, stats, voucher }) => (
              <ProductCard key={p.id} product={p} free={free} stats={stats} voucher={voucher} />
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
