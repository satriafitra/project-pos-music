import clsx from 'clsx'

/* The price slip: torn along the bottom like paper off a till roll. A page shows one, so the amount and the button that acts on it stay together. */
export function Slip({ className, children, ...rest }) {
  return (
    <section className={clsx('slip-shadow', className)} {...rest}>
      <div className="slip rounded-t-ctl bg-panel">
        <div aria-hidden="true" className="stripes h-3 rounded-t-ctl" />
        <div className="px-5 pb-9 pt-6 sm:px-7">{children}</div>
      </div>
    </section>
  )
}

/* On a phone the price and the main button wait above the menu, and settle into the page once it is scrolled to the end. */
export function BuyBar({ children }) {
  return (
    <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 -mx-4 flex items-center gap-4 border-t border-line bg-panel px-4 py-3 lg:hidden">
      {children}
    </div>
  )
}
