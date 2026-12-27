import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { MagnifyingGlassIcon, PlusIcon } from '@phosphor-icons/react'
import clsx from 'clsx'
import { Link } from 'react-router-dom'
import { Button, Dialog, Empty } from '../components/ui'
import Money from '../components/Money'
import Photo from '../components/Photo'
import Ticket from '../features/register/Ticket'
import PayDialog from '../features/register/PayDialog'
import DoneDialog from '../features/register/DoneDialog'
import SerialPicker from '../features/register/SerialPicker'
import { CATEGORIES } from '../data/categories'
import { rupiah } from '../lib/format'
import { cartTotals } from '../lib/pricing'
import { useShop } from '../store/useShop'
import { useUi } from '../store/useUi'

const stringOf = (category) => CATEGORIES.findIndex((c) => c.id === category)

function stockNote(p, inCart) {
  const left = p.stock - inCart
  if (p.stock === 0) return 'Habis'
  if (left === 0) return 'Semua di nota'
  if (left <= p.minStock) return `Sisa ${left}`
  return `Stok ${left}`
}

function PhotoTile({ product, inCart, onAdd }) {
  const img = useRef(null)
  const out = product.stock - inCart <= 0
  return (
    <motion.li layout="position" transition={{ duration: 0.25 }}>
      <button
        type="button"
        disabled={out}
        onClick={() => onAdd(product, img.current)}
        className="group block w-full text-left disabled:opacity-55"
      >
        <div className="relative overflow-hidden rounded-panel">
          <Photo
            id={product.photo}
            category={product.category}
            imgRef={img}
            sizes="(min-width: 1280px) 240px, (min-width: 640px) 30vw, 45vw"
            className="aspect-[4/5] w-full [&_img]:group-enabled:group-hover:scale-105"
          />
          {inCart > 0 && (
            <motion.span
              key={inCart}
              initial={{ scale: 1.5 }}
              animate={{ scale: 1 }}
              className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-pine font-bold text-on-pine"
            >
              <span className="sr-only">Di nota: </span>
              {inCart}
            </motion.span>
          )}
        </div>
        <span className="mt-2 block font-semibold leading-snug group-enabled:group-hover:underline">{product.name}</span>
        <span className="flex flex-wrap items-baseline justify-between gap-x-2">
          <span>{rupiah(product.price)}</span>
          <span className={clsx('slim text-sm', product.stock - inCart <= product.minStock ? 'font-semibold text-ink' : 'text-soft')}>
            {stockNote(product, inCart)}
          </span>
        </span>
      </button>
    </motion.li>
  )
}

function QuickRow({ product, inCart, onAdd }) {
  const out = product.stock - inCart <= 0
  return (
    <li>
      <button
        type="button"
        disabled={out}
        onClick={() => onAdd(product)}
        className="flex min-h-14 w-full items-center gap-3 border-b border-line px-2 text-left hover:bg-sunken active:bg-surf active:text-[#12201c] disabled:opacity-55"
      >
        <PlusIcon weight="bold" size={16} aria-hidden="true" className="shrink-0" />
        <span className="min-w-0 flex-1 py-1.5">
          <span className="block font-semibold leading-snug">{product.name}</span>
          <span className="slim text-sm text-soft">
            {stockNote(product, inCart)}
            {inCart > 0 && `, ${inCart} di nota`}
          </span>
        </span>
        <span className="shrink-0">{rupiah(product.price)}</span>
      </button>
    </li>
  )
}

