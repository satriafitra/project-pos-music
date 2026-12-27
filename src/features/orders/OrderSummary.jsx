import ProductPhoto from '../shop/ProductPhoto'
import { rupiah } from '../../lib/format'
import { groupUnits } from '../../lib/orders'

/* Items and amounts of one order, shown the same way to the buyer and to the shop. */
export default function OrderSummary({ order, showSerials }) {
  return (
    <>
      <ul>
        {groupUnits(order.lines).map((g) => (
          <li key={g.productId} className="flex items-center gap-4 border-b border-line py-3">
            <ProductPhoto product={g} bare className="size-16 shrink-0 rounded-ctl" sizes="64px" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold leading-snug">{g.name}</p>
              <p className="slim text-sm text-soft">
                {g.qty} x {rupiah(g.price)}
                {showSerials && g.serials.length > 0 && `, SN ${g.serials.join(', ')}`}
              </p>
            </div>
            <p className="shrink-0 font-semibold">{rupiah(g.price * g.qty)}</p>
          </li>
        ))}
      </ul>
      <dl className="mt-3 space-y-1 [&>div]:flex [&>div]:justify-between [&>div]:gap-4">
        <div>
          <dt className="text-soft">Harga barang</dt>
          <dd>{rupiah(order.subtotal)}</dd>
        </div>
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
        <div className="items-baseline pt-2">
          <dt className="font-semibold">Total</dt>
          <dd className="wide text-2xl">{rupiah(order.total)}</dd>
        </div>
      </dl>
    </>
  )
}
