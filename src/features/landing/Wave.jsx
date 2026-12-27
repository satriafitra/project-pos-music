import { useRef } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import clsx from 'clsx'

const W = 1440
const H = 200
const STEPS = 48

function ribbon(top, phase) {
  let d = ''
  for (let i = 0; i <= STEPS; i++) {
    const t = (i / STEPS) * Math.PI * 2
    const y = top + 26 * Math.sin(t * 1.1 + phase) + 9 * Math.sin(t * 2.3 - phase * 1.4)
    d += `${i ? 'L' : 'M'}${((i / STEPS) * W).toFixed(1)} ${y.toFixed(1)} `
  }
  return `${d}L${W} ${H + 8} L0 ${H + 8}Z`
}

function Ribbon({ progress, top, fill, still }) {
  const d = useTransform(progress, (p) => ribbon(top, still ? 0.6 : 0.6 + p * 3.2))
  return <motion.path d={d} style={{ fill }} />
}

/* The seventies stripes, flowing. Ends one section and pours into the next one's colour as you scroll. */
export default function Wave({ to, stripes, className }) {
  const ref = useRef(null)
  const still = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  return (
    <div ref={ref} aria-hidden="true" className={clsx('pointer-events-none relative -mb-0.5 h-[clamp(96px,13vw,200px)]', className)}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="block size-full overflow-visible">
        {[...stripes, to].map((fill, i) => (
          <Ribbon key={fill} progress={scrollYProgress} top={42 + i * 28} fill={fill} still={still} />
        ))}
      </svg>
    </div>
  )
}
