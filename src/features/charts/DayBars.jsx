import { useState } from 'react'
import { motion } from 'motion/react'
import clsx from 'clsx'
import { formatDate, rupiah, shortRupiah } from '../../lib/format'

function niceMax(v) {
  if (v <= 0) return 1
  const mag = 10 ** Math.floor(Math.log10(v))
  return [1, 2, 2.5, 5, 10].map((m) => m * mag).find((m) => m >= v)
}

export default function DayBars({ data, height = 200 }) {
  const [focus, setFocus] = useState(null)
  const top = niceMax(Math.max(...data.map((d) => d.value)))
  const shown = data[focus] ?? data[data.length - 1]
  const step = Math.ceil(data.length / 7)

  return (
    <div>
      <p aria-live="polite" className="mb-4">
        <span className="text-soft">{formatDate(shown.date, 'EEEE, d MMM')}</span> <strong>{rupiah(shown.value)}</strong>
      </p>
      <div className="relative" style={{ height }}>
        {[1, 0.5].map((f) => (
          <div key={f} aria-hidden="true" className="absolute inset-x-0 border-t border-line" style={{ bottom: `${f * 100}%` }}>
            <span className="slim absolute right-0 top-0.5 text-[13px] text-soft">{shortRupiah(top * f)}</span>
          </div>
        ))}
        <ul className="absolute inset-0 mr-14 flex items-end border-b border-edge" onMouseLeave={() => setFocus(null)}>
          {data.map((d, i) => (
            <li key={d.date.toISOString()} className="h-full flex-1">
              <button
                type="button"
                aria-label={`${formatDate(d.date, 'd MMMM')}: ${rupiah(d.value)}`}
                onMouseEnter={() => setFocus(i)}
                onFocus={() => setFocus(i)}
                onBlur={() => setFocus(null)}
                onClick={() => setFocus(i)}
                className="flex size-full items-end justify-center px-px"
              >
                <motion.span
                  initial={{ scaleY: 0 }}
                  animate={{ scaleY: 1 }}
                  transition={{ duration: 0.4, delay: Math.min(i * 0.02, 0.4), ease: [0.2, 0.8, 0.2, 1] }}
                  className={clsx('w-full max-w-6 origin-bottom rounded-t-[4px] bg-pine transition-opacity', focus != null && focus !== i && 'opacity-45')}
                  style={{ height: `${(d.value / top) * 100}%`, minHeight: d.value > 0 ? 2 : 0 }}
                />
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div aria-hidden="true" className="slim mr-14 mt-2 flex text-[13px] text-soft">
        {data.map((d, i) => (
          <span key={i} className="flex-1 text-center">
            <span className="whitespace-nowrap">{(data.length - 1 - i) % step === 0 ? formatDate(d.date, 'd/M') : ''}</span>
          </span>
        ))}
      </div>
    </div>
  )
}

export function RankBars({ rows, format = rupiah }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  return (
    <ul className="space-y-3">
      {rows.map((r, i) => (
        <li key={r.key}>
          <div className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 truncate">{r.label}</span>
            <span className="shrink-0 font-semibold">{format(r.value)}</span>
          </div>
          <div className="mt-1 h-2.5">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.45, delay: i * 0.05, ease: [0.2, 0.8, 0.2, 1] }}
              className="h-full min-w-0.5 origin-left rounded-r-[4px] bg-pine"
              style={{ width: `${(Math.max(0, r.value) / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}
