import { useEffect, useRef, useState } from 'react'
import { animate, motion, useReducedMotion } from 'motion/react'
import clsx from 'clsx'
import Money from '../../components/Money'
import { SAMPLE_PRODUCTS } from '../../data/sample'
import { rupiah } from '../../lib/format'
import { cartTotals } from '../../lib/pricing'
import { useUi } from '../../store/useUi'

const GUITAR = SAMPLE_PRODUCTS.find((p) => p.id === 'p12')
const percent = (n) => `${n}%`
// Same order as cartTotals: discount, tax, trade-in, then the deposit. DP starts at 20 because the till refuses less.
const PEDALS = [
  { id: 'disc', name: 'Potongan', min: 5, max: 50, step: 5, start: 10, show: percent, body: 'bg-rust text-white', deep: '#7c2f0e', tilt: '-1.6deg' },
  { id: 'tax', name: 'PPN', min: 10, max: 12, step: 1, start: 11, show: percent, body: 'bg-green text-cream', deep: '#081a0e', tilt: '1.2deg' },
  { id: 'trade', name: 'Tukar tambah', min: 1, max: 10, step: 1, start: 3, show: (n) => `${n} jt`, body: 'bg-cream text-coal', deep: '#b99f76', tilt: '-0.9deg' },
  { id: 'dp', name: 'DP', min: 20, max: 80, step: 10, start: 30, show: percent, body: 'bg-sienna text-white', deep: '#4f1507', tilt: '1.8deg' },
]

function Knob({ pedal, value, onTurn }) {
  const turn = -135 + ((value - pedal.min) / (pedal.max - pedal.min)) * 270
  return (
    <span className="group/knob relative mx-auto block size-[72px]">
      <input
        type="range"
        aria-label={`Besar ${pedal.name}`}
        aria-valuetext={pedal.show(value)}
        min={pedal.min}
        max={pedal.max}
        step={pedal.step}
        value={value}
        onChange={(e) => onTurn(Number(e.target.value))}
        className="peer absolute inset-0 z-10 size-full cursor-ew-resize opacity-0"
      />
      <span
        aria-hidden="true"
        className="absolute inset-0 rounded-full bg-[repeating-conic-gradient(from_225deg,currentColor_0_2deg,transparent_2deg_27deg)] opacity-60 [mask:conic-gradient(from_224deg,#000_273deg,transparent_273deg),radial-gradient(circle,transparent_60%,#000_61%)] [mask-composite:intersect]"
      />
      <span
        aria-hidden="true"
        className="absolute inset-[11px] rounded-full bg-coal shadow-[0_4px_6px_rgb(20_10_4/0.5),inset_0_1px_1px_rgb(255_244_224/0.35)] transition-[rotate,scale] duration-200 ease-out peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-current group-hover/knob:scale-108"
        style={{ rotate: `${turn}deg` }}
      >
        <span className="absolute left-1/2 top-1 h-4 w-[3px] -translate-x-1/2 rounded-full bg-cream" />
      </span>
    </span>
  )
}

function Pedal({ pedal, on, value, onStomp, onTurn }) {
  return (
    <div
      className={clsx('press flex flex-col rounded-[20px] p-3.5 [--rise:9px]! sm:p-4 lg:rotate-(--tilt) lg:hover:rotate-0', pedal.body)}
      style={{ '--deep': pedal.deep, '--tilt': pedal.tilt, transitionProperty: 'translate, box-shadow, rotate' }}
    >
      <p className="flex items-center justify-between gap-2">
        <span className="wide text-[1.7rem]">{pedal.show(value)}</span>
        <span
          aria-hidden="true"
          className={clsx(
            'size-4 shrink-0 rounded-full border-2 border-coal/50 transition-[background-color,box-shadow] duration-150',
            on ? 'bg-[#ffd27a] shadow-[0_0_14px_4px_rgb(255_210_122/0.75)]' : 'bg-coal/70',
          )}
        />
      </p>
      <div className="py-3">
        <Knob pedal={pedal} value={value} onTurn={onTurn} />
      </div>
      <p id={`pedal-${pedal.id}`} className="pb-2.5 text-center font-semibold leading-tight">
        {pedal.name}
      </p>
      <button
        type="button"
        aria-pressed={on}
        aria-labelledby={`pedal-${pedal.id}`}
        onClick={onStomp}
        className="group/foot rounded-[12px] bg-coal p-2 text-[#dcc9b2] transition-colors hover:bg-[#3a261a]"
      >
        <span className="grid h-14 place-items-center rounded-[7px] bg-[repeating-linear-gradient(#4a382c_0_3px,#2f2119_3px_7px)] transition-transform duration-100 group-active/foot:scale-[0.94] lg:h-16">
          <span className="rounded-full bg-coal px-3 py-0.5 text-sm font-semibold">{on ? 'Nyala' : 'Injak'}</span>
        </span>
      </button>
    </div>
  )
}

