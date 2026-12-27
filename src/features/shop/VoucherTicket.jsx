import clsx from 'clsx'
import { formatDate } from '../../lib/format'
import { scopeLabel, voucherTerms, voucherValue } from '../../lib/vouchers'

const STUB = { pct: 'bg-amber text-coal', rp: 'bg-fern text-white', ongkir: 'bg-rust text-white' }
const WHAT = { pct: 'diskon', rp: 'potongan', ongkir: 'ongkir' }

/* One look for a voucher everywhere: in the shop, on an order, and in the seller's list. */
export default function VoucherTicket({ voucher, products, off, note, children, className }) {
  return (
    <div className={clsx('ticket flex min-h-28 bg-panel', className)}>
      <div className={clsx('flex w-[104px] shrink-0 flex-col items-center justify-center px-2 text-center', off ? 'bg-sunken text-soft' : STUB[voucher.type])}>
        <span className="slim text-[13px]">{WHAT[voucher.type]}</span>
        <span className="wide text-[26px]">{voucherValue(voucher)}</span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-center border-l-2 border-dashed border-line py-3 pl-4 pr-4">
        <p className="wide text-lg [overflow-wrap:anywhere]">{voucher.code}</p>
        <p className="font-semibold leading-snug">{scopeLabel(voucher, products)}</p>
        <p className="text-sm leading-snug text-soft">
          {voucherTerms(voucher)}. Sampai {formatDate(voucher.until, 'd MMM')}.
        </p>
        {note}
        {children}
      </div>
    </div>
  )
}
