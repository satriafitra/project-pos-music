import { useState } from 'react'
import { motion } from 'motion/react'
import clsx from 'clsx'
import { CATEGORIES } from '../../data/categories'
import { number, rupiah } from '../../lib/format'
import { HOURS } from '../../lib/reports'

const INLAYS = new Set([3, 5, 7, 9])
const GAUGES = [5, 4, 3.2, 2.4, 1.7, 1.2]
const pad = (h) => `${String(h).padStart(2, '0')}.00`

/* Hours are frets and categories are strings. Dot area is units sold. */
export default function Fretboard({ cells }) {
  const [focus, setFocus] = useState(null)
  const max = Math.max(1, ...[...cells.values()].map((c) => c.qty))
  const active = focus && (cells.get(focus) ?? null)

  return (
    <div>
      <p aria-live="polite" className="mb-3 min-h-6">
        {active ? (
          <>
            <strong>{CATEGORIES.find((c) => c.id === active.category).label}</strong>, {pad(active.hour)} sampai {pad(active.hour + 1)}: {number(active.qty)} barang,{' '}
            {rupiah(active.revenue)}
          </>
        ) : (
          <span className="text-soft">Arahkan atau ketuk titik untuk melihat jumlahnya.</span>
        )}
      </p>
      <div className="thin-scroll overflow-x-auto">
        <div className="min-w-[720px]">
          <div className="relative ml-28 rounded-r-[18px] border-l-[8px] border-[#f1ddb4] bg-[#5a2f1c]">
            <div className="grid grid-cols-12">
              {HOURS.map((h, i) => (
                <div key={h} className="relative h-72 border-r-2 border-[#d9c3a0]/45 last:border-r-0">
                  {INLAYS.has(i + 1) && <span aria-hidden="true" className="absolute left-1/2 top-1/2 size-3.5 -translate-1/2 rounded-full bg-[#f1ddb4]/35" />}
                  {i === 11 && (
                    <>
                      <span aria-hidden="true" className="absolute left-1/2 top-1/3 size-3.5 -translate-1/2 rounded-full bg-[#f1ddb4]/35" />
                      <span aria-hidden="true" className="absolute left-1/2 top-2/3 size-3.5 -translate-1/2 rounded-full bg-[#f1ddb4]/35" />
                    </>
                  )}
                </div>
              ))}
            </div>
            <div className="absolute inset-0 grid grid-rows-6">
              {CATEGORIES.map((c, row) => (
                <div key={c.id} className="relative grid grid-cols-12 items-center">
                  <span className="absolute right-full mr-4 w-24 text-right text-sm font-semibold leading-tight">{c.label}</span>
                  <span aria-hidden="true" className="absolute inset-x-0 top-1/2 -translate-y-1/2 bg-[#d9c3a0]/70" style={{ height: GAUGES[row] }} />
                  {HOURS.map((h, i) => {
                    const key = `${c.id}-${h}`
                    const cell = cells.get(key)
                    if (!cell) return <span key={h} />
                    const size = 10 + Math.sqrt(cell.qty / max) * 30
                    return (
                      <button
                        key={h}
                        type="button"
                        aria-label={`${c.label} pukul ${pad(h)}, ${cell.qty} barang, ${rupiah(cell.revenue)}`}
                        onMouseEnter={() => setFocus(key)}
                        onMouseLeave={() => setFocus(null)}
                        onFocus={() => setFocus(key)}
                        onBlur={() => setFocus(null)}
                        onClick={() => setFocus(key)}
                        className="relative grid size-11 place-items-center justify-self-center rounded-full"
                      >
                        <motion.span
                          initial={{ scale: 0 }}
                          animate={{ scale: focus === key ? 1.3 : 1 }}
                          transition={{ delay: focus === null ? 0.1 + i * 0.045 : 0, type: 'spring', stiffness: 380, damping: 22 }}
                          className={clsx('rounded-full bg-amber ring-2 ring-[#5a2f1c]', focus === key && 'outline-2 outline-offset-2 outline-cream')}
                          style={{ width: size, height: size }}
                        />
                      </button>
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
          <div className="ml-28 grid grid-cols-12 border-l-[8px] border-transparent pt-2 text-center text-sm text-soft" aria-hidden="true">
            {HOURS.map((h) => (
              <span key={h}>{pad(h)}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export function FretboardTable({ cells }) {
  return (
    <div className="thin-scroll overflow-x-auto">
      <table className="slim w-full min-w-[720px] text-sm">
        <caption className="sr-only">Barang terjual per kategori dan jam</caption>
        <thead>
          <tr className="border-b border-edge text-right">
            <th scope="col" className="py-2 text-left">Kategori</th>
            {HOURS.map((h) => (
              <th key={h} scope="col" className="px-1">{pad(h)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {CATEGORIES.map((c) => (
            <tr key={c.id} className="border-b border-line text-right">
              <th scope="row" className="py-2 text-left font-semibold">{c.label}</th>
              {HOURS.map((h) => (
                <td key={h} className="px-1">{cells.get(`${c.id}-${h}`)?.qty ?? 0}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
