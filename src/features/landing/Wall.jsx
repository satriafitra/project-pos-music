import { useEffect, useRef, useState } from 'react'
import { animate, AnimatePresence, motion, useMotionValue, useReducedMotion } from 'motion/react'
import clsx from 'clsx'
import Money from '../../components/Money'
import { SAMPLE_PRODUCTS } from '../../data/sample'
import { rupiah } from '../../lib/format'
import { cartTotals } from '../../lib/pricing'
import { useUi } from '../../store/useUi'

// Every second guitar hangs lower, so each body sits beside its neighbour's neck.
const WALL = [
  { id: 'p13', short: 'Telecaster 52', img: 'tele-52', w: 366, low: false },
  { id: 'p12', short: 'Jazzmaster', img: 'jazzmaster', w: 373, low: true, serial: 'CTH-24-1207' },
  { id: 'p21', short: 'Gitar klasik', img: 'klasik', w: 413, low: false },
  { id: 'p22', short: 'Talman', img: 'talman', w: 421, low: true },
].map((g) => {
  const product = SAMPLE_PRODUCTS.find((p) => p.id === g.id)
  return { ...g, product, serial: g.serial ?? product.serials[0] }
})
const SETTINGS = { ppn: 11, priceIncludesTax: true }
const EASE = [0.2, 0.8, 0.2, 1]
const million = (n) => `${(n / 1_000_000).toLocaleString('id-ID')} jt`

