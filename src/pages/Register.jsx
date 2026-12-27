import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { MagnifyingGlassIcon, PlusIcon } from '@phosphor-icons/react'
import clsx from 'clsx'
import { Link } from 'react-router-dom'
import { Button, Dialog, Empty } from '../components/ui'
import Money from '../components/Money'
import Photo from '../components/Photo'
import CategoryBar from '../features/register/CategoryBar'
import Greeting from '../features/register/Greeting'
import Ticket from '../features/register/Ticket'
import PayDialog from '../features/register/PayDialog'
import DoneDialog from '../features/register/DoneDialog'
import SerialPicker from '../features/register/SerialPicker'
import { CATEGORIES } from '../data/categories'
import { rupiah } from '../lib/format'
import { cartTotals } from '../lib/pricing'
import { cheapest, listPrice, netPrice } from '../lib/variants'
import { useCan } from '../store/useAccount'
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

/* What the buyer pays now, with the old price beside it when the seller has set a discount. */
function Price({ product, className }) {
  const from = cheapest(product)
  const price = netPrice(product, from)
  const list = listPrice(product, from)
  return (
    <>
      <span className={className}>{rupiah(price)}</span>
      {price < list && (
        <>
          {' '}
          <s className="slim text-[13px] text-soft">{rupiah(list)}</s>
        </>
      )}
    </>
  )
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
        className="group relative flex size-full flex-col rounded-[30px] bg-panel p-2.5 pb-4 text-left shadow-soft transition-transform duration-200 enabled:hover:-translate-y-1.5 enabled:active:scale-[0.98] disabled:opacity-55"
      >
        <span className="relative block w-full">
          <Photo
            id={product.photo}
            category={product.category}
            imgRef={img}
            sizes="(min-width: 1280px) 240px, (min-width: 640px) 30vw, 45vw"
            className="aspect-[5/6] w-full rounded-b-[20px] rounded-t-[999px] [&_img]:group-enabled:group-hover:scale-105"
          />
          {!out && (
            <span
              aria-hidden="true"
              className="absolute -bottom-3 right-2 grid size-10 place-items-center rounded-full bg-rust text-white ring-4 ring-panel transition-transform duration-300 group-hover:rotate-90"
            >
              <PlusIcon weight="bold" size={18} />
            </span>
          )}
          {product.discount > 0 && <span className="absolute left-0 top-0 rounded-full bg-rust px-2.5 py-0.5 text-sm font-bold text-white ring-4 ring-panel">-{product.discount}%</span>}
          {inCart > 0 && (
            <motion.span
              key={inCart}
              initial={{ scale: 1.5 }}
              animate={{ scale: 1 }}
              className="absolute right-0 top-0 grid size-9 place-items-center rounded-full bg-pine font-bold text-on-pine ring-4 ring-panel"
            >
              <span className="sr-only">Di nota: </span>
              {inCart}
            </motion.span>
          )}
        </span>
        <span className="mt-3 block px-1.5 text-sm text-soft">{product.brand}</span>
        <span className="block px-1.5 font-semibold leading-snug">{product.name}</span>
        <span className="mt-auto grid grid-cols-[1fr_auto] items-baseline gap-x-2 px-1.5 pt-2">
          <Price product={product} className="wide col-span-2 text-[19px]" />
          <span className={clsx('slim col-start-1 row-start-2 text-sm', product.stock - inCart <= product.minStock ? 'font-semibold text-ink' : 'text-soft')}>
            {stockNote(product, inCart)}
          </span>
        </span>
      </button>
    </motion.li>
  )
}

