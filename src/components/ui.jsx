import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { motion } from 'motion/react'
import { XIcon } from '@phosphor-icons/react'
import clsx from 'clsx'

const VARIANTS = {
  main: 'bg-pine text-on-pine hover:brightness-110',
  pay: 'bg-fiesta text-on-fiesta hover:bg-fiesta-deep',
  line: 'border border-edge bg-panel text-ink hover:bg-sunken',
  quiet: 'text-ink hover:bg-sunken',
  warn: 'border border-alert text-alert hover:bg-fiesta hover:text-on-fiesta',
}

export function Button({ variant = 'line', className, icon: Icon, children, ...rest }) {
  return (
    <button
      type="button"
      className={clsx(
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 font-semibold transition-[background-color,filter,transform] duration-150 active:scale-[0.97] disabled:opacity-50 disabled:active:scale-100',
        VARIANTS[variant],
        className,
      )}
      {...rest}
    >
      {Icon && <Icon weight="bold" size={18} aria-hidden="true" className="shrink-0" />}
      {children}
    </button>
  )
}

export function IconButton({ label, icon: Icon, className, size = 20, ...rest }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={clsx(
        'grid size-11 shrink-0 place-items-center rounded-full transition-colors hover:bg-sunken active:scale-95 disabled:opacity-40',
        className,
      )}
      {...rest}
    >
      <Icon weight="bold" size={size} aria-hidden="true" />
    </button>
  )
}

export function Field({ id: fixedId, label, hint, error, children, className }) {
  const autoId = useId()
  const id = fixedId ?? autoId
  const note = error || hint
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': note ? `${id}-note` : undefined })}
      {note && (
        <p id={`${id}-note`} role={error ? 'alert' : undefined} className={clsx('mt-1.5 text-sm', error ? 'text-alert' : 'text-soft')}>
          {note}
        </p>
      )}
    </div>
  )
}

export function MoneyInput({ value, onChange, className, ...rest }) {
  return (
    <div className={clsx('relative', className)}>
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-soft">
        Rp
      </span>
      <input
        inputMode="numeric"
        autoComplete="off"
        className="field pl-10!"
        value={value ? value.toLocaleString('id-ID') : ''}
        placeholder="0"
        onChange={(e) => onChange(Math.min(Number(e.target.value.replace(/\D/g, '')) || 0, 9_999_999_999))}
        {...rest}
      />
    </div>
  )
}

export function Dialog({ onClose, title, width = 520, side = false, children, footer }) {
  const ref = useRef(null)
  const titleId = useId()
  const [closing, setClosing] = useState(false)

  // A layout effect closes the dialog while it is still in the page, so the browser can return focus to the trigger.
  useLayoutEffect(() => {
    const el = ref.current
    if (!el.open) el.showModal()
    return () => {
      el.close()
    }
  }, [])

  useEffect(() => {
    if (!closing) return
    const timer = setTimeout(onClose, 140)
    return () => clearTimeout(timer)
  }, [closing, onClose])

  const close = () => setClosing(true)

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      data-closing={closing}
      className={clsx('sheet', side ? 'sheet-side' : 'sheet-center')}
      style={{ '--sheet-w': `${width}px` }}
      onCancel={(e) => {
        if (e.target !== ref.current) return
        e.preventDefault()
        close()
      }}
      onMouseDown={(e) => e.target === ref.current && close()}
    >
      <div className={clsx('flex flex-col', side ? 'h-dvh' : 'max-h-[calc(100dvh-24px)]')}>
        <header className="flex items-start justify-between gap-3 border-b border-line py-3 pl-5 pr-3">
          <h2 id={titleId} className="wide pt-2.5 text-lg [overflow-wrap:anywhere]">
            {title}
          </h2>
          <IconButton label="Tutup" icon={XIcon} onClick={close} />
        </header>
        <div className="thin-scroll min-h-0 flex-1 overflow-y-auto px-5 py-5">
          {typeof children === 'function' ? children(close) : children}
        </div>
        {footer && <footer className="border-t border-line px-5 py-4">{typeof footer === 'function' ? footer(close) : footer}</footer>}
      </div>
    </dialog>
  )
}

export function Confirm({ title, body, action, onConfirm, onClose }) {
  return (
    <Dialog
      title={title}
      width={440}
      onClose={onClose}
      footer={(close) => (
        <div className="flex flex-wrap justify-end gap-2">
          <Button onClick={close}>Batal</Button>
          <Button
            variant="warn"
            onClick={() => {
              onConfirm()
              close()
            }}
          >
            {action}
          </Button>
        </div>
      )}
    >
      <p>{body}</p>
    </Dialog>
  )
}