function Guitar({ guitar, index, sold, onPick }) {
  const { product, short, img, w, low } = guitar
  const picture = useRef(null)
  const reduce = useReducedMotion()
  const rotate = useMotionValue(0)
  // Hangs from its cord: a push makes it swing and settle by itself.
  const push = (velocity, delay = 0) => {
    if (!reduce) animate(rotate, 0, { type: 'spring', stiffness: 60, damping: 2.8, velocity, delay })
  }
  useEffect(() => {
    push(index % 2 ? 46 : -46, 0.35 + index * 0.09)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <motion.button
      type="button"
      aria-pressed={sold}
      aria-label={`${product.name}, ${rupiah(product.price)}`}
      onClick={() => {
        push(index % 2 ? 40 : -40)
        onPick(picture.current)
      }}
      onPointerEnter={(e) => {
        const box = e.currentTarget.getBoundingClientRect()
        push(e.clientX < box.left + box.width / 2 ? -52 : 52)
      }}
      className="group pointer-events-none absolute top-0 origin-top hover:z-10 focus-visible:z-10"
      style={{
        width: `calc(var(--h) * ${w / 1100})`,
        height: `calc(var(--h) * ${low ? 1.49 : 1.03})`,
        left: `calc(var(--h) * ${0.19 + index * 0.24 - w / 2200})`,
        rotate,
      }}
      initial={{ y: '-112%' }}
      animate={{ y: 0 }}
      transition={{ type: 'spring', stiffness: 120, damping: 15, delay: index * 0.09 }}
    >
      <span
        aria-hidden="true"
        className="absolute left-1/2 top-0 w-[3px] -translate-x-1/2 bg-coal/70"
        style={{ height: `calc(var(--h) * ${low ? 0.51 : 0.05})` }}
      />
      <img
        ref={picture}
        src={`/landing/gitar-${img}.webp`}
        srcSet={`/landing/gitar-${img}-s.webp ${Math.round(w * 0.509)}w, /landing/gitar-${img}.webp ${w}w`}
        sizes="(min-width: 1024px) 190px, 130px"
        width={w}
        height="1100"
        alt=""
        fetchPriority="high"
        className={clsx(
          'absolute inset-x-0 bottom-0 h-(--h) w-full transition-[filter,scale] duration-300 origin-top',
          sold ? '[filter:brightness(0)_opacity(0.26)]' : 'drop-shadow-[10px_16px_9px_rgb(16_30_14/0.45)] group-hover:scale-[1.035]',
        )}
      />
      <span
        className="slim absolute left-1/2 z-10 -translate-x-1/2 -rotate-6 whitespace-nowrap rounded-[6px] bg-cream px-2 py-0.5 text-center text-[13px] font-bold leading-snug text-coal shadow-soft transition-[rotate,scale] duration-200 group-hover:rotate-2 group-hover:scale-115 lg:text-[15px]"
        style={{ top: `calc(var(--h) * ${low ? 0.16 : 0.24})` }}
      >
        <span className="grid grid-rows-[0fr] transition-[grid-template-rows] duration-200 group-hover:grid-rows-[1fr] group-focus-visible:grid-rows-[1fr]">
          <span className="w-0 min-w-full overflow-hidden whitespace-normal font-medium group-hover:w-auto group-focus-visible:w-auto">{short}</span>
        </span>
        {sold ? 'Di nota' : million(product.price)}
      </span>
      {/* The two parts you can press: the neck, and the body. The empty corners belong to the neighbours. */}
      <span aria-hidden="true" className="pointer-events-auto absolute inset-y-0 left-1/2 min-w-11 w-[26%] -translate-x-1/2" />
      <span aria-hidden="true" className="pointer-events-auto absolute inset-x-0 bottom-0 h-[calc(var(--h)*0.5)]" />
    </motion.button>
  )
}

export default function Wall() {
  const ringString = useUi((s) => s.ringString)
  const fly = useUi((s) => s.fly)
  const [picked, setPicked] = useState([])
  const lines = picked.map((id) => {
    const g = WALL.find((x) => x.id === id)
    return { key: id, name: g.product.name, serial: g.serial, price: g.product.price, qty: 1 }
  })
  const totals = cartTotals({ lines }, SETTINGS)
  const toggle = (id, index, picture) => {
    ringString(index + 1)
    if (!picked.includes(id)) fly(picture)
    setPicked((now) => (now.includes(id) ? now.filter((x) => x !== id) : [...now, id]))
  }

  return (
    <div className="relative mx-auto w-fit sm:flex sm:items-start sm:gap-8 [--h:min(82vw,310px)] sm:[--h:400px] lg:[--h:clamp(300px,min(53vh,31vw),460px)]">
      <motion.span
        aria-hidden="true"
        className="absolute left-[calc(var(--h)*0.55)] top-[calc(var(--h)*0.78)] size-[calc(var(--h)*2.3)] rounded-full bg-[radial-gradient(circle_closest-side,#6b8f5d_42%,#5f8453_42.2%_61%,#577a4c_61.2%_80%,#527549_80.2%_99.6%,transparent)]"
        initial={{ x: '-50%', y: '-50%', scale: 0.2 }}
        animate={{ x: '-50%', y: '-50%', scale: 1 }}
        transition={{ duration: 1.1, ease: EASE }}
      />
      <span aria-hidden="true" className="absolute -left-[50vw] -right-[50vw] top-0 h-3.5 bg-cocoa shadow-[0_5px_8px_rgb(16_30_14/0.35)]" />
      <div role="group" aria-label="Gitar di dinding toko" className="on-bar relative mt-2 h-[calc(var(--h)*1.5)] w-[calc(var(--h)*1.1)] shrink-0">
        {WALL.map((g, i) => (
          <Guitar key={g.id} guitar={g} index={i} sold={picked.includes(g.id)} onPick={(picture) => toggle(g.id, i, picture)} />
        ))}
      </div>

      <div className="relative mx-auto w-full max-sm:mt-6 sm:w-[clamp(200px,18vw,270px)]">
        <span aria-hidden="true" className="absolute left-1/2 top-0 z-10 h-8 w-16 -translate-x-1/2 rounded-b-[10px] bg-amber shadow-soft max-sm:hidden" />
        <motion.section
          aria-label="Nota contoh"
          className="receipt relative origin-top px-5 pb-7 pt-5 sm:pt-12"
          initial={{ y: -90, rotate: 0 }}
          animate={{ y: 0, rotate: picked.length % 2 ? [0, -2.2, 1.2, 0] : [0, 2.2, -1.2, 0] }}
          transition={{ y: { type: 'spring', stiffness: 150, damping: 16, delay: 0.25 }, rotate: { duration: 0.55, ease: 'easeOut' } }}
        >
          <span data-cart-target aria-hidden="true" className="absolute left-6 top-16 size-10" />
          <p className="wide text-center text-xl">Nota contoh</p>
          <ul aria-live="polite" className="mt-3 border-y border-dashed border-[#94775c] py-1">
            <AnimatePresence initial={false}>
              {lines.length === 0 && (
                <motion.li key="kosong" exit={{ opacity: 0, height: 0 }} className="overflow-hidden text-[#5a4638]">
                  <span className="block py-2">Ketuk gitar di dinding. Nomor seri dan harganya tercatat di sini.</span>
                </motion.li>
              )}
              {lines.map((l) => (
                <motion.li
                  key={l.key}
                  className="overflow-hidden"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.32, ease: EASE }}
                >
                  <span className="block py-1.5 leading-snug">
                    <span className="block font-semibold">{l.name}</span>
                    <span className="flex justify-between gap-2">
                      <span className="slim text-sm text-[#5a4638]">SN {l.serial}</span>
                      {rupiah(l.price)}
                    </span>
                  </span>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          <p className="mt-3 flex justify-between text-sm text-[#5a4638]">
            Termasuk PPN 11%
            <span>{rupiah(totals.tax)}</span>
          </p>
          <p className="mt-1">Total</p>
          <Money value={totals.total} className="wide block text-[1.7rem] lg:text-[clamp(1.4rem,2vw,1.9rem)]" />
        </motion.section>
      </div>
    </div>
  )
}
