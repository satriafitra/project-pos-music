import { useState } from 'react'
import { Button, Dialog, Field } from '../../components/ui'
import { friendlyDate, rupiah } from '../../lib/format'
import { cartTotals } from '../../lib/pricing'
import { useShop } from '../../store/useShop'

export default function HoldDialog({ onClose }) {
  const cart = useShop((s) => s.cart)
  const held = useShop((s) => s.held)
  const settings = useShop((s) => s.settings)
  const holdCart = useShop((s) => s.holdCart)
  const resumeHeld = useShop((s) => s.resumeHeld)
  const dropHeld = useShop((s) => s.dropHeld)
  const [label, setLabel] = useState('')

  return (
    <Dialog title="Nota ditahan" width={480} onClose={onClose}>
      {(close) => (
        <>
          {cart.lines.length > 0 && (
            <form
              className="mb-6 flex items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                holdCart(label.trim() || 'Tanpa nama')
                close()
              }}
            >
              <Field label="Tahan nota sekarang dengan nama" className="min-w-0 flex-1">
                {(p) => (
                  <input {...p} className="field" autoComplete="off" placeholder="Mis. pembeli jaket biru" value={label} onChange={(e) => setLabel(e.target.value)} />
                )}
              </Field>
              <Button variant="main" type="submit">
                Tahan
              </Button>
            </form>
          )}
          {held.length === 0 ? (
            <p className="text-soft">Belum ada nota yang ditahan.</p>
          ) : (
            <ul className="divide-y divide-line">
              {held.map((h) => (
                <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{h.label}</p>
                    <p className="text-sm text-soft">
                      {friendlyDate(h.at)}, {h.cart.lines.length} barang, {rupiah(cartTotals(h.cart, settings).due)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="quiet" onClick={() => dropHeld(h.id)}>
                      Buang
                    </Button>
                    <Button
                      onClick={() => {
                        resumeHeld(h.id)
                        close()
                      }}
                    >
                      Lanjutkan
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Dialog>
  )
}
