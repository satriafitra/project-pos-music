import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'motion/react'
import clsx from 'clsx'
import { pluck } from '../../lib/pluck'
import { useShop } from '../../store/useShop'

const GAUGES = [5.2, 4.3, 3.4, 2.6, 1.9, 1.4]
const GAP = 100 / 7
const LIFE = 1700
const flat = (i) => `M0 ${GAP * (i + 1)} L1000 ${GAP * (i + 1)}`

/* Six strings you can play. Passing over them only makes them move; a press also sounds them. */
export default function StrumStrings({ ring, scale = 1, className }) {
  const svg = useRef(null)
  const paths = useRef([])
  const state = useRef({ hits: [], raf: 0, lastY: null, down: false })
  const reduce = useReducedMotion()

  const draw = (now) => {
    const s = state.current
    let alive = false
    s.hits.forEach((hit, i) => {
      if (!hit) return
      const age = now - hit.at
      if (age > LIFE) {
        s.hits[i] = null
        paths.current[i]?.setAttribute('d', flat(i))
        return
      }
      alive = true
      const y = GAP * (i + 1)
      const bend = age < 0 ? 0 : Math.cos(age / (10 + (5 - i) * 3)) * GAP * hit.force * Math.exp(-age / 430)
      paths.current[i]?.setAttribute('d', `M0 ${y} Q${hit.x} ${y + bend} 1000 ${y}`)
    })
    s.raf = alive ? requestAnimationFrame(draw) : 0
  }
  const hit = (i, x, force, delay = 0) => {
    if (reduce) return
    state.current.hits[i] = { at: performance.now() + delay, x, force }
    if (!state.current.raf) state.current.raf = requestAnimationFrame(draw)
  }

  useEffect(() => {
    const s = state.current
    return () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
    }
  }, [])

  useEffect(() => {
    if (!ring?.n) return
    if (ring.strum) GAUGES.forEach((_, i) => hit(i, 500, 1.1, i * 45))
    else hit(ring.index, 500, 1.3)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ring?.n])

  const at = (e) => {
    const box = svg.current.getBoundingClientRect()
    return { x: ((e.clientX - box.left) / box.width) * 1000, y: ((e.clientY - box.top) / box.height) * 100 }
  }
  const sound = (i) => useShop.getState().settings.sound && pluck(i)
  const move = (e) => {
    const s = state.current
    const { x, y } = at(e)
    const from = s.lastY ?? y
    s.lastY = y
    GAUGES.forEach((_, i) => {
      const line = GAP * (i + 1)
      if ((from < line && y >= line) || (from > line && y <= line)) {
        hit(i, x, y > from ? 1.25 : -1.25)
        if (s.down) sound(i)
      }
    })
  }
  const press = (e) => {
    const s = state.current
    const { x, y } = at(e)
    const i = Math.max(0, Math.min(5, Math.round(y / GAP) - 1))
    s.down = true
    hit(i, x, 1.4)
    sound(i)
  }
  const release = () => {
    state.current.down = false
  }

  return (
    <svg
      ref={svg}
      aria-hidden="true"
      viewBox="0 0 1000 100"
      preserveAspectRatio="none"
      className={clsx('block touch-pan-y overflow-visible', className)}
      onPointerMove={move}
      onPointerDown={press}
      onPointerUp={release}
      onPointerLeave={() => {
        release()
        state.current.lastY = null
      }}
    >
      <rect width="1000" height="100" fill="transparent" />
      {GAUGES.map((w, i) => (
        <path
          key={w}
          ref={(el) => {
            paths.current[i] = el
          }}
          d={flat(i)}
          fill="none"
          stroke="currentColor"
          strokeWidth={w * scale}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  )
}
