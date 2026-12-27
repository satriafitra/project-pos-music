import clsx from 'clsx'
import { statusLabel } from '../../lib/orders'

const TONES = {
  baru: 'bg-amber text-coal',
  dikemas: 'bg-cocoa text-cream',
  dikirim: 'bg-rust text-white',
  diterima: 'bg-fern text-white',
  dibatalkan: 'bg-sunken text-ink',
}
export function OrderTag({ status }) {
  return <span className={clsx('inline-block whitespace-nowrap rounded-full px-3 py-0.5 text-[13px] font-semibold', TONES[status])}>{statusLabel(status)}</span>
}
