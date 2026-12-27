import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { PlusIcon } from '@phosphor-icons/react'
import clsx from 'clsx'
import { rupiah } from '../../lib/format'
import ProductPhoto from './ProductPhoto'
import { useAddToBasket } from './useBasket'

export default function ProductCard({ product, free }) {
  const box = useRef(null)
  const add = useAddToBasket()
  const out = free === 0
  return (
    <motion.li layout="position" transition={{ duration: 0.25 }} className="group relative flex flex-col rounded-[30px] bg-panel p-2.5 pb-4 shadow-soft transition-transform duration-200 hover:-translate-y-1.5">
      <div ref={box} className="relative">
        <ProductPhoto
          product={product}
          sizes="(min-width: 1280px) 260px, (min-width: 640px) 30vw, 45vw"
          className={clsx('aspect-[5/6] w-full rounded-b-[20px] rounded-t-[999px] [&_img]:group-hover:scale-105', out && 'opacity-55')}
        />
        {!out && (
          <button
            type="button"
            aria-label={`Masukkan ${product.name} ke keranjang`}
            title="Masukkan keranjang"
            onClick={() => add(product, { img: box.current.querySelector('img') })}
            className="absolute -bottom-3 right-2 z-10 grid size-11 shrink-0 place-items-center rounded-full bg-rust text-white ring-4 ring-panel transition-[background-color,rotate] duration-300 hover:rotate-90 hover:bg-sienna active:scale-90"
          >
            <PlusIcon weight="bold" size={19} aria-hidden="true" />
          </button>
        )}
      </div>
      <p className="mt-3 px-1.5 text-sm text-soft">{product.brand}</p>
      <h3 className="px-1.5 font-semibold leading-snug">
        <Link to={`/toko/barang/${product.id}`} className="after:absolute after:inset-0 after:rounded-[30px]">
          {product.name}
        </Link>
      </h3>
      <p className="mt-auto flex flex-wrap items-baseline justify-between gap-x-2 px-1.5 pt-2">
          <span className="wide text-[19px]">{rupiah(product.price)}</span>
          <span className={clsx('slim text-sm', out || free <= 2 ? 'font-semibold' : 'text-soft')}>{out ? 'Habis' : free <= 2 ? `Tinggal ${free}` : `Stok ${free}`}</span>
      </p>
    </motion.li>
  )
}
