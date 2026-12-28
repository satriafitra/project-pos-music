import { AnimatePresence, motion } from 'motion/react'
import { XIcon } from '@phosphor-icons/react'
import clsx from 'clsx'
import { useUi } from '../store/useUi'

export function Flights() {
  const flights = useUi((s) => s.flights)
  const land = useUi((s) => s.land)
  return flights.map((f) => (
    <motion.img
      key={f.id}
      src={f.src}
      alt=""
      width={f.from.width}
      height={f.from.height}
      className="pointer-events-none fixed left-0 top-0 z-50 rounded-ctl object-cover"
      style={{ width: f.from.width, height: f.from.height, transformOrigin: '0 0' }}
      initial={{ x: f.from.left, y: f.from.top, scale: 1, opacity: 0.95 }}
      animate={{
        x: f.to.left,
        y: [f.from.top, Math.min(f.from.top, f.to.top) - 30, f.to.top],
        scale: 44 / f.from.width,
        opacity: [0.95, 0.95, 0.2],
      }}
      transition={{ duration: 0.5, ease: [0.4, 0, 0.3, 1] }}
      onAnimationComplete={() => land(f.id)}
    />
  ))
}

export function Toasts({ className = 'bottom-24' }) {
  const toasts = useUi((s) => s.toasts)
  const dismiss = useUi((s) => s.dismiss)
  return (
    <div
      role="status"
      className={clsx('on-bar pointer-events-none fixed inset-x-3 z-50 flex flex-col items-center gap-2 lg:bottom-6', className)}
    >
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            className="pointer-events-auto flex max-w-lg items-center gap-2 rounded-ctl bg-bar py-1 pl-4 pr-1 text-on-bar shadow-lift ring-1 ring-on-bar/20"
          >
            <span className="py-2">{t.text}</span>
            {t.action && (
              <button
                type="button"
                className="min-h-11 shrink-0 rounded-ctl px-3 font-semibold text-surf hover:bg-white/10"
                onClick={() => {
                  t.action.run()
                  dismiss(t.id)
                }}
              >
                {t.action.label}
              </button>
            )}
            <button
              type="button"
              aria-label="Tutup pemberitahuan"
              className="grid size-11 shrink-0 place-items-center rounded-ctl hover:bg-white/10"
              onClick={() => dismiss(t.id)}
            >
              <XIcon weight="bold" size={16} aria-hidden="true" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
