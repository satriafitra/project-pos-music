import { useEffect, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { Button, Empty } from '../../components/ui'
import CategoryBar from '../../features/register/CategoryBar'
import ProductCard from '../../features/shop/ProductCard'
import { CATEGORIES, categoryLabel } from '../../data/categories'
import { number } from '../../lib/format'
import { freeStock } from '../../lib/orders'
import { useAccount } from '../../store/useAccount'
import { useShop } from '../../store/useShop'

const SORTS = {
  '': ['Urutan toko', null],
  murah: ['Harga terendah', (a, b) => a.p.price - b.p.price],
  mahal: ['Harga tertinggi', (a, b) => b.p.price - a.p.price],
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
    <section className="relative mb-7 overflow-hidden rounded-[34px] bg-fern px-6 py-8 text-white sm:px-10 sm:py-12 lg:min-h-[340px]">
      <span aria-hidden="true" className="rings absolute inset-y-0 right-0 hidden w-[62%] sm:block [--u:58px]" />
      <motion.img src="/landing/gitar-klasik.webp" alt="" className="absolute -top-6 right-[27%] hidden h-[112%] w-auto origin-top drop-shadow-[0_14px_12px_rgb(42_26_17/0.4)] md:block" {...swing(2.2)} />
      <motion.img src="/landing/gitar-jazzmaster.webp" alt="" className="absolute -top-10 right-[7%] hidden h-[118%] w-auto origin-top drop-shadow-[0_14px_12px_rgb(42_26_17/0.4)] sm:block" {...swing(-2.8)} />
      <div className="relative sm:max-w-[54%] md:max-w-[46%]">
        <h1 className="wide text-[clamp(2.1rem,1.4rem+3vw,4rem)]">{name ? `${name}, mau main apa hari ini?` : 'Gitar mana yang mau dibawa pulang?'}</h1>
        <p className="mt-3 max-w-[40ch] text-lg">Harga dan stoknya sama dengan yang di toko. Gitar bernomor seri dikirim lengkap dengan nomornya di pesanan.</p>
        <div className="mt-6 flex flex-wrap gap-4">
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
  const [params, setParams] = useSearchParams()
  const get = (key) => params.get(key) ?? ''
  const q = get('cari').trim().toLowerCase()
  const category = CATEGORIES.some((c) => c.id === get('kategori')) ? get('kategori') : 'semua'
  const brand = get('merek')
  const price = PRICES[get('harga')] ? get('harga') : ''
  const sort = SORTS[get('urut')] ? get('urut') : ''
  const ready = get('ada') === '1'
  const filtered = Boolean(q || category !== 'semua' || brand || price || ready)

  useEffect(() => {
    document.title = category === 'semua' ? 'Toko | Senar' : `${categoryLabel(category)} | Senar`
  }, [category])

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

  const offered = useMemo(() => products.filter((p) => p.price > 0).map((p) => ({ p, free: freeStock({ cart, held }, p) })), [products, cart, held])
  const brands = useMemo(() => [...new Set(offered.filter(({ p }) => category === 'semua' || p.category === category).map(({ p }) => p.brand))].sort(), [offered, category])
  const rows = useMemo(() => {
    const [, min, max] = PRICES[price]
    const words = q.split(/\s+/)
    const list = offered.filter(({ p, free }) => {
      const text = `${p.name} ${p.brand} ${categoryLabel(p.category)} ${p.specs.join(' ')}`.toLowerCase()
      return (category === 'semua' || p.category === category) && (!brand || p.brand === brand) && p.price >= min && p.price < max && (!ready || free > 0) && words.every((w) => text.includes(w))
    })
    return SORTS[sort][1] ? list.sort(SORTS[sort][1]) : list.sort((a, b) => (b.free > 0) - (a.free > 0))
  }, [offered, category, brand, price, ready, sort, q])

  return (
    <>
      {!filtered && <Hero name={account?.role === 'pengguna' ? account.name.split(' ')[0] : ''} onPick={pickCategory} />}
      <CategoryBar value={category} onChange={pickCategory} />

      <section id="hasil" aria-labelledby="judul-hasil" className="scroll-mt-24 pt-7">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div>
            <Title id="judul-hasil" className="wide text-3xl">
              {q ? `Hasil untuk "${get('cari').trim()}"` : category === 'semua' ? 'Semua barang' : categoryLabel(category)}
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
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(155px,1fr))] gap-3 sm:grid-cols-[repeat(auto-fill,minmax(210px,1fr))] sm:gap-5">
            {rows.map(({ p, free }) => (
              <ProductCard key={p.id} product={p} free={free} />
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
