import clsx from 'clsx'
import { statusLabel } from '../../lib/orders'

const TONES = {
  draf: 'border border-edge text-ink',
  baru: 'bg-amber text-coal',
  dikemas: 'bg-cocoa text-cream',
  dikirim: 'bg-rust text-white',
  diterima: 'bg-fern text-white',
  dibatalkan: 'bg-sunken text-ink',
}
/* The buyer sees "Dikemas" from the start; the shop also needs to know which orders it has not checked. */
export function OrderTag({ status: real, buyer }) {
  const status = buyer && real === 'baru' ? 'dikemas' : real
  return <span className={clsx('inline-block whitespace-nowrap rounded-full px-3 py-0.5 text-[13px] font-semibold', TONES[status])}>{statusLabel(status)}</span>
}
