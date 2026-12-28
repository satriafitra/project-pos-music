import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowLeftIcon, ShoppingBagIcon, StarIcon } from '@phosphor-icons/react'
import clsx from 'clsx'
import { Button, Empty, IconButton } from '../../components/ui'
import Money from '../../components/Money'
import ProductCard, { CARD_GRID } from '../../features/shop/ProductCard'
import ProductPhoto from '../../features/shop/ProductPhoto'
import Reviews from '../../features/shop/Reviews'
import { BuyBar, Slip } from '../../features/shop/Slip'
import Stepper from '../../features/shop/Stepper'
import Sticker from '../../features/shop/Sticker'
import VariantPicker from '../../features/shop/VariantPicker'
import VoucherTicket from '../../features/shop/VoucherTicket'
import { useAddToBasket, useStartOrder } from '../../features/shop/useBasket'
import { useStats } from '../../features/shop/useStats'
import { categoryLabel } from '../../data/categories'
import { number, rupiah, starText } from '../../lib/format'
import { freeStock } from '../../lib/orders'
import { listPrice, netPrice, variantLabel, variantOf } from '../../lib/variants'
import { inScope, voucherState } from '../../lib/vouchers'
import { useShop } from '../../store/useShop'

const CARD = 'rounded-panel bg-panel p-5 shadow-soft sm:p-7'

function Row({ label, children }) {
  return (
    <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 border-b border-line py-2.5 last:border-b-0">
      <dt className="text-soft">{label}</dt>
      <dd className="[overflow-wrap:anywhere]">{children}</dd>
    </div>
  )
}

