import { Dialog } from '../../components/ui'
import Photo from '../../components/Photo'
import { rupiah } from '../../lib/format'
import { cheapest, netPrice, variantLabel, variantOf, variantOfUnit } from '../../lib/variants'
import { useShop } from '../../store/useShop'

export default function SerialPicker({ product, onPick, onClose }) {
  const lines = useShop((s) => s.cart.lines)
  const taken = new Set(lines.filter((l) => l.productId === product.id).map((l) => l.serial))
  const inCart = (v) => lines.filter((l) => l.productId === product.id && variantOf(product, l.variantId).id === v.id).reduce((t, l) => t + l.qty, 0)
  // Numbered units are picked one by one. Everything else is picked by colour and version.
  const rows = product.serials
    ? product.serials.map((sn) => {
        const v = variantOfUnit(product, sn)
        return { key: sn, serial: sn, variant: v, title: `SN ${sn}`, note: variantLabel(v), off: taken.has(sn), offText: 'Sudah di nota' }
      })
    : product.variants.map((v) => {
        const left = v.stock - inCart(v)
        return { key: v.id, variant: v, title: variantLabel(v), note: `Stok ${Math.max(0, left)}`, off: left <= 0, offText: v.stock ? 'Semua di nota' : 'Habis' }
      })
  return (
    <Dialog title={product.name} width={620} onClose={onClose}>
      {(close) => (
        <div className="grid gap-5 sm:grid-cols-[200px_1fr]">
          <Photo id={product.photo} alt={product.name} category={product.category} sizes="280px" className="h-52 rounded-ctl sm:h-64" />
          <div>
            <p className="wide text-xl">
              {rupiah(netPrice(product, cheapest(product)))}
              {product.discount > 0 && <span className="ml-2 font-sans text-base font-semibold text-alert">-{product.discount}%</span>}
            </p>
            {product.specs?.length > 0 && <p className="mt-1 text-soft">{product.specs.join(', ')}</p>}
            <p className="mb-2 mt-5 font-semibold">{product.serials ? 'Unit' : 'Varian'} mana yang dibawa pembeli?</p>
            <ul className="space-y-2">
              {rows.map((r) => (
                <li key={r.key}>
                  <button
                    type="button"
                    disabled={r.off}
                    onClick={() => {
                      onPick(r.serial, r.variant?.id)
                      close()
                    }}
                    className="flex min-h-13 w-full items-center gap-3 rounded-ctl border border-edge px-3 py-1.5 text-left enabled:hover:border-pine enabled:hover:bg-sunken disabled:opacity-60"
                  >
                    {r.variant?.hex && <span aria-hidden="true" className="size-6 shrink-0 rounded-full border border-edge" style={{ background: r.variant.hex }} />}
                    <span className="min-w-0 flex-1 leading-snug">
                      <span className="slim block text-base [overflow-wrap:anywhere]">{r.title}</span>
                      {r.note && <span className="block text-sm text-soft">{r.note}</span>}
                    </span>
                    <span className="shrink-0 text-sm">{r.off ? r.offText : rupiah(netPrice(product, r.variant))}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </Dialog>
  )
}
