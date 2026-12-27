import clsx from 'clsx'
import { rupiah } from '../../lib/format'

const uniq = (list) => [...new Set(list)]

/* Colour first, then version. A pair that is sold out stays visible, crossed out, so nobody wonders where it went. */
export default function VariantPicker({ variants, value, stockOf, onChange }) {
  const colors = uniq(variants.map((v) => v.color)).filter(Boolean)
  const versions = uniq(variants.map((v) => v.version)).filter(Boolean)
  const low = Math.min(...variants.map((v) => v.add))
  const find = (color, version) => variants.find((v) => v.color === color && v.version === version)
  // Changing colour keeps the version when that pair exists, and otherwise moves to one that is in stock.
  const pickColor = (color) => {
    const mine = variants.filter((v) => v.color === color)
    const same = find(color, value.version)
    onChange(same && stockOf(same) ? same : (mine.find(stockOf) ?? same ?? mine[0]))
  }
  return (
    <div className="space-y-5">
      {colors.length > 0 && (
        <fieldset>
          <legend className="mb-2">
            <span className="font-semibold">Pilih warna:</span> {value.color}
          </legend>
          <div className="flex flex-wrap gap-2.5">
            {colors.map((c) => {
              const on = c === value.color
              const out = !variants.some((v) => v.color === c && stockOf(v))
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={on}
                  onClick={() => pickColor(c)}
                  className={clsx('flex min-h-11 items-center gap-2.5 rounded-full border-2 py-1 pl-1.5 pr-4 font-semibold transition-colors', on ? 'border-pine bg-sunken' : 'border-line hover:border-edge')}
                >
                  <span aria-hidden="true" className="size-7 rounded-full border border-edge" style={{ background: variants.find((v) => v.color === c).hex }} />
                  <span className={clsx(out && 'text-soft line-through')}>{c}</span>
                  {out && <span className="sr-only">, habis</span>}
                </button>
              )
            })}
          </div>
        </fieldset>
      )}
      {versions.length > 0 && (
        <fieldset>
          <legend className="mb-2">
            <span className="font-semibold">Pilih versi:</span> {value.version}
          </legend>
          <div className="flex flex-wrap gap-2.5">
            {versions.map((name) => {
              const v = find(value.color, name)
              const on = name === value.version
              const out = !v || !stockOf(v)
              return (
                <button
                  key={name}
                  type="button"
                  aria-pressed={on}
                  disabled={!v}
                  onClick={() => onChange(v)}
                  className={clsx('min-h-11 rounded-ctl border-2 px-4 py-1.5 text-left font-semibold leading-tight transition-colors disabled:opacity-50', on ? 'border-pine bg-sunken' : 'border-line enabled:hover:border-edge')}
                >
                  <span className={clsx(out && 'text-soft line-through')}>{name}</span>
                  {out && <span className="sr-only">, {v ? 'habis' : 'tidak ada untuk warna ini'}</span>}
                  {v && v.add > low && <span className="slim block text-[13px] font-normal text-soft">+{rupiah(v.add - low)}</span>}
                </button>
              )
            })}
          </div>
        </fieldset>
      )}
    </div>
  )
}
