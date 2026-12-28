import { Link } from 'react-router-dom'
import ProductPhoto from './ProductPhoto'
import { rupiah } from '../../lib/format'
import { lineTotal } from '../../lib/pricing'

/* What is being bought, with photos big enough to spot a wrong colour before paying. */
export default function OrderItems({ lines }) {
  return (
    <ul className="space-y-5">
      {lines.map((l) => {
        const list = l.price * l.qty
        const net = lineTotal(l)
        return (
          <li key={l.key} className="flex items-center gap-4 sm:gap-6">
            <ProductPhoto product={l} bare className="size-24 shrink-0 rounded-ctl sm:size-32" sizes="128px" />
            <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-6 gap-y-1">
              <div className="min-w-0 sm:flex-1">
                <Link to={`/toko/barang/${l.productId}`} className="-my-2 inline-block py-2 text-lg font-semibold leading-snug hover:underline">
                  {l.name}
                </Link>
                {l.variantLabel && <p className="text-soft">{l.variantLabel}</p>}
                {l.qty > 1 && (
                  <p className="text-soft">
                    {l.qty} x {rupiah(net / l.qty)}
                  </p>
                )}
              </div>
              <p className="max-sm:flex max-sm:flex-wrap max-sm:items-baseline max-sm:gap-x-2 sm:text-right">
                <span className="wide text-lg sm:block sm:text-xl">{rupiah(net)}</span>
                {net < list && (
                  <span className="whitespace-nowrap text-sm">
                    <s className="text-soft">{rupiah(list)}</s> <strong className="text-alert">-{l.disc.value}%</strong>
                  </span>
                )}
              </p>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
