import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowLeftIcon, ShoppingBagIcon } from '@phosphor-icons/react'
import { Button, Empty } from '../../components/ui'
import ProductCard from '../../features/shop/ProductCard'
import ProductPhoto from '../../features/shop/ProductPhoto'
import Stepper from '../../features/shop/Stepper'
import { useAddToBasket } from '../../features/shop/useBasket'
import { categoryLabel } from '../../data/categories'
import { rupiah } from '../../lib/format'
import { freeStock } from '../../lib/orders'
import { useShop } from '../../store/useShop'

function Details({ product, free }) {
  const add = useAddToBasket()
  const navigate = useNavigate()
  const photo = useRef(null)
  const [wanted, setQty] = useState(1)
  const qty = Math.max(1, Math.min(wanted, free))
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-14">
      <motion.div ref={photo} initial={{ scale: 0.96 }} animate={{ scale: 1 }} transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}>
        <ProductPhoto product={product} big alt={product.name} eager sizes="(min-width: 1024px) 640px, 92vw" className="h-[min(118vw,620px)] w-full rounded-b-[34px] rounded-t-[999px]" />
      </motion.div>
      <div className="self-center">
        <p className="text-lg">
          {product.brand},{' '}
          <Link to={`/toko?kategori=${product.category}`} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
            {categoryLabel(product.category).toLowerCase()}
          </Link>
        </p>
        <h1 className="wide text-[clamp(2.1rem,1.4rem+2.6vw,3.8rem)]">{product.name}</h1>
        <p className="wide mt-4 text-3xl">{rupiah(product.price)}</p>
        <p className="mt-1">{free === 0 ? 'Stok habis' : `Stok ${free}${product.serials ? ', bernomor seri' : ''}`}</p>
        {(product.specs.length > 0 || product.condition) && (
          <ul className="mt-6 max-w-md border-t border-line">
            {[...product.specs, ...(product.condition ? [`Kondisi: ${product.condition}`] : [])].map((s) => (
              <li key={s} className="border-b border-line py-2.5">
                {s}
              </li>
            ))}
          </ul>
        )}
        {free > 0 ? (
          <div className="mt-7 max-w-md space-y-4">
            <Stepper name={product.name} value={qty} max={free} onChange={setQty} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Button variant="main" icon={ShoppingBagIcon} className="min-h-14! whitespace-nowrap" onClick={() => add(product, { qty, img: photo.current.querySelector('img') })}>
                Ke keranjang
              </Button>
              <Button variant="pay" className="min-h-14!" onClick={() => navigate(`/toko/checkout?barang=${product.id}&jumlah=${qty}`)}>
                Beli sekarang
              </Button>
            </div>
          </div>
        ) : (
          <p className="mt-7 max-w-md rounded-ctl bg-sunken px-4 py-3">Semua unit sudah terjual atau sedang dipegang pembeli lain di toko.</p>
        )}
      </div>
    </div>
  )
}

export default function ProductPage() {
  const { id } = useParams()
  const products = useShop((s) => s.products)
  const state = useShop()
  const product = products.find((p) => p.id === id && p.price > 0)
  useEffect(() => {
    document.title = `${product?.name ?? 'Barang tidak ada'} | Senar`
  }, [product])
  if (!product)
    return (
      <Empty title="Barang ini tidak dijual lagi" body="Penjual sudah menghapusnya atau alamatnya salah.">
        <Link to="/toko" className="inline-flex min-h-11 items-center rounded-full bg-pine px-5 font-semibold text-on-pine">
          Lihat semua barang
        </Link>
      </Empty>
    )
  const related = products
    .filter((p) => p.id !== id && p.category === product.category && p.price > 0 && freeStock(state, p) > 0)
    .sort((a, b) => Math.abs(a.price - product.price) - Math.abs(b.price - product.price))
    .slice(0, 5)
  return (
    <>
      <Link to="/toko" className="mb-4 inline-flex min-h-11 items-center gap-2 font-semibold underline underline-offset-4">
        <ArrowLeftIcon weight="bold" size={18} aria-hidden="true" />
        Semua barang
      </Link>
      <Details key={id} product={product} free={freeStock(state, product)} />
      {related.length > 0 && (
        <section aria-labelledby="serupa" className="mt-16">
          <h2 id="serupa" className="wide mb-4 text-3xl">
            Harganya berdekatan
          </h2>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(155px,1fr))] gap-3 sm:grid-cols-[repeat(auto-fill,minmax(210px,1fr))] sm:gap-5">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} free={freeStock(state, p)} />
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
