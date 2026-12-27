import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { StarIcon, TicketIcon } from '@phosphor-icons/react'
import clsx from 'clsx'
import { number, rupiah, starText } from '../../lib/format'
import { cheapest, listPrice, netPrice } from '../../lib/variants'
import ProductPhoto from './ProductPhoto'
import Sticker from './Sticker'

export const CARD_GRID = 'grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 sm:gap-x-4 sm:gap-y-6 md:grid-cols-4 xl:grid-cols-6'

/* `voucher` is a running voucher this item can use, if there is one. */
export default function ProductCard({ product, free, stats, voucher }) {
  const out = free === 0
  const from = cheapest(product)
  const price = netPrice(product, from)
  const list = listPrice(product, from)
  const colors = [...new Map((product.variants ?? []).filter((v) => v.hex).map((v) => [v.hex, v])).values()]
  const ranged = product.variants?.some((v) => v.add !== from.add)

  return (
    <motion.li
      layout="position"
      transition={{ duration: 0.25 }}
      className="group relative flex flex-col rounded-[24px] bg-panel p-2 shadow-soft transition-[translate,box-shadow] duration-200 hover:-translate-y-1.5 hover:shadow-lift"
    >
      <div className="relative">
        <ProductPhoto
          product={product}
          sizes="(min-width: 1280px) 220px, (min-width: 640px) 30vw, 45vw"
          className={clsx('aspect-square w-full rounded-[18px] [&_img]:group-hover:scale-107', out && 'opacity-55')}
        />
        <Sticker value={product.discount} className="-left-3.5 -top-3.5" />
        {(out || free <= 2) && (
          <span className={clsx('absolute bottom-2 left-2 rounded-full px-2.5 py-0.5 text-[13px] font-semibold', out ? 'bg-coal text-cream' : 'bg-amber text-coal')}>{out ? 'Habis' : `Tinggal ${free}`}</span>
        )}
      </div>
      <div className="flex flex-1 flex-col px-1.5 pb-2 pt-3">
        <h3 className="leading-snug">
          <Link to={`/toko/barang/${product.id}`} className="line-clamp-2 after:absolute after:inset-0 after:rounded-[24px]">
            {product.name}
          </Link>
        </h3>
        <p className="mt-1.5">
          <span className="wide block whitespace-nowrap text-[17px] text-alert sm:text-[19px]">
            {ranged && <span className="slim mr-1 font-sans text-[13px] text-soft max-sm:sr-only">mulai</span>}
            {rupiah(price)}
          </span>
          {price < list && (
            <span className="block text-[13px] text-soft">
              <span className="sr-only">Harga sebelum diskon </span>
              <s>{rupiah(list)}</s>
            </span>
          )}
        </p>
        {voucher && !out && (
          <p className="slim mt-1.5 flex items-center gap-1.5 text-[13px] font-semibold">
            <TicketIcon weight="fill" size={16} aria-hidden="true" className="shrink-0 text-rust" />
            <span className="truncate">Bisa pakai {voucher.code}</span>
          </p>
        )}
        <div className="mt-auto pt-2 text-[13px]">
          <p className="flex flex-wrap items-center gap-x-1.5">
            {stats.count > 0 ? (
              <span className="inline-flex items-center gap-1 font-semibold">
                <StarIcon weight="fill" size={15} aria-hidden="true" className="text-amber" />
                <span className="sr-only">Rating </span>
                {starText(stats.stars)}
              </span>
            ) : (
              <span className="text-soft">Belum ada ulasan</span>
            )}
            {stats.sold > 0 && <span className="border-l border-edge pl-1.5 text-soft">{number(stats.sold)} terjual</span>}
          </p>
          <p className="mt-1 flex items-center justify-between gap-2 text-soft">
            <span className="truncate">{product.brand}</span>
            {colors.length > 1 && (
              <span className="flex shrink-0 -space-x-1">
                <span className="sr-only">{colors.length} warna</span>
                {colors.map((v) => (
                  <span key={v.id} aria-hidden="true" className="size-4 rounded-full border border-edge ring-2 ring-panel" style={{ background: v.hex }} />
                ))}
              </span>
            )}
          </p>
        </div>
      </div>
    </motion.li>
  )
}
