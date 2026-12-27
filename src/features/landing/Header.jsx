import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { ListIcon, SpeakerHighIcon, SpeakerSlashIcon, XIcon } from '@phosphor-icons/react'
import clsx from 'clsx'
import { useShop } from '../../store/useShop'
import { LINKS, useGoTo } from './sections'
import OpenTill from './OpenTill'

function SoundButton() {
  const sound = useShop((s) => s.settings.sound)
  const updateSettings = useShop((s) => s.updateSettings)
  const Icon = sound ? SpeakerHighIcon : SpeakerSlashIcon
  const label = sound ? 'Matikan suara senar' : 'Nyalakan suara senar'
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => updateSettings({ sound: !sound })}
      className="grid size-11 shrink-0 place-items-center rounded-full transition-[background-color,scale] hover:scale-110 hover:bg-white/15 active:scale-95"
    >
      <Icon weight="bold" size={21} aria-hidden="true" />
    </button>
  )
}

function useSection() {
  const [current, setCurrent] = useState(null)
  useEffect(() => {
    const seen = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setCurrent(e.target.id)
          else setCurrent((now) => (now === e.target.id ? null : now))
        }
      },
      { rootMargin: '-45% 0px -54% 0px' },
    )
    LINKS.forEach(([id]) => seen.observe(document.getElementById(id)))
    return () => seen.disconnect()
  }, [])
  return current
}

/* Starts as part of the shop wall, then lifts off as a floating bar. The logo record plays along with the scroll. */
export default function Header() {
  const goTo = useGoTo()
  const current = useSection()
  const reduce = useReducedMotion()
  const { scrollY } = useScroll()
  const spin = useTransform(scrollY, (y) => (reduce ? 0 : y / 6))
  const [floating, setFloating] = useState(false)
  const [hover, setHover] = useState(null)
  const [open, setOpen] = useState(false)
  const bar = useRef(null)
  const lit = hover ?? current

  useEffect(() => scrollY.on('change', (y) => setFloating(y > 60)), [scrollY])
  useEffect(() => {
    if (!open) return
    const key = (e) => e.key === 'Escape' && setOpen(false)
    const away = (e) => !bar.current.contains(e.target) && setOpen(false)
    addEventListener('keydown', key)
    addEventListener('pointerdown', away)
    return () => {
      removeEventListener('keydown', key)
      removeEventListener('pointerdown', away)
    }
  }, [open])

  return (
    <header className={clsx('on-bar fixed inset-x-0 top-0 z-40 px-3 text-cream transition-[padding] duration-500 sm:px-5', floating ? 'pt-3' : 'pt-3.5')}>
      <div
        ref={bar}
        className={clsx(
          'mx-auto rounded-[32px] border transition-[max-width,background-color,border-color,box-shadow] duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)]',
          floating || open ? 'border-cream/15 bg-green shadow-lift' : 'border-transparent bg-transparent',
          floating ? 'max-w-[1010px]' : 'max-w-[1345px]',
        )}
      >
        <div className="flex items-center gap-1 p-1.5 sm:gap-2">
          <a
            href="#atas"
            onClick={(e) => goTo(e, 'atas')}
            aria-label="Senar, kembali ke atas"
            className="group wide mr-auto flex min-h-11 items-center gap-2.5 rounded-full pr-3 text-2xl sm:text-[1.7rem]"
          >
            <span className="transition-transform duration-300 group-hover:scale-110">
              <motion.span aria-hidden="true" style={{ rotate: spin }} className="vinyl block size-11" />
            </span>
            Senar
          </a>
          <nav aria-label="Bagian halaman" className="hidden lg:block" onPointerLeave={() => setHover(null)}>
            <ul className="flex">
              {LINKS.map(([id, label]) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    aria-current={current === id ? 'true' : undefined}
                    onClick={(e) => goTo(e, id)}
                    onPointerEnter={() => setHover(id)}
                    className={clsx('relative flex min-h-11 items-center px-4 font-semibold transition-colors duration-200', lit === id && 'text-coal')}
                  >
                    {lit === id && (
                      <motion.span
                        layoutId="petunjuk"
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full bg-cream"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      />
                    )}
                    <span className="relative">{label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <span className="max-lg:hidden">
            <SoundButton />
          </span>
          <OpenTill small />
          <button
            type="button"
            aria-expanded={open}
            aria-controls="menu-depan"
            aria-label={open ? 'Tutup menu' : 'Buka menu'}
            onClick={() => setOpen(!open)}
            className="grid size-11 shrink-0 place-items-center rounded-full transition-colors hover:bg-white/15 lg:hidden"
          >
            {open ? <XIcon weight="bold" size={22} aria-hidden="true" /> : <ListIcon weight="bold" size={24} aria-hidden="true" />}
          </button>
        </div>
        <AnimatePresence>
          {open && (
            <motion.nav
              id="menu-depan"
              aria-label="Menu halaman"
              className="overflow-hidden lg:hidden"
              initial={{ height: 0 }}
              animate={{ height: 'auto' }}
              exit={{ height: 0 }}
              transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
            >
              <ul className="px-5 pt-2">
                {LINKS.map(([id, label], i) => (
                  <motion.li key={id} initial={{ x: -24, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.06 + i * 0.05 }} className="border-b border-cream/20">
                    <a
                      href={`#${id}`}
                      onClick={(e) => {
                        setOpen(false)
                        goTo(e, id)
                      }}
                      className="wide flex min-h-14 items-center text-2xl"
                    >
                      {label}
                    </a>
                  </motion.li>
                ))}
              </ul>
              <div className="flex items-center justify-between px-5 py-2">
                Suara senar
                <SoundButton />
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </div>
    </header>
  )
}
