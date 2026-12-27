import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'motion/react'

const GAUGES = [3.4, 2.8, 2.2, 1.7, 1.3, 1]
const LIFE = 1100

/* Six strings that ring and settle. `trigger` plucks one string, or all six when `strum` is set. */
export default function Strings({ trigger = 0, index = 0, strum = false, gap = 7, className }) {
  const paths = useRef([])
  const reduce = useReducedMotion()
  const height = gap * 7

  useEffect(() => {
    if (!trigger || reduce) return
    const lines = paths.current
    const targets = strum ? [0, 1, 2, 3, 4, 5] : [index % 6]
    const start = performance.now()
    let raf
    const rest = () => lines.forEach((el, i) => el?.setAttribute('d', `M0 ${gap * (i + 1)} L500 ${gap * (i + 1)}`))
    const draw = (t) => {
      let alive = false
      for (const i of targets) {
        const el = lines[i]
        if (!el) continue
        const age = t - start - (strum ? i * 45 : 0)
        const y = gap * (i + 1)
        let bend = 0
        if (age >= 0 && age < LIFE) {
          alive = true
          bend = Math.sin(age / (9 + (5 - i) * 2.4)) * gap * 1.25 * Math.exp(-age / 260)
        } else if (age < 0) alive = true
        el.setAttribute('d', `M0 ${y} Q250 ${y + bend} 500 ${y}`)
      }
      if (alive) raf = requestAnimationFrame(draw)
      else rest()
    }
    raf = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(raf)
      rest()
    }
  }, [trigger, index, strum, gap, reduce])

  return (
    <svg aria-hidden="true" viewBox={`0 0 500 ${height}`} preserveAspectRatio="none" height={height} className={className}>
      {GAUGES.map((w, i) => (
        <path
          key={w}
          ref={(el) => {
            paths.current[i] = el
          }}
          d={`M0 ${gap * (i + 1)} L500 ${gap * (i + 1)}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={w}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  )
}