function QuickPick({ product, inCart, onAdd }) {
  const out = product.stock - inCart <= 0
  return (
    <li className="w-60 shrink-0 sm:w-auto">
      <button
        type="button"
        disabled={out}
        onClick={() => onAdd(product)}
        className="group relative flex size-full min-h-18 items-center gap-3 rounded-[22px] bg-panel py-2.5 pl-2.5 pr-4 text-left shadow-soft transition-transform duration-200 enabled:hover:-translate-y-1 enabled:active:scale-[0.98] disabled:opacity-55"
      >
        <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-amber text-coal transition-transform duration-300 group-enabled:group-hover:rotate-90">
          {inCart > 0 ? <span className="font-bold group-hover:-rotate-90">{inCart}</span> : <PlusIcon weight="bold" size={17} />}
        </span>
        <span className="min-w-0">
          <span className="block font-semibold leading-tight">{product.name}</span>
          <span className="text-sm">
            <Price product={product} className="font-bold" />{' '}
            <span className="slim text-soft">
              {stockNote(product, inCart)}
              {inCart > 0 && <span className="sr-only">, {inCart} di nota</span>}
            </span>
          </span>
        </span>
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
  const canAdd = useCan('produk.ubah')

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

  const commit = (product, serial, variantId) => {
    if (!addProductToCart(product, serial, variantId)) {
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
    if (product.variants?.length > 1) return setPicking(product)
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
    const { sale, error } = checkout(payments, change)
    setPaying(false)
    if (error) return toast(error)
    setTicketOpen(false)
    setDone(sale)
    ringAll()
  }

  return (
    <div className="lg:grid lg:h-dvh lg:grid-cols-[minmax(0,1fr)_370px] 2xl:grid-cols-[minmax(0,1fr)_420px]">
      <div className="thin-scroll min-w-0 pb-24 lg:overflow-y-auto lg:pb-10">
        <h1 className="sr-only">Kasir</h1>
        <div className="px-4 pt-4 xl:px-6">
          <Greeting />
        </div>
        <div className="sticky top-[3.875rem] z-20 bg-paper px-4 pt-4 lg:top-0 xl:px-6">
          <form role="search" onSubmit={submitSearch} className="relative">
            <label htmlFor="cari" className="sr-only">
              Cari barang, SKU, atau nomor seri
            </label>
            <MagnifyingGlassIcon weight="bold" size={20} aria-hidden="true" className="pointer-events-none absolute left-4 top-3.5" />
            <input
              id="cari"
              ref={search}
              className="field min-h-12! rounded-full! pl-12!"
              autoComplete="off"
              placeholder="Cari nama, SKU, atau nomor seri"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </form>
          <CategoryBar value={category} onChange={setCategory} />
        </div>

        <div className="px-4 pt-5 xl:px-6">
          {products.length === 0 ? (
            <Empty title="Belum ada barang untuk dijual" body={canAdd ? 'Tambahkan produk pertama, atau muat data contoh dari Pengaturan untuk mencoba alurnya.' : 'Minta penjual menambahkan produk pertama dari akunnya.'}>
              {canAdd && (
                <Link to="/produk" className="inline-flex min-h-11 items-center rounded-ctl bg-pine px-4 font-semibold text-on-pine">
                  Tambah produk
                </Link>
              )}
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
            <>
              {pictured.length > 0 && (
                <section aria-label="Alat musik">
                  <h2 className="wide mb-3 text-2xl">{category === 'semua' ? 'Alat musik' : CATEGORIES.find((c) => c.id === category).label}</h2>
                  <ul className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3 sm:grid-cols-[repeat(auto-fill,minmax(185px,1fr))] sm:gap-5">
                    {pictured.map((p) => (
                      <PhotoTile key={p.id} product={p} inCart={inCart.get(p.id) ?? 0} onAdd={add} />
                    ))}
                  </ul>
                </section>
              )}
              {quick.length > 0 && (
                <section aria-label="Aksesori" className={clsx(pictured.length > 0 && 'mt-10')}>
                  <h2 className="wide mb-3 text-2xl">Aksesori</h2>
                  <ul className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-3 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-[repeat(auto-fill,minmax(215px,1fr))] sm:overflow-visible sm:px-0 sm:pb-0">
                    {quick.map((p) => (
                      <QuickPick key={p.id} product={p} inCart={inCart.get(p.id) ?? 0} onAdd={add} />
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}
        </div>
      </div>

      <div className="hidden min-h-0 py-4 pr-4 lg:flex" data-cart-target>
        <Ticket className="w-full overflow-hidden rounded-[30px] shadow-soft" onPay={() => setPaying(true)} />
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
              className="flex min-h-13 w-full items-center justify-between rounded-full bg-pine px-6 font-semibold text-on-pine"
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
      {picking && <SerialPicker product={picking} onPick={(sn, variantId) => commit(picking, sn, variantId)} onClose={() => setPicking(null)} />}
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