// Patch cables: they leave one pedal, sag below the board, and climb into the next one.
const CABLE = 'M-420 30 C-200 30 -160 128 -60 112 S20 45 60 45 M190 45 C245 45 215 122 262 122 S285 45 330 45 M440 45 C495 45 465 116 512 116 S535 45 580 45 M690 45 C745 45 715 124 762 124 S785 45 830 45 M940 45 C1020 45 1000 84 1170 60'

export default function Pedals() {
  const ringString = useUi((s) => s.ringString)
  const reduce = useReducedMotion()
  const amp = useRef(null)
  const [on, setOn] = useState({ disc: true, tax: false, trade: false, dp: false })
  const [set, setSet] = useState(Object.fromEntries(PEDALS.map((p) => [p.id, p.start])))
  const [stomps, setStomps] = useState(0)
  const totals = cartTotals(
    {
      lines: [{ price: GUITAR.price, qty: 1 }],
      discount: on.disc ? { type: 'pct', value: set.disc } : null,
      tradeIn: on.trade ? { value: set.trade * 1_000_000 } : null,
    },
    { ppn: set.tax, priceIncludesTax: !on.tax },
  )
  const now = on.dp ? Math.round((totals.due * set.dp) / 100) : totals.due
  const rows = [
    ['Harga', rupiah(GUITAR.price)],
    on.disc && [`Potongan ${set.disc}%`, `-${rupiah(totals.cartDiscount)}`],
    on.tax && [`PPN ${set.tax}%`, `+${rupiah(totals.tax)}`],
    on.trade && ['Gitar lama', `-${rupiah(totals.tradeIn)}`],
    on.dp && ['Sisa saat diambil', rupiah(totals.due - now)],
  ].filter(Boolean)

  useEffect(() => {
    if (!stomps || reduce) return
    const run = animate(amp.current, { x: [0, -5, 4, -2, 0], rotate: [0, -0.5, 0.4, 0] }, { duration: 0.35 })
    return () => run.complete()
  }, [stomps, reduce])

  return (
    <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,8fr)_minmax(0,5fr)] lg:gap-16">
      <div className="relative" role="group" aria-label="Pedal penghitung nota">
        <svg aria-hidden="true" viewBox="0 0 1000 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible max-lg:hidden">
          <path d={CABLE} fill="none" stroke="#2a1a11" strokeWidth="9" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          {stomps > 0 && !reduce && (
            <motion.path
              key={stomps}
              d={CABLE}
              fill="none"
              stroke="#fff4e0"
              strokeWidth="4"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              initial={{ pathLength: 0.07, pathOffset: 0, opacity: 1 }}
              animate={{ pathOffset: 0.93, opacity: [1, 1, 0] }}
              transition={{ duration: 0.7, ease: 'easeIn' }}
            />
          )}
        </svg>
        <div className="relative grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4 lg:gap-x-9">
          {PEDALS.map((p, i) => (
            <Pedal
              key={p.id}
              pedal={p}
              on={on[p.id]}
              value={set[p.id]}
              onStomp={() => {
                ringString(i + 1)
                setStomps((n) => n + 1)
                setOn({ ...on, [p.id]: !on[p.id] })
              }}
              onTurn={(v) => {
                setSet({ ...set, [p.id]: v })
                if (!on[p.id]) setOn({ ...on, [p.id]: true })
              }}
            />
          ))}
        </div>
      </div>

      <section ref={amp} aria-label="Hasil hitungan" className="relative rounded-[26px] bg-cocoa p-3.5 text-cream shadow-lift">
        <span aria-hidden="true" className="absolute -top-4 left-1/2 h-8 w-32 -translate-x-1/2 rounded-t-[16px] border-[7px] border-b-0 border-coal" />
        <div className="relative flex items-center justify-between gap-4 rounded-t-[16px] bg-cream px-5 py-3.5 text-coal">
          <span className="font-semibold">{GUITAR.name}</span>
          <img src="/landing/gitar-jazzmaster-s.webp" alt="" width="190" height="560" loading="lazy" className="-my-8 h-24 w-auto rotate-[62deg]" />
        </div>
        <div className="relative bg-coal px-5 pb-5 pt-4">
          <dl className="min-h-[8.6rem] space-y-1">
            {rows.map(([label, value]) => (
              <motion.div key={label.split(' ')[0]} className="flex justify-between gap-4" initial={{ x: 18, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.25 }}>
                <dt className="text-[#dcc9b2]">{label}</dt>
                <dd>{value}</dd>
              </motion.div>
            ))}
          </dl>
          <p className="mt-3 border-t border-cream/25 pt-3">{on.dp ? 'DP dibayar sekarang' : 'Dibayar sekarang'}</p>
          <p aria-live="polite">
            <Money value={now} className="wide text-[clamp(2rem,3.3vw,2.9rem)]" />
          </p>
        </div>
        <div aria-hidden="true" className="flex h-14 items-center rounded-b-[16px] bg-[repeating-linear-gradient(45deg,#c79a5b_0_2px,#8f6534_2px_4px,#5e3f1f_4px_6px)] px-5">
          <span className="wide rounded-[6px] bg-coal px-3 py-0.5 text-lg text-cream">Senar</span>
        </div>
      </section>
    </div>
  )
}
