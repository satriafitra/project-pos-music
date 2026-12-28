import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { TrashIcon } from '@phosphor-icons/react'
import { Button, IconButton } from '../../components/ui'
import Money from '../../components/Money'
import Vinyl from '../../components/Vinyl'
import ProductPhoto from '../../features/shop/ProductPhoto'
import { BuyBar, Slip } from '../../features/shop/Slip'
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
  const checkout = {
    disabled: short.length > 0,
    onClick: () => order(items.map((i) => ({ productId: i.product.id, variantId: i.variant?.id ?? null, qty: i.qty }))),
  }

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
      <div className="grid items-start gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_380px] xl:gap-x-14">
        <ul className="min-w-0 border-t border-line">
          <AnimatePresence initial={false}>
            {items.map(({ key, product, variant, qty, free, price, list }) => (
              <motion.li key={key} layout="position" exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.2 }} className="flex gap-4 border-b border-line py-5 sm:items-center sm:gap-6">
                <ProductPhoto product={{ ...product, photo: variant?.photo ?? product.photo }} bare className="size-24 shrink-0 rounded-ctl sm:size-32" sizes="128px" />
                <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-6 gap-y-2">
                  <div className="min-w-0 sm:flex-1">
                    <p className="text-sm text-soft">{product.brand}</p>
                    <Link to={`/toko/barang/${product.id}`} className="text-lg font-semibold leading-snug hover:underline">
                      {product.name}
                    </Link>
                    {variant && <p className="text-sm text-soft">{variantLabel(variant)}</p>}
                    <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
                      <span className="wide text-lg">{rupiah(price * qty)}</span>
                      {price < list && (
                        <span className="whitespace-nowrap text-sm">
                          <s className="text-soft">{rupiah(list * qty)}</s> {product.discount > 0 && <strong className="text-alert">-{product.discount}%</strong>}
                        </span>
                      )}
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
        <Slip aria-label="Ringkasan keranjang" className="lg:sticky lg:top-28">
            <p className="text-soft">Harga {count} barang</p>
            <Money value={total} className="wide text-4xl" />
            {saved > 0 && <p className="mt-2 font-semibold">Sudah hemat {rupiah(saved)} dari diskon.</p>}
            <p className="mt-2 text-soft">Voucher, alamat, dan ongkos kirim dipilih di halaman pesanan.</p>
            <Button variant="pay" className="mt-5 min-h-14! w-full text-lg max-lg:hidden" {...checkout}>
              Checkout
            </Button>
        </Slip>
      </div>
      <BuyBar>
        <p className="min-w-0 leading-tight">
          <span className="block text-sm text-soft">{count} barang</span>
          <Money value={total} className="wide text-xl" />
        </p>
        <Button variant="pay" className="ml-auto min-h-13! px-8!" {...checkout}>
          Checkout
        </Button>
      </BuyBar>
    </>
  )
}