function Details({ product, state, stats, vouchers, reviews }) {
  const add = useAddToBasket()
  const order = useStartOrder()
  const photo = useRef(null)
  const stockOf = (v) => freeStock(state, product, v)
  // Opens on a variant that can be bought, not on one that is sold out.
  const [variantId, setVariantId] = useState(() => (product.variants?.find(stockOf) ?? product.variants?.[0])?.id)
  const variant = variantOf(product, variantId)
  const free = stockOf(variant)
  const [wanted, setQty] = useState(1)
  const qty = Math.max(1, Math.min(wanted, free))
  const price = netPrice(product, variant)
  const list = listPrice(product, variant)
  const label = variantLabel(variant)
  const shown = variant?.photo ?? product.photo
  const pictured = product.variants?.find((v) => (v.photo ?? product.photo) === shown)
  const buy = () => order([{ productId: product.id, variantId: variant?.id ?? null, qty }])
  const addToBasket = () => add(product, { variant, qty, img: photo.current?.querySelector('img') })
  const otherColor = product.photo && variant?.color && pictured?.color !== variant.color

  return (
    <div className="space-y-6 xl:space-y-8">
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)_330px] xl:gap-8">
        <motion.div ref={photo} initial={{ scale: 0.97 }} animate={{ scale: 1 }} transition={{ duration: 0.4, ease: [0.2, 0.8, 0.2, 1] }} className="group relative lg:sticky lg:top-28 lg:row-span-2 xl:row-span-1">
          <ProductPhoto key={shown} product={{ ...product, photo: shown }} big alt={`${product.name}${pictured?.color ? `, warna ${pictured.color}` : ''}`} eager sizes="(min-width: 1024px) 480px, 92vw" className="aspect-square w-full rounded-[34px]" />
          <Sticker value={product.discount} big className="-left-3 -top-5 sm:-left-5" />
          {otherColor && (
            <p className="absolute inset-x-3 bottom-3 flex items-center gap-2.5 rounded-ctl bg-panel/95 px-3.5 py-2 text-sm">
              <span aria-hidden="true" className="size-6 shrink-0 rounded-full border border-edge" style={{ background: variant.hex }} />
              <span>
                Pilihan Anda <strong>{variant.color}</strong>. Foto ini menampilkan {pictured?.color ?? 'warna lain'}.
              </span>
            </p>
          )}
        </motion.div>

        <div className="min-w-0">
          <p>
            {product.brand},{' '}
            <Link to={`/toko?kategori=${product.category}`} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
              {categoryLabel(product.category).toLowerCase()}
            </Link>
          </p>
          <h1 className="wide text-[clamp(1.8rem,1.4rem+1.6vw,2.9rem)]">{product.name}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>{stats.sold ? `Terjual ${number(stats.sold)}` : 'Belum ada yang terjual'}</span>
            <a href="#ulasan" className="inline-flex min-h-11 items-center gap-1.5 underline-offset-4 hover:underline">
              <StarIcon weight="fill" size={19} aria-hidden="true" className="text-amber" />
              {stats.count ? (
                <span>
                  <strong>{starText(stats.stars)}</strong> ({stats.count} rating)
                </span>
              ) : (
                'Belum ada ulasan'
              )}
            </a>
          </p>
          <Money value={price} className="wide mt-2 block text-[clamp(2rem,1.6rem+1.4vw,2.9rem)] text-alert" />
          {price < list && (
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-soft">
                <span className="sr-only">Harga sebelum diskon </span>
                <s>{rupiah(list)}</s>
              </span>
              <span className="rounded-full bg-amber px-3 py-0.5 text-sm font-semibold text-coal">Hemat {rupiah(list - price)}</span>
            </p>
          )}
          {product.variants && (
            <div className="mt-6 border-t border-line pt-5">
              <VariantPicker variants={product.variants} value={variant} stockOf={stockOf} onChange={(v) => setVariantId(v.id)} />
            </div>
          )}
          <section aria-labelledby="detail" className="mt-7 border-t border-line pt-5 max-xl:hidden">
            <Info product={product} label={label} />
          </section>
        </div>

        <Slip aria-label="Beli barang ini" className="lg:col-start-2 xl:sticky xl:top-28 xl:col-start-3">
            <h2 className="wide text-xl">Atur jumlah</h2>
            {label && <p className="mt-2 border-b border-line pb-3">{label}</p>}
            {free > 0 ? (
              <>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                  <Stepper name={product.name} value={qty} max={free} onChange={setQty} />
                  <span className={clsx(free <= 2 && 'font-semibold')}>{free <= 2 ? `Tinggal ${free}` : `Stok ${free}`}</span>
                </div>
                <div className="mt-4 flex items-baseline justify-between gap-3">
                  <span className="text-soft">Subtotal</span>
                  <span className="text-right">
                    {price < list && <s className="block text-sm text-soft">{rupiah(list * qty)}</s>}
                    <Money value={price * qty} className="wide text-2xl" />
                  </span>
                </div>
                <div className="mt-5 grid gap-3 max-lg:hidden">
                  <Button variant="pay" className="min-h-13! text-lg" onClick={buy}>
                    Beli sekarang
                  </Button>
                  <Button icon={ShoppingBagIcon} className="min-h-13!" onClick={addToBasket}>
                    Masukkan keranjang
                  </Button>
                </div>
              </>
            ) : (
              <p className="mt-3 rounded-ctl bg-sunken px-4 py-3">{product.variants?.some(stockOf) ? 'Varian ini habis. Pilih warna atau versi lain.' : 'Semua unit sudah terjual atau sedang dipegang pembeli lain di toko.'}</p>
            )}
        </Slip>
      </div>

      <div className="min-w-0 space-y-6">
        <section aria-labelledby="detail-kecil" className={clsx(CARD, 'xl:hidden')}>
          <Info product={product} label={label} id="detail-kecil" />
        </section>
        {vouchers.length > 0 && (
          <section aria-labelledby="voucher-barang">
            <h2 id="voucher-barang" className="wide mb-3 mt-4 text-2xl">
              Voucher untuk barang ini
            </h2>
            <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {vouchers.map((v) => (
                <li key={v.id} className="drop-shadow-[0_8px_10px_rgb(74_44_26/0.16)]">
                  <VoucherTicket voucher={v} products={state.products} className="h-full rounded-ctl" />
                </li>
              ))}
            </ul>
            {free > 0 && <p className="mt-3 text-soft">Voucher dipilih di halaman pesanan, setelah menekan Beli sekarang.</p>}
          </section>
        )}
        <section id="ulasan" aria-labelledby="judul-ulasan" className={clsx(CARD, 'scroll-mt-28')}>
          <h2 id="judul-ulasan" className="wide mb-5 text-2xl">
            Ulasan pembeli
          </h2>
          <Reviews reviews={reviews} stats={stats} />
        </section>
      </div>
      {free > 0 && (
        <BuyBar>
          <p className="min-w-0 leading-tight max-[359px]:sr-only">
            <span className="block text-sm text-soft">{qty > 1 ? `${qty} barang` : 'Harga'}</span>
            <Money value={price * qty} className="wide text-lg" />
          </p>
          <div className="ml-auto flex gap-2">
            <IconButton label="Masukkan keranjang" icon={ShoppingBagIcon} className="size-13! border border-edge" onClick={addToBasket} />
            <Button variant="pay" className="min-h-13! px-5!" onClick={buy}>
              Beli sekarang
            </Button>
          </div>
        </BuyBar>
      )}
    </div>
  )
}