export default function Register() {
  const products = useShop((s) => s.products)
  const cart = useShop((s) => s.cart)
  const settings = useShop((s) => s.settings)
  const addProductToCart = useShop((s) => s.addProductToCart)
  const checkout = useShop((s) => s.checkout)
  const { ringString, ringAll, fly, toast } = useUi()

  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('semua')
  const [picking, setPicking] = useState(null)
  const [paying, setPaying] = useState(false)
  const [ticketOpen, setTicketOpen] = useState(false)
  const [done, setDone] = useState(null)
  const search = useRef(null)
  const flyFrom = useRef(null)
  const q = useDeferredValue(query.trim().toLowerCase())
  const totals = cartTotals(cart, settings)

  useEffect(() => {
    const onKey = (e) => {
      if (document.querySelector('dialog[open]') || e.target.matches('input, textarea, select')) return
      if (e.key === '/') {
        e.preventDefault()
        search.current?.focus()
      }
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [])

  const inCart = useMemo(() => {
    const m = new Map()
    for (const l of cart.lines) if (l.productId) m.set(l.productId, (m.get(l.productId) ?? 0) + l.qty)
    return m
  }, [cart.lines])

  const sellable = useMemo(() => products.filter((p) => p.price > 0), [products])
  const found = useMemo(
    () =>
      sellable.filter(
        (p) =>
          (category === 'semua' || p.category === category) &&
          (!q || `${p.name} ${p.brand} ${p.sku} ${(p.serials ?? []).join(' ')}`.toLowerCase().includes(q)),
      ),
    [sellable, category, q],
  )
  const pictured = found.filter((p) => p.category !== 'aksesori')
  const quick = found.filter((p) => p.category === 'aksesori')

  const commit = (product, serial) => {
    if (!addProductToCart(product, serial)) {
      toast(`${product.name} tidak bisa ditambah, stoknya sudah habis atau ada di nota.`)
      return
    }
    ringString(stringOf(product.category))
    fly(flyFrom.current)
  }

  const add = (product, img) => {
    flyFrom.current = img ?? null
    if (product.serials) {
      const free = product.serials.filter((sn) => !cart.lines.some((l) => l.serial === sn && l.productId === product.id))
      if (free.length > 1) return setPicking(product)
      return commit(product, free[0])
    }
    commit(product)
  }

  // Barcode scanners type the code and press Enter, so an exact SKU or serial goes straight in.
  const submitSearch = (e) => {
    e.preventDefault()
    const code = query.trim().toLowerCase()
    if (!code) return
    const bySerial = sellable.find((p) => p.serials?.some((s) => s.toLowerCase() === code))
    flyFrom.current = null
    if (bySerial) commit(bySerial, bySerial.serials.find((s) => s.toLowerCase() === code))
    else {
      const bySku = sellable.find((p) => p.sku.toLowerCase() === code) ?? (found.length === 1 ? found[0] : null)
      if (!bySku) return
      add(bySku)
    }
    setQuery('')
  }

  const finish = (payments, change) => {
    const sale = checkout(payments, change)
    setPaying(false)
    setTicketOpen(false)
    setDone(sale)
    ringAll()
  }

  return (
    <div className="lg:grid lg:h-[calc(100dvh-4rem)] lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_420px]">
      <div className="thin-scroll min-w-0 pb-24 lg:overflow-y-auto lg:pb-10">
        <div className="sticky top-14 z-20 bg-paper px-4 pt-4 lg:top-0 xl:px-6">
          <h1 className="sr-only">Kasir</h1>
          <form role="search" onSubmit={submitSearch} className="relative">
            <label htmlFor="cari" className="sr-only">
              Cari barang, SKU, atau nomor seri
            </label>
            <MagnifyingGlassIcon weight="bold" size={20} aria-hidden="true" className="pointer-events-none absolute left-3 top-3.5" />
            <input
              id="cari"
              ref={search}
              className="field min-h-12! pl-10!"
              autoComplete="off"
              placeholder="Cari nama, SKU, atau nomor seri"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </form>
          <div className="relative -mx-4 xl:-mx-6">
            <div role="group" aria-label="Kategori" className="flex overflow-x-auto border-b border-line px-2 [scrollbar-width:none] xl:px-4">
              {[{ id: 'semua', label: 'Semua' }, ...CATEGORIES].map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={category === c.id}
                  onClick={() => setCategory(c.id)}
                  className={clsx(
                    'relative min-h-12 shrink-0 px-3 transition-colors',
                    category === c.id ? 'font-bold' : 'text-soft hover:text-ink',
                  )}
                >
                  {c.label}
                  {category === c.id && <motion.span layoutId="cat-string" className="absolute inset-x-2 bottom-0 h-[3px] bg-pine" />}
                </button>
              ))}
            </div>
            <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-linear-to-l from-paper to-transparent sm:hidden" />
          </div>
        </div>

        <div className="px-4 pt-5 xl:px-6">
          {products.length === 0 ? (
            <Empty title="Belum ada barang untuk dijual" body="Tambahkan produk pertama, atau muat data contoh dari Pengaturan untuk mencoba alurnya.">
              <Link to="/produk" className="inline-flex min-h-11 items-center rounded-ctl bg-pine px-4 font-semibold text-on-pine">
                Tambah produk
              </Link>
            </Empty>
          ) : found.length === 0 ? (
            <Empty title="Tidak ada yang cocok" body={query ? `"${query}" tidak ditemukan di nama, SKU, maupun nomor seri.` : 'Kategori ini belum punya barang berharga jual.'}>
              <Button
                onClick={() => {
                  setQuery('')
                  setCategory('semua')
                }}
              >
                Tampilkan semua barang
              </Button>
            </Empty>
          ) : (
            <div className={clsx(pictured.length > 0 && quick.length > 0 && 'xl:grid xl:grid-cols-[minmax(0,1fr)_290px] xl:gap-7')}>
              {quick.length > 0 && (
                <section aria-label="Aksesori" className={clsx('mb-8', pictured.length > 0 && 'xl:order-last')}>
                  <h2 className="wide mb-2 text-lg">Aksesori</h2>
                  <ul className={clsx('grid gap-x-6 border-t border-line sm:grid-cols-2', pictured.length > 0 && 'xl:grid-cols-1')}>
                    {quick.map((p) => (
                      <QuickRow key={p.id} product={p} inCart={inCart.get(p.id) ?? 0} onAdd={add} />
                    ))}
                  </ul>
                </section>
              )}
              {pictured.length > 0 && (
                <section aria-label="Alat musik">
                  <h2 className="wide mb-3 text-lg">{category === 'semua' ? 'Alat musik' : CATEGORIES.find((c) => c.id === category).label}</h2>
                  <ul className={clsx('grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 2xl:grid-cols-4', !quick.length && 'xl:grid-cols-4')}>
                    {pictured.map((p) => (
                      <PhotoTile key={p.id} product={p} inCart={inCart.get(p.id) ?? 0} onAdd={add} />
                    ))}
                  </ul>
                </section>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="hidden min-h-0 border-l border-line lg:flex" data-cart-target>
        <Ticket className="w-full" onPay={() => setPaying(true)} />
      </div>

      <AnimatePresence>
        {totals.count > 0 && (
          <motion.div
            initial={{ y: 80 }}
            animate={{ y: 0 }}
            exit={{ y: 80 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 border-t border-line bg-panel p-2 lg:hidden"
          >
            <button
              type="button"
              data-cart-target
              onClick={() => setTicketOpen(true)}
              className="flex min-h-13 w-full items-center justify-between rounded-ctl bg-pine px-4 font-semibold text-on-pine"
            >
              <span>Lihat nota, {totals.count} barang</span>
              <Money value={totals.due} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {ticketOpen && (
        <Dialog title="Nota" side width={460} onClose={() => setTicketOpen(false)}>
          <Ticket className="-mx-5 -my-5 min-h-[calc(100%+2.5rem)]" onPay={() => setPaying(true)} />
        </Dialog>
      )}
      {picking && <SerialPicker product={picking} onPick={(sn) => commit(picking, sn)} onClose={() => setPicking(null)} />}
      {paying && (
        <PayDialog
          due={totals.due}
          allowDeposit={Boolean(cart.customerId)}
          depositHint="Pilih pelanggan di nota kalau pembeli ingin bayar DP dulu."
          onClose={() => setPaying(false)}
          onDone={finish}
        />
      )}
      {done && <DoneDialog sale={done} onClose={() => setDone(null)} />}
    </div>
  )
}
