import { useEffect, useRef, useState } from 'react'
import { animate, useReducedMotion } from 'motion/react'
import { rupiah } from '../lib/format'

export default function Money({ value, format = rupiah, className }) {
  const ref = useRef(null)
  const shown = useRef(value)
  const [initial] = useState(value)
  const reduce = useReducedMotion()

  useEffect(() => {
    if (shown.current === value) return
    if (reduce) {
      shown.current = value
      ref.current.textContent = format(value)
      return
    }
    const run = animate(shown.current, value, {
      duration: 0.45,
      ease: [0.2, 0.8, 0.2, 1],
      onUpdate: (v) => {
        shown.current = v
        if (ref.current) ref.current.textContent = format(v)
      },
    })
    return () => run.stop()
  }, [value, format, reduce])

  return (
    <span className={className}>
      <span className="sr-only">{format(value)}</span>
      <span ref={ref} aria-hidden="true">
        {format(initial)}
      </span>
    </span>
  )
}
