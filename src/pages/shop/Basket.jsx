import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { TrashIcon } from '@phosphor-icons/react'
import { Button, IconButton } from '../../components/ui'
import Money from '../../components/Money'
import Vinyl from '../../components/Vinyl'
import ProductPhoto from '../../features/shop/ProductPhoto'
import Stepper from '../../features/shop/Stepper'
import { useBasket, useStartOrder } from '../../features/shop/useBasket'
import { rupiah } from '../../lib/format'
import { variantLabel } from '../../lib/variants'
import { useShop } from '../../store/useShop'
import { useUi } from '../../store/useUi'

export default function Basket() {
  const { items, count } = useBasket()
  const setBasket = useShop((s) => s.setBasket)
  const toast = useUi((s) => s.toast)
  const order = useStartOrder()
  const total = items.reduce((s, i) => s + i.price * i.qty, 0)
  const saved = items.reduce((s, i) => s + (i.list - i.price) * i.qty, 0)
  const short = items.filter((i) => i.qty > i.free)

  useEffect(() => {
    document.title = 'Keranjang | Senar'
  }, [])

  if (!items.length)
    return (
      <section className="flex flex-col items-center py-14 text-center">
        <Vinyl className="size-52" />
        <h1 className="wide mt-8 text-4xl">Keranjang masih kosong</h1>
        <p className="mt-2 text-soft">Barang yang Anda pilih menunggu di sini sampai siap dibayar.</p>
        <Link to="/toko" className="mt-6 inline-flex min-h-13 items-center rounded-full bg-pine px-7 text-lg font-semibold text-on-pine">
          Pilih gitar
        </Link>
      </section>
    )

  return (
    <>
      <h1 className="wide mb-5 text-[clamp(2.2rem,1.6rem+2vw,3.4rem)]">Keranjang</h1>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <ul className="overflow-hidden rounded-panel bg-panel px-4 shadow-soft sm:px-6 [&>li:last-child]:border-b-0">
          <AnimatePresence initial={false}>
            {items.map(({ key, product, variant, qty, free, price, list }) => (
              <motion.li key={key} layout="position" exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.2 }} className="flex gap-4 border-b border-line py-4 sm:gap-5">
                <ProductPhoto product={{ ...product, photo: variant?.photo ?? product.photo }} bare className="size-24 shrink-0 rounded-ctl" sizes="96px" />
                <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-6 gap-y-2">
                  <div className="min-w-0 sm:flex-1">
                    <p className="text-sm text-soft">{product.brand}</p>
                    <Link to={`/toko/barang/${product.id}`} className="font-semibold leading-snug hover:underline">
                      {product.name}
                    </Link>
                    {variant && <p className="text-sm text-soft">{variantLabel(variant)}</p>}
                    <p className="mt-1">
                      <span className="wide text-lg">{rupiah(price * qty)}</span>
                      {price < list && <s className="ml-2 text-sm text-soft">{rupiah(list * qty)}</s>}
                      {product.discount > 0 && <span className="ml-2 font-semibold text-alert">-{product.discount}%</span>}
                    </p>
                    {qty > free && (
                      <p role="alert" className="mt-1 font-semibold text-alert">
                        {free ? `Stok tinggal ${free}, kurangi jumlahnya.` : 'Sudah habis, hapus dari keranjang.'}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <Stepper name={product.name} value={qty} max={Math.max(free, 1)} onChange={(n) => setBasket(product.id, variant?.id ?? null, n)} />
                    <IconButton
                      label={`Hapus ${product.name}`}
                      icon={TrashIcon}
                      onClick={() => {
                        setBasket(product.id, variant?.id ?? null, 0)
                        toast(`${product.name} dihapus dari keranjang.`, { label: 'Batalkan', run: () => setBasket(product.id, variant?.id ?? null, qty) })
                      }}
                    />
                  </div>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        <section aria-label="Ringkasan keranjang" className="overflow-hidden rounded-panel bg-panel shadow-soft lg:sticky lg:top-28">
          <div aria-hidden="true" className="stripes h-3" />
          <div className="p-6">
            <p className="text-soft">Harga {count} barang</p>
            <Money value={total} className="wide text-4xl" />
            {saved > 0 && <p className="mt-2 font-semibold">Sudah hemat {rupiah(saved)} dari diskon.</p>}
            <p className="mt-2 text-soft">Voucher, alamat, dan ongkos kirim dipilih di halaman pesanan.</p>
            <Button variant="pay" className="mt-5 min-h-14! w-full text-lg" disabled={short.length > 0} onClick={() => order(items.map((i) => ({ productId: i.product.id, variantId: i.variant?.id ?? null, qty: i.qty })))}>
              Checkout
            </Button>
          </div>
        </section>
      </div>
    </>
  )
}
