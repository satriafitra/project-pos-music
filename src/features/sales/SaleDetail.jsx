import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PrinterIcon } from '@phosphor-icons/react'
import { Button, Dialog, Field } from '../../components/ui'
import PayDialog from '../register/PayDialog'
import Receipt from '../register/Receipt'
import { friendlyDate, rupiah } from '../../lib/format'
import { lineTotal, METHODS, methodLabel, outstandingOf, refundValue } from '../../lib/pricing'
import { useShop } from '../../store/useShop'
import { useUi } from '../../store/useUi'

function ReturnForm({ sale, onDone }) {
  const returnLines = useShop((s) => s.returnLines)
  const gone = new Set((sale.returns ?? []).flatMap((r) => r.keys))
  const open = sale.lines.filter((l) => !gone.has(l.key))
  const [keys, setKeys] = useState([])
  const [method, setMethod] = useState(METHODS.some((m) => m.id === sale.payments[0]?.method) ? sale.payments[0].method : 'tunai')
  const [restock, setRestock] = useState(true)
  const amount = refundValue(sale, keys)

  return (
    <form
      className="mt-6 border-t border-line pt-5"
      onSubmit={(e) => {
        e.preventDefault()
        if (!keys.length) return
        returnLines(sale.id, keys, method, restock)
        onDone(amount)
      }}
    >
      <fieldset>
        <legend className="mb-2 font-semibold">Barang yang dikembalikan</legend>
        {open.map((l) => (
          <label key={l.key} className="flex min-h-12 cursor-pointer items-center gap-3 border-b border-line">
            <input
              type="checkbox"
              className="size-5 shrink-0 accent-pine"
              checked={keys.includes(l.key)}
              onChange={(e) => setKeys(e.target.checked ? [...keys, l.key] : keys.filter((k) => k !== l.key))}
            />
            <span className="min-w-0 flex-1">
              {l.qty} x {l.name}
            </span>
            <span>{rupiah(lineTotal(l))}</span>
          </label>
        ))}
      </fieldset>
      <Field label="Uang dikembalikan lewat" className="mt-4">
        {(p) => (
          <select {...p} className="field" value={method} onChange={(e) => setMethod(e.target.value)}>
            {METHODS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        )}
      </Field>
      <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-3">
        <input type="checkbox" className="size-5 accent-pine" checked={restock} onChange={(e) => setRestock(e.target.checked)} />
        Kembalikan ke stok karena masih layak jual
      </label>
      <Button type="submit" variant="warn" className="mt-3 w-full" disabled={!keys.length}>
        {keys.length ? `Retur dan kembalikan ${rupiah(amount)}` : 'Pilih barang dulu'}
      </Button>
    </form>
  )
}

export default function SaleDetail({ sale, onClose }) {
  const settleSale = useShop((s) => s.settleSale)
  const { toast, ringAll } = useUi()
  const [paying, setPaying] = useState(false)
  const [returning, setReturning] = useState(false)
  const rest = outstandingOf(sale)
  const order = useShop((s) => (sale.orderNo ? s.orders.find((o) => o.no === sale.orderNo) : null))
  // Money can only move while a drawer is open, and a parcel on its way is cancelled from its order instead.
  const hasShift = useShop((s) => Boolean(s.shift))
  const canReturn = hasShift && sale.status === 'lunas' && (!order || order.status === 'diterima')

  return (
    <Dialog
      side
      width={480}
      title={sale.no}
      onClose={onClose}
      footer={
        <div className="flex flex-wrap gap-2">
          <Button icon={PrinterIcon} className="flex-1" onClick={() => window.print()}>
            Cetak struk
          </Button>
          {rest > 0 && hasShift && (
            <Button variant="pay" className="flex-1" onClick={() => setPaying(true)}>
              Lunasi {rupiah(rest)}
            </Button>
          )}
          {canReturn && !returning && (
            <Button className="flex-1" onClick={() => setReturning(true)}>
              Proses retur
            </Button>
          )}
        </div>
      }
    >
      <div className="-mx-5 -mt-5 bg-sunken px-8 pb-6">
        <Receipt sale={sale} />
      </div>
      {!hasShift && sale.status !== 'retur' && <p className="mt-4 text-soft">Pelunasan dan retur bisa dicatat setelah kasir dibuka.</p>}
      {order && (
        <Link to={`/pesanan?no=${order.no}`} className="mt-4 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
          Buka pesanan {order.no}
        </Link>
      )}
      {sale.returns?.length > 0 && (
        <section className="mt-5">
          <h3 className="font-semibold">Riwayat retur</h3>
          <ul className="mt-1 divide-y divide-line">
            {sale.returns.map((r) => (
              <li key={r.at} className="flex justify-between gap-3 py-2">
                <span>
                  {friendlyDate(r.at)}, {methodLabel(r.method)}
                  <span className="block text-sm text-soft">{r.restock ? 'Barang kembali ke stok' : 'Barang tidak kembali ke stok'}</span>
                </span>
                <span>-{rupiah(r.amount + (r.shipping ?? 0))}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {returning && canReturn && (
        <ReturnForm
          sale={sale}
          onDone={(amount) => {
            setReturning(false)
            toast(`Retur ${sale.no} tercatat, ${rupiah(amount)} dikembalikan.`)
          }}
        />
      )}
      {paying && (
        <PayDialog
          title={`Pelunasan ${sale.no}`}
          due={rest}
          onClose={() => setPaying(false)}
          onDone={(payments) => {
            settleSale(sale.id, payments)
            setPaying(false)
            ringAll()
            toast(`${sale.no} lunas.`)
          }}
        />
      )}
    </Dialog>
  )
}
