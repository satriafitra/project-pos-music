import { useMemo } from 'react'
import { motion } from 'motion/react'
import { endOfDay, startOfDay } from 'date-fns'
import Money from '../../components/Money'
import { formatDate } from '../../lib/format'
import { revenueOf, salesBetween } from '../../lib/reports'
import { useShop } from '../../store/useShop'

const EASE = [0.2, 0.8, 0.2, 1]
const greet = (h) => (h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam')

export default function Greeting() {
  const sales = useShop((s) => s.sales)
  const cashier = useShop((s) => s.shift?.cashier)
  const now = new Date()
  const today = useMemo(() => salesBetween(sales, startOfDay(new Date()), endOfDay(new Date())), [sales])
  return (
    <section aria-label="Penjualan hari ini" className="relative overflow-hidden rounded-panel bg-green px-5 py-5 text-cream sm:px-7 sm:py-6">
      <motion.div
        aria-hidden="true"
        className="rings absolute inset-y-0 right-0 w-full origin-right [--at:82%_115%] [--u:22px] sm:[--u:38px]"
        initial={{ scale: 0.5 }}
        animate={{ scale: 1 }}
        transition={{ duration: 0.7, ease: EASE }}
      />
      <motion.img
        src="/cut/tele-52-s.webp"
        alt=""
        width="900"
        height="299"
        className="absolute -right-16 top-1/2 hidden w-[min(62%,560px)] max-w-none drop-shadow-[0_12px_10px_rgb(20_10_4/0.45)] md:block"
        initial={{ x: 120, y: '-50%', rotate: -10 }}
        animate={{ x: 0, y: '-50%', rotate: -10 }}
        transition={{ duration: 0.8, ease: EASE }}
      />
      <div className="relative max-w-[62%] sm:max-w-[48%]">
        <p className="wide text-[clamp(1.4rem,1rem+1.5vw,2.1rem)]">
          {greet(now.getHours())}
          {cashier && cashier !== 'Kasir' ? `, ${cashier}` : ''}
        </p>
        <p className="mt-1 text-on-bar-soft">{formatDate(now, 'EEEE, d MMMM')}</p>
        <p className="mt-3">
          <Money value={revenueOf(today)} className="text-lg font-bold" />{' '}
          <span className="block text-on-bar-soft xl:inline">dari {today.length} nota hari ini</span>
        </p>
      </div>
    </section>
  )
}
