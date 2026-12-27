import { useMemo, useRef } from 'react'
import { motion, useInView } from 'motion/react'
import { subDays } from 'date-fns'
import Rise from './Rise'
import Fretboard from '../charts/Fretboard'
import { buildSample } from '../../data/sample'
import { fretboard, salesBetween } from '../../lib/reports'

const hourText = (h) => `${String(h).padStart(2, '0')}.00`

export default function BusyHours() {
  const ref = useRef(null)
  const seen = useInView(ref, { once: true, margin: '-15%' })
  const { cells, busiest } = useMemo(() => {
    const now = new Date()
    const map = fretboard(salesBetween(buildSample().sales, subDays(now, 30), now))
    const perHour = new Map()
    for (const c of map.values()) perHour.set(c.hour, (perHour.get(c.hour) ?? 0) + c.qty)
    return { cells: map, busiest: [...perHour].sort((a, b) => b[1] - a[1])[0] }
  }, [])

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-16 gap-y-6">
        <div className="max-w-2xl">
          <Rise id="jam" className="text-[clamp(2.4rem,5.4vw,4.6rem)]">Jam ramai, dibaca seperti fretboard</Rise>
          <p className="mt-4 max-w-xl text-[17px] text-soft">
            Dua belas jam buka jadi dua belas fret, enam kategori jadi enam senar. Makin besar titiknya, makin banyak barang terjual.
          </p>
        </div>
        {busiest && (
          <p className="max-w-60">
            <span className="wide block text-5xl text-amber">{hourText(busiest[0])}</span>
            Jam paling ramai di data contoh: {busiest[1]} barang dalam 30 hari.
          </p>
        )}
      </div>
      <div ref={ref} className="mt-10 min-h-[22.5rem]">
        {seen && (
          <motion.div initial={{ x: '-30%', opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}>
            <Fretboard cells={cells} />
          </motion.div>
        )}
      </div>
    </>
  )
}
