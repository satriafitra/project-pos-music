import ProductPhoto from '../shop/ProductPhoto'
import { rupiah } from '../../lib/format'
import { groupUnits } from '../../lib/orders'

/* Items and amounts of one order, shown the same way to the buyer and to the shop. */
export default function OrderSummary({ order, showSerials }) {
  return (
    <>
      <ul>
        {groupUnits(order.lines).map((g) => (
          <li key={g.id} className="flex gap-4 border-b border-line py-4">
            <ProductPhoto product={g} bare className="size-16 shrink-0 rounded-ctl" sizes="64px" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <p className="font-semibold leading-snug">{g.name}</p>
                <p className="font-semibold">{rupiah(g.net)}</p>
              </div>
              {g.variantLabel && <p className="text-sm">{g.variantLabel}</p>}
              {(g.qty > 1 || g.net < g.gross) && (
                <p className="text-sm text-soft">
                  {g.qty > 1 && `${g.qty} x ${rupiah(g.net / g.qty)}`}
                  {g.qty > 1 && g.net < g.gross && ', '}
                  {g.net < g.gross && (
                    <>
                      {g.qty > 1 ? 'dari' : 'Dari'} <s>{rupiah(g.gross)}</s>
                      {g.disc?.type === 'pct' && `, diskon ${g.disc.value}%`}
                    </>
                  )}
                </p>
              )}
              {showSerials && g.serials.length > 0 && <p className="slim text-sm text-soft">Nomor seri {g.serials.join(', ')}</p>}
            </div>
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
      {!order.taxIncluded && (
        <div>
          <dt className="text-soft">PPN {order.ppn}%</dt>
          <dd>{rupiah(order.tax)}</dd>
        </div>
      )}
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
      <div className="mt-4! items-baseline border-t-2 border-dashed border-line pt-4">
        <dt className="font-semibold">Total</dt>
        <dd className="wide text-[26px]">{rupiah(order.total)}</dd>
      </div>
      {/* Tax inside the price is not one more amount to add up, so it stands under the total. */}
      {order.taxIncluded && (
        <div className="text-sm text-soft">
          <dt>Sudah termasuk PPN {order.ppn}%</dt>
          <dd>{rupiah(order.tax)}</dd>
        </div>
      )}
    </dl>
  )
}