export function Empty({ title, body, children, className }) {
  return (
    <div className={clsx('flex flex-col items-start gap-1 px-5 py-10', className)}>
      <p className="wide text-lg">{title}</p>
      <p className="max-w-prose text-soft">{body}</p>
      {children && <div className="mt-4 flex flex-wrap gap-2">{children}</div>}
    </div>
  )
}

export function Segmented({ label, options, value, onChange, className }) {
  return (
    <div role="group" aria-label={label} className={clsx('inline-flex rounded-[24px] border border-edge bg-panel p-0.5', className)}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={clsx(
            'min-h-11 flex-1 whitespace-nowrap rounded-full px-3.5 text-sm font-semibold transition-colors',
            value === o.id ? 'bg-pine text-on-pine' : 'text-ink hover:bg-sunken',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

const TONES = {
  plain: 'bg-sunken text-ink',
  done: 'bg-surf text-coal',
  act: 'bg-fiesta text-on-fiesta',
}
export function Tag({ tone = 'plain', children }) {
  return (
    <span className={clsx('inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[13px] font-semibold', TONES[tone])}>
      {children}
    </span>
  )
}

// Every page opens on its own record sleeve: one palette colour, the stripes, and something from the shop floor.
const SLEEVES = {
  '/pesanan': { bg: 'bg-amber text-coal', art: 'elektrik', at: '-right-6 bottom-1 h-32', rings: { '--r2': '#4e7145', '--r4': '#13341e' } },
  '/promo': { bg: 'bg-rust text-white', art: 'akustik', at: '-right-4 bottom-2 h-30', rings: { '--r3': '#4e7145', '--r4': '#13341e' } },
  '/akun': { bg: 'bg-fern text-white', rings: {} },
  '/transaksi': { bg: 'bg-rust text-white', art: 'efek', at: 'right-16 -bottom-10 h-44', rings: { '--r3': '#8a2b13', '--r4': '#4a2c1a' } },
  '/servis': { bg: 'bg-amber text-coal', art: 'ampli', at: 'right-8 -bottom-1 h-32', rings: { '--r2': '#4e7145', '--r4': '#13341e' } },
  '/produk': { bg: 'bg-fern text-white', art: 'elektrik', at: '-right-6 bottom-2 h-32', rings: {} },
  '/pelanggan': { bg: 'bg-sienna text-white', art: 'akustik', at: '-right-4 bottom-2 h-30', rings: { '--r4': '#4e7145' } },
  '/ringkasan': { bg: 'bg-green text-cream', art: 'tele-52-s', at: '-right-10 -bottom-2 h-36', rings: {} },
  '/laporan': { bg: 'bg-cocoa text-cream', art: 'bass', at: 'right-4 -bottom-8 h-44', rings: { '--r4': '#4e7145' } },
}

export function PageHead({ title, note, children }) {
  const { pathname } = useLocation()
  const sleeve = SLEEVES[pathname] ?? { bg: 'bg-green text-cream', rings: {} }
  return (
    <div className={clsx('relative mb-8 overflow-hidden rounded-panel px-5 py-6 sm:px-8 md:min-h-40', sleeve.bg)}>
      <motion.div
        aria-hidden="true"
        className="rings absolute inset-y-0 right-0 hidden w-96 origin-bottom-right [--u:34px] md:block"
        style={sleeve.rings}
        initial={{ scale: 0.4 }}
        animate={{ scale: 1 }}
        transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
      />
      {sleeve.art ? (
        <motion.img
          src={`/cut/${sleeve.art}.webp`}
          alt=""
          className={clsx('absolute hidden w-auto max-w-none drop-shadow-[0_10px_10px_rgb(42_26_17/0.35)] md:block', sleeve.at)}
          initial={{ x: 60 }}
          animate={{ x: 0 }}
          transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
        />
      ) : (
        <motion.span
          aria-hidden="true"
          className="vinyl absolute -bottom-14 right-10 hidden size-48 md:block"
          initial={{ rotate: -160 }}
          animate={{ rotate: 0 }}
          transition={{ duration: 1.1, ease: [0.2, 0.8, 0.2, 1] }}
        />
      )}
      <div className="relative md:max-w-[calc(100%-20rem)]">
        <h1 className="wide text-[clamp(2rem,1.4rem+2vw,3.1rem)]">{title}</h1>
        {note && <p className="mt-1.5 max-w-[60ch]">{note}</p>}
        {children && <div className="sleeve-actions mt-4 flex flex-wrap gap-2">{children}</div>}
      </div>
    </div>
  )
}