function Info({ product, label, id = 'detail' }) {
  const facts = product.detail?.length ? product.detail : product.specs.map((s, i) => [`Spesifikasi ${i + 1}`, s])
  return (
    <>
      <h2 id={id} className="wide text-2xl">
        Detail produk
      </h2>
      {product.about && <p className="mt-2 max-w-[65ch]">{product.about}</p>}
      <dl className="mt-3">
        <Row label="Kondisi">{product.condition ?? 'Baru'}</Row>
        <Row label="Merek">{product.brand || 'Tanpa merek'}</Row>
        <Row label="Kategori">{categoryLabel(product.category)}</Row>
        {label && <Row label="Varian dipilih">{label}</Row>}
        {facts.map(([name, value]) => (
          <Row key={name} label={name}>
            {value}
          </Row>
        ))}
        <Row label="Nomor seri">{product.serials ? 'Ada, tercatat di pesanan' : 'Tidak ada'}</Row>
        <Row label="Kode barang">{product.sku}</Row>
      </dl>
    </>
  )
}

export default function ProductPage() {
  const { id } = useParams()
  const products = useShop((s) => s.products)
  const reviews = useShop((s) => s.reviews)
  const vouchers = useShop((s) => s.vouchers)
  const orders = useShop((s) => s.orders)
  const cart = useShop((s) => s.cart)
  const held = useShop((s) => s.held)
  const stockState = useMemo(() => ({ products, cart, held }), [products, cart, held])
  const statsOf = useStats()
  const product = products.find((p) => p.id === id && p.price > 0)
  useEffect(() => {
    document.title = `${product?.name ?? 'Barang tidak ada'} | Senar`
  }, [product])
  const related = useMemo(
    () =>
      product
        ? products
            .filter((p) => p.id !== id && p.category === product.category && p.price > 0 && freeStock(stockState, p) > 0)
            .sort((a, b) => Math.abs(a.price - product.price) - Math.abs(b.price - product.price))
            .slice(0, 6)
        : [],
    [product, products, id, stockState],
  )
  const productReviews = useMemo(() => reviews.filter((r) => r.productId === id), [reviews, id])
  const productVouchers = useMemo(
    () => (product ? vouchers.filter((v) => voucherState(v, orders) === 'aktif' && inScope(v, product)) : []),
    [product, vouchers, orders],
  )
  if (!product)
    return (
      <Empty title="Barang ini tidak dijual lagi" body="Penjual sudah menghapusnya atau alamatnya salah.">
        <Link to="/toko" className="inline-flex min-h-11 items-center rounded-full bg-pine px-5 font-semibold text-on-pine">
          Lihat semua barang
        </Link>
      </Empty>
    )
  return (
    <>
      <Link to="/toko" className="mb-5 inline-flex min-h-11 items-center gap-2 font-semibold underline underline-offset-4">
        <ArrowLeftIcon weight="bold" size={18} aria-hidden="true" />
        Semua barang
      </Link>
      <Details key={id} product={product} state={stockState} stats={statsOf(id)} reviews={productReviews} vouchers={productVouchers} />
      {related.length > 0 && (
        <section aria-labelledby="serupa" className="mt-14">
          <h2 id="serupa" className="wide mb-6 text-3xl">
            Harganya berdekatan
          </h2>
          <ul className={CARD_GRID}>
            {related.map((p) => (
              <ProductCard key={p.id} product={p} free={freeStock(stockState, p)} stats={statsOf(p.id)} />
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
