import ProductPhoto from '../shop/ProductPhoto'
import { rupiah } from '../../lib/format'
import { groupUnits } from '../../lib/orders'

/* Items and amounts of one order, shown the same way to the buyer and to the shop. */
export default function OrderSummary({ order, showSerials }) {
  return (
    <>
      <ul>
        {groupUnits(order.lines).map((g) => (
          <li key={g.id} className="flex items-center gap-4 border-b border-line py-3">
            <ProductPhoto product={g} bare className="size-16 shrink-0 rounded-ctl" sizes="64px" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold leading-snug">{g.name}</p>
              {g.variantLabel && <p className="text-sm">{g.variantLabel}</p>}
              <p className="slim text-sm text-soft">
                {g.qty} x {rupiah(g.net / g.qty)}
                {g.disc?.type === 'pct' && g.disc.value > 0 && `, diskon ${g.disc.value}%`}
                {showSerials && g.serials.length > 0 && `, SN ${g.serials.join(', ')}`}
              </p>
            </div>
            <p className="shrink-0 text-right font-semibold">
              {rupiah(g.net)}
              {g.net < g.gross && <s className="block text-sm font-normal text-soft">{rupiah(g.gross)}</s>}
            </p>
          </li>
        ))}
      </ul>
      <PriceRows order={order} />
    </>
  )
}

/* Every step from list price to what is paid, in the order it is worked out. */
export function PriceRows({ order }) {
  const gross = order.gross ?? order.subtotal
  const { cut = 0, shipCut = 0, code } = order.voucher ?? {}
  return (
    <dl className="mt-3 space-y-1 [&>div]:flex [&>div]:justify-between [&>div]:gap-4 [&_dd]:shrink-0">
      <div>
        <dt className="text-soft">Harga barang</dt>
        <dd>{rupiah(gross)}</dd>
      </div>
      {gross > order.subtotal && (
        <div>
          <dt className="text-soft">Diskon barang</dt>
          <dd className="font-semibold text-alert">-{rupiah(gross - order.subtotal)}</dd>
        </div>
      )}
      {cut > 0 && (
        <div>
          <dt className="text-soft">Voucher {code}</dt>
          <dd className="font-semibold text-alert">-{rupiah(cut)}</dd>
        </div>
      )}
      <div>
        <dt className="text-soft">
          {order.taxIncluded ? 'Termasuk PPN' : 'PPN'} {order.ppn}%
        </dt>
        <dd>{rupiah(order.tax)}</dd>
      </div>
      <div>
        <dt className="text-soft">Ongkos kirim, {order.shipping.label.toLowerCase()}</dt>
        <dd>{rupiah(order.shipping.fee)}</dd>
      </div>
      {shipCut > 0 && (
        <div>
          <dt className="text-soft">Voucher {code}, ongkir</dt>
          <dd className="font-semibold text-alert">-{rupiah(shipCut)}</dd>
        </div>
      )}
      <div className="items-baseline pt-2">
        <dt className="font-semibold">Total</dt>
        <dd className="wide text-2xl">{rupiah(order.total)}</dd>
      </div>
    </dl>
  )
}
