import clsx from 'clsx'

/* One part of the checkout. It sits straight on the page, so the price slip is the only thing that looks like an object. */
export function Section({ id, title, children, ...rest }) {
  return (
    <section aria-labelledby={id} className="grid gap-4 border-t border-line py-7 first:border-t-0 first:pt-0 xl:grid-cols-[150px_minmax(0,1fr)] xl:gap-8 xl:py-8" {...rest}>
      <h2 id={id} className="wide text-2xl xl:text-xl">
        {title}
      </h2>
      <div className="min-w-0">{children}</div>
    </section>
  )
}

/* Radio options that share one frame, like the lines of an order form. */
export function Choices({ name, legend, options, value, onChange }) {
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{legend}</legend>
      <div className="divide-y divide-line overflow-hidden rounded-ctl border border-edge bg-panel">
        {options.map((o) => (
          <label
            key={o.id}
            className={clsx(
              'flex min-h-16 cursor-pointer items-center gap-4 px-4 py-3 transition-colors has-focus-visible:outline-3 has-focus-visible:-outline-offset-3 has-focus-visible:outline-pine sm:px-5',
              value === o.id ? 'bg-sunken' : 'hover:bg-sunken/50',
            )}
          >
            <input type="radio" name={name} className="size-5 shrink-0 accent-pine outline-none" checked={value === o.id} onChange={() => onChange(o.id)} />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{o.title}</span>
              <span className="block text-sm text-soft">{o.note}</span>
            </span>
            {o.aside && <span className="shrink-0 font-semibold">{o.aside}</span>}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export const TextButton = ({ className, ...rest }) => (
  <button type="button" className={clsx('inline-flex min-h-11 items-center font-semibold underline underline-offset-4 hover:decoration-2', className)} {...rest} />
)
