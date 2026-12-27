import { motion } from 'motion/react'
import clsx from 'clsx'
import { useUi } from '../store/useUi'

/* A record that turns once each time something is written down: an item on the ticket, or a payment. */
export default function Vinyl({ className }) {
  const n = useUi((s) => s.ring.n)
  return (
    <motion.span
      aria-hidden="true"
      className={clsx('vinyl block shrink-0', className)}
      initial={false}
      animate={{ rotate: n * 360 }}
      transition={{ duration: 1.1, ease: [0.2, 0.8, 0.2, 1] }}
    />
  )
}
