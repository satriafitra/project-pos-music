import { NavLink } from 'react-router-dom'
import { motion } from 'motion/react'
import { CaretDoubleLeftIcon, CaretDoubleRightIcon, SignOutIcon } from '@phosphor-icons/react'
import clsx from 'clsx'
import Vinyl from './Vinyl'
import { formatDate } from '../lib/format'
import { roleLabel } from '../lib/access'
import { useShop } from '../store/useShop'

const SPRING = { type: 'spring', stiffness: 420, damping: 34 }

/* The open page's tab is cut from the page itself: same colour, with two hollow corners where it meets the edge. */
function ActiveTab() {
  return (
    <motion.span
      layoutId="side-tab"
      transition={SPRING}
      aria-hidden="true"
      className="absolute inset-0 rounded-l-[26px] bg-paper before:absolute before:-top-5 before:right-0 before:size-5 before:bg-[radial-gradient(circle_at_0_0,transparent_19.5px,var(--paper)_20px)] after:absolute after:-bottom-5 after:right-0 after:size-5 after:bg-[radial-gradient(circle_at_0_100%,transparent_19.5px,var(--paper)_20px)]"
    />
  )
}

export default function Sidebar({ account, home, groups, quick, onExit }) {
  const shift = useShop((s) => s.shift)
  const narrow = useShop((s) => s.settings.sidebar === 'narrow')
  const update = useShop((s) => s.updateSettings)
  // Below xl there is only room for the narrow rail, so `wide` styles start at xl and only when the person wants them.
  const wide = !narrow
  const Toggle = wide ? CaretDoubleLeftIcon : CaretDoubleRightIcon

  return (
    <motion.aside
      layoutRoot
      className={clsx(
        'on-bar sticky top-0 z-30 hidden h-dvh shrink-0 flex-col overflow-hidden bg-bar text-on-bar transition-[width] duration-300 lg:flex',
        wide ? 'w-24 xl:w-64' : 'w-24',
      )}
    >
      <NavLink to={home} aria-label="Senar" className={clsx('flex h-20 shrink-0 shorter:h-16 items-center gap-3 px-6', wide ? 'justify-center xl:justify-start' : 'justify-center')}>
        <Vinyl className="size-11" />
        <span className={clsx('wide text-[27px]', wide ? 'sr-only xl:not-sr-only' : 'sr-only')}>Senar</span>
      </NavLink>

      <nav aria-label="Utama" className="min-h-0 flex-1 overflow-y-auto pb-5 pl-3 short:pt-4 [scrollbar-width:none]">
        {groups.map((g) => (
          <div key={g.label} className="tight:pt-1.5">
            <p className={clsx('pb-1 pt-3.5 text-[13px] text-on-bar-soft tight:sr-only', wide ? 'max-xl:pr-3 max-xl:text-center xl:px-4' : 'pr-3 text-center')}>{g.label}</p>
            <ul>
              {g.items.map((it) => (
                <li key={it.to}>
                  <NavLink
                    to={it.to}
                    className={({ isActive }) =>
                      clsx(
                        'group relative flex items-center',
                        wide
                          ? 'h-15 flex-col justify-center gap-0.5 pr-3 text-[12px] max-xl:tight:h-12 xl:shorter:h-10 xl:h-11 xl:flex-row xl:justify-start xl:gap-3 xl:px-2 xl:text-[15px]'
                          : 'h-15 flex-col justify-center gap-0.5 pr-3 text-[12px] tight:h-12',
                        isActive ? 'font-bold text-ink' : 'font-medium text-on-bar-soft hover:text-white',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && <ActiveTab />}
                        <span
                          className={clsx(
                            'relative grid size-8 shrink-0 place-items-center rounded-full transition-colors',
                            isActive ? 'bg-rust text-white' : 'group-hover:bg-white/10',
                          )}
                        >
                          <it.icon weight="bold" size={19} aria-hidden="true" />
                        </span>
                        <span className="relative">{it.label}</span>
                        {it.n > 0 && (
                          <span className={clsx('grid h-6 min-w-6 place-items-center rounded-full bg-amber px-1.5 text-[13px] font-bold text-coal max-xl:absolute max-xl:right-4 max-xl:top-0.5', wide ? 'xl:relative xl:ml-auto xl:mr-3' : 'absolute right-4 top-0.5')}>
                            {it.n}
                            <span className="sr-only"> menunggu</span>
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="relative shrink-0 px-3 pb-4 pt-3">
        <span aria-hidden="true" className="rings absolute inset-0 opacity-95 [--at:0%_100%] [--u:30px]" />
        <NavLink
          to={account.role === 'admin' ? '/akun' : '/shift'}
          className={clsx('relative mb-3 rounded-[20px] bg-cream p-3 leading-tight text-coal hover:bg-white', wide ? 'hidden xl:block short:hidden!' : 'hidden')}
        >
          <span className="block truncate font-bold">{account.name}</span>
          <span className="block truncate text-sm">
            {roleLabel(account.role)}
            {shift && account.role !== 'admin' && `, shift buka ${formatDate(shift.openedAt, 'HH.mm')}`}
          </span>
        </NavLink>
        <button
          type="button"
          onClick={onExit}
          className={clsx(
            'relative mb-2 flex w-full items-center justify-center bg-sienna font-semibold text-white transition-colors hover:bg-rust active:scale-[0.97]',
            wide ? 'h-13 flex-col rounded-[20px] text-[12px] xl:h-11 xl:flex-row xl:gap-2 xl:rounded-full xl:text-[15px]' : 'h-13 flex-col rounded-[20px] text-[12px]',
          )}
        >
          <SignOutIcon weight="bold" size={19} aria-hidden="true" />
          Keluar
        </button>
        <div className={clsx('relative flex gap-1 rounded-[24px] bg-bar p-1', wide ? 'flex-col items-center max-xl:tight:hidden xl:flex-row xl:justify-between' : 'flex-col items-center')}>
          {quick.map((q) => (
            <button
              key={q.key}
              type="button"
              aria-label={q.label}
              title={q.label}
              onClick={q.run}
              className={clsx('grid size-11 place-items-center rounded-full text-on-bar-soft hover:bg-white/10 hover:text-white', !wide && 'tight:hidden')}
            >
              <q.icon weight="bold" size={20} aria-hidden="true" />
            </button>
          ))}
          <button
            type="button"
            aria-label={wide ? 'Ciutkan menu' : 'Lebarkan menu'}
            title={wide ? 'Ciutkan menu' : 'Lebarkan menu'}
            onClick={() => update({ sidebar: wide ? 'narrow' : 'wide' })}
            className="hidden size-11 place-items-center rounded-full text-on-bar-soft hover:bg-white/10 hover:text-white xl:grid"
          >
            <Toggle weight="bold" size={20} aria-hidden="true" />
          </button>
        </div>
      </div>
    </motion.aside>
  )
}
