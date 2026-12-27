import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { XIcon } from '@phosphor-icons/react'
import clsx from 'clsx'

const VARIANTS = {
  main: 'bg-pine text-on-pine hover:brightness-110',
  pay: 'bg-fiesta text-on-fiesta hover:bg-fiesta-deep',
  line: 'border border-edge text-ink hover:bg-sunken',
  quiet: 'text-ink hover:bg-sunken',
  warn: 'border border-fiesta text-fiesta hover:bg-fiesta hover:text-on-fiesta',
}

export function Button({ variant = 'line', className, icon: Icon, children, ...rest }) {
  return (
    <button
      type="button"
      className={clsx(
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-ctl px-4 font-semibold transition-[background-color,filter,transform] duration-150 active:translate-y-px disabled:opacity-50 disabled:active:translate-y-0',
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
        'grid size-11 shrink-0 place-items-center rounded-ctl transition-colors hover:bg-sunken active:translate-y-px disabled:opacity-40',
        className,
      )}
      {...rest}
    >
      <Icon weight="bold" size={size} aria-hidden="true" />
    </button>
  )
}

export function Field({ label, hint, error, children, className }) {
  const id = useId()
  const note = error || hint
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': note ? `${id}-note` : undefined })}
      {note && (
        <p id={`${id}-note`} role={error ? 'alert' : undefined} className={clsx('mt-1.5 text-sm', error ? 'text-fiesta' : 'text-soft')}>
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
    <div role="group" aria-label={label} className={clsx('inline-flex rounded-ctl border border-edge bg-panel p-0.5', className)}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={clsx(
            'min-h-11 flex-1 whitespace-nowrap rounded-[3px] px-3.5 text-sm font-semibold transition-colors',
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
  done: 'bg-surf text-[#12201c]',
  act: 'bg-fiesta text-on-fiesta',
}
export function Tag({ tone = 'plain', children }) {
  return (
    <span className={clsx('inline-block whitespace-nowrap rounded-[3px] px-2 py-0.5 text-[13px] font-semibold', TONES[tone])}>
      {children}
    </span>
  )
}

export function PageHead({ title, note, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h1 className="wide text-[clamp(1.6rem,1.1rem+1.6vw,2.3rem)]">{title}</h1>
        {note && <p className="mt-1.5 max-w-[60ch] text-soft">{note}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  )
}
