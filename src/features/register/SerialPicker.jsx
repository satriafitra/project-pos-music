import { Dialog } from '../../components/ui'
import Photo from '../../components/Photo'
import { rupiah } from '../../lib/format'
import { useShop } from '../../store/useShop'

export default function SerialPicker({ product, onPick, onClose }) {
  const lines = useShop((s) => s.cart.lines)
  const taken = new Set(lines.filter((l) => l.productId === product.id).map((l) => l.serial))
  return (
    <Dialog title={product.name} width={620} onClose={onClose}>
      {(close) => (
        <div className="grid gap-5 sm:grid-cols-[200px_1fr]">
          <Photo id={product.photo} alt={product.name} category={product.category} sizes="280px" className="h-52 rounded-ctl sm:h-64" />
          <div>
            <p className="wide text-xl">{rupiah(product.price)}</p>
            {product.specs?.length > 0 && <p className="mt-1 text-soft">{product.specs.join(', ')}</p>}
            <p className="mb-2 mt-5 font-semibold">Unit mana yang dibawa pembeli?</p>
            <ul className="space-y-2">
              {product.serials.map((sn) => (
                <li key={sn}>
                  <button
                    type="button"
                    disabled={taken.has(sn)}
                    onClick={() => {
                      onPick(sn)
                      close()
                    }}
                    className="flex min-h-12 w-full items-center justify-between gap-3 rounded-ctl border border-edge px-3 text-left hover:border-pine hover:bg-sunken disabled:opacity-60"
                  >
                    <span className="slim text-base [overflow-wrap:anywhere]">SN {sn}</span>
                    {taken.has(sn) && <span className="shrink-0 text-sm">Sudah di nota</span>}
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
