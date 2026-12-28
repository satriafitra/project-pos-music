import { formatDate, rupiah } from '../../lib/format'
import { discountAmount, lineGross, methodLabel, outstandingOf } from '../../lib/pricing'
import { useShop } from '../../store/useShop'

const Row = ({ label, value, strong }) => (
  <div className={`flex justify-between gap-3 ${strong ? 'font-bold' : ''}`}>
    <span className="min-w-0">{label}</span>
    <span className="shrink-0">{value}</span>
  </div>
)

export default function Receipt({ sale, className = '' }) {
  const settings = useShop((s) => s.settings)
  const rest = outstandingOf(sale)
  return (
    <div className={`receipt slim print-area px-5 pb-8 pt-6 text-sm leading-snug ${className}`}>
      <p className="wide text-base">{settings.storeName}</p>
      <p>{settings.address}</p>
      {settings.phone && <p>{settings.phone}</p>}
      <hr className="my-3 border-dashed border-black/40" />
      <Row label="Nota" value={sale.no} />
      <Row label="Waktu" value={formatDate(sale.at, 'd MMM yyyy, HH.mm')} />
      {sale.orderNo && <Row label="Pesanan" value={sale.orderNo} />}
      <Row label="Kasir" value={sale.cashier} />
      {sale.customerName && <Row label="Pelanggan" value={sale.customerName} />}
      <hr className="my-3 border-dashed border-black/40" />
      <ul className="space-y-2">
        {sale.lines.map((l) => {
          const disc = discountAmount(l.disc, lineGross(l))
          return (
            <li key={l.key}>
              <p className="font-semibold">{l.name}</p>
              {l.variantLabel && <p>{l.variantLabel}</p>}
              {l.serial && <p>SN {l.serial}</p>}
              <Row label={`${l.qty} x ${rupiah(l.price)}`} value={rupiah(lineGross(l))} />
              {disc > 0 && <Row label="Potongan" value={`-${rupiah(disc)}`} />}
            </li>
          )
        })}
      </ul>
      <hr className="my-3 border-dashed border-black/40" />
      {sale.gross - sale.discount !== sale.subtotal && <Row label={sale.voucher ? `Voucher ${sale.voucher}` : 'Potongan nota'} value={`-${rupiah(sale.subtotal - (sale.gross - sale.discount))}`} />}
      <Row label={`${sale.taxIncluded ? 'Termasuk PPN' : 'PPN'} ${sale.ppn}%`} value={rupiah(sale.tax)} />
      {sale.shipping > 0 && <Row label="Ongkos kirim" value={rupiah(sale.shipping)} />}
      <Row label="Total" value={rupiah(sale.total + (sale.shipping ?? 0))} strong />
      {sale.tradeIn && <Row label={`Tukar tambah ${sale.tradeIn.name}`} value={`-${rupiah(sale.tradeIn.value)}`} />}
      {sale.payments.map((p, i) => (
        <Row key={i} label={p.ref ? `${methodLabel(p.method)} (${p.ref})` : methodLabel(p.method)} value={rupiah(p.tendered ?? p.amount)} />
      ))}
      {sale.change > 0 && <Row label="Kembali" value={rupiah(sale.change)} />}
      {rest > 0 && <Row label="Belum dibayar" value={rupiah(rest)} strong />}
      <p className="mt-4">{settings.footer}</p>
    </div>
  )
}
