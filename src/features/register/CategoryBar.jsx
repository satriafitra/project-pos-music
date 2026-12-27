import { motion } from 'motion/react'
import clsx from 'clsx'
import { CATEGORIES } from '../../data/categories'

// Where each cutout sits inside its tile. Accessories have no photo, so they get the strings themselves.
const ART = {
  elektrik: '-right-3 bottom-[-8%] h-[72%]',
  akustik: '-right-1 bottom-[-4%] h-[66%]',
  bass: '-right-2 bottom-[-22%] h-[92%]',
  ampli: '-right-3 bottom-[-6%] h-[66%]',
  efek: 'right-1 bottom-[-34%] h-[110%]',
}
const TILES = [{ id: 'semua', label: 'Semua', tile: 'bg-cocoa text-cream' }, ...CATEGORIES]

export default function CategoryBar({ value, onChange }) {
  return (
    <div className="@container">
      <div
        role="group"
        aria-label="Kategori"
        className="-mx-4 flex gap-2.5 overflow-x-auto px-4 py-3 [scrollbar-width:none] lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0 lg:@4xl:grid-cols-7"
      >
      {TILES.map((c) => {
        const on = value === c.id
        return (
          <button
            key={c.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(c.id)}
            className={clsx(
              'group relative h-17 shrink-0 lg:h-14 lg:min-w-0 lg:@4xl:h-20 overflow-hidden rounded-[22px] text-left transition-transform duration-200 active:scale-[0.97] lg:h-20',
              c.id === 'semua' ? 'min-w-28 lg:col-span-2 lg:@4xl:col-span-1' : 'min-w-34 flex-1',
              c.tile,
            )}
          >
            {ART[c.id] && (
              <img
                src={`/cut/${c.id}.webp`}
                alt=""
                className={clsx('absolute w-auto max-w-none transition-transform duration-300 group-hover:-translate-x-2', on && '-translate-x-2', ART[c.id])}
              />
            )}
            {c.id === 'semua' && (
              <span aria-hidden="true" className="vinyl absolute -bottom-7 -right-5 size-18 transition-transform duration-500 group-hover:rotate-90" />
            )}
            {c.id === 'aksesori' && (
              <span aria-hidden="true" className="absolute inset-x-0 bottom-3 grid gap-1">
                {[3, 2, 2, 1].map((h, i) => (
                  <span key={i} className="block bg-amber" style={{ height: h }} />
                ))}
              </span>
            )}
            <span className="absolute left-3.5 top-2.5 text-sm font-bold">{c.label}</span>
            {on && (
              <motion.span
                layoutId="cat-frame"
                className="absolute inset-0 rounded-[22px] border-[3px] border-ink ring-3 ring-inset ring-paper"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              />
            )}
          </button>
        )
      })}
      </div>
    </div>
  )
}
