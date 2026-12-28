import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Dialog, Field, MoneyInput } from '../../components/ui'
import Money from '../../components/Money'
import { gapText, rupiah } from '../../lib/format'
import { cartTotals, shiftCash } from '../../lib/pricing'
import { useAccount } from '../../store/useAccount'
import { useShop } from '../../store/useShop'
import { useUi } from '../../store/useUi'

const NOTES = [100_000, 50_000, 20_000, 10_000, 5_000, 2_000, 1_000]

// An unpaid ticket would be left without an owner, so it has to be finished or put on hold first.
function OpenTicketDialog({ onClose }) {
  const cart = useShop((s) => s.cart)
  const settings = useShop((s) => s.settings)
  const holdCart = useShop((s) => s.holdCart)
  const shift = useShop((s) => s.shift)
  const toast = useUi((s) => s.toast)
  const navigate = useNavigate()
  const totals = cartTotals(cart, settings)
  return (
    <Dialog title="Belum bisa keluar" width={460} onClose={onClose}>
      {(close) => (
        <>
          <p>
            Masih ada nota terbuka berisi {totals.count} barang senilai {rupiah(totals.due)}. Selesaikan dulu, atau tahan supaya bisa
            dilanjutkan kasir berikutnya.
          </p>
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <Button
              onClick={() => {
                close()
                navigate('/kasir')
              }}
            >
              Kembali ke nota
            </Button>
            <Button
              variant="main"
              onClick={() => {
                holdCart(`Titipan ${shift.cashier}`)
                toast('Nota ditahan. Lanjut hitung isi laci.')
              }}
            >
              Tahan nota dan lanjut
            </Button>
          </div>
        </>
      )}
    </Dialog>
  )
}

function CountDialog({ cashier, staysIn, expected, onClose, onDone }) {
  const [counts, setCounts] = useState({})
  const [coins, setCoins] = useState(0)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const noteId = 'catatan-selisih'
  const counted = NOTES.reduce((s, n) => s + n * (counts[n] ?? 0), 0) + coins
  const gap = counted - expected
  const submit = () => {
    if (gap !== 0 && note.trim().length < 5) {
      setError(`Laci ${gapText(gap).replace(/^./, (c) => c.toLowerCase())}. Tulis penyebabnya, minimal 5 huruf.`)
      document.getElementById(noteId)?.focus()
      return
    }
    onDone(counted, note.trim())
  }
  return (
    <Dialog
      title={staysIn ? `Tutup shift ${cashier}?` : `Keluar, ${cashier}?`}
      width={620}
      onClose={onClose}
      footer={
        <Button variant="pay" className="min-h-14! w-full text-lg" onClick={submit}>
          {staysIn ? 'Tutup shift' : 'Tutup shift dan keluar'}
        </Button>
      }
    >
      <p className="mb-5 text-soft">Hitung uang di laci dulu. Hasilnya tersimpan di riwayat shift.</p>
      <div className="grid gap-8 sm:grid-cols-[1fr_220px]">
        <div>
          <div className="grid grid-cols-[1fr_96px_1fr] items-center gap-x-3 gap-y-2">
            {NOTES.map((n) => (
              <div key={n} className="contents">
                <label htmlFor={`lembar-${n}`}>{rupiah(n)}</label>
                <input
                  id={`lembar-${n}`}
                  inputMode="numeric"
                  className="field text-center"
                  placeholder="0"
                  value={counts[n] || ''}
                  onChange={(e) => setCounts({ ...counts, [n]: Math.min(9999, Number(e.target.value.replace(/\D/g, '')) || 0) })}
                />
                <span className="text-right text-soft">{rupiah(n * (counts[n] ?? 0))}</span>
              </div>
            ))}
          </div>
          <Field label="Koin dan lainnya" className="mt-4">
            {(p) => <MoneyInput {...p} value={coins} onChange={setCoins} />}
          </Field>
        </div>
        <div>
          <p className="text-soft">Seharusnya</p>
          <p className="wide text-xl">{rupiah(expected)}</p>
          <p className="mt-4 text-soft">Terhitung</p>
          <Money value={counted} className="wide text-xl" />
          <p className="mt-4 text-soft">Selisih</p>
          <p className={`wide text-xl ${gap < 0 ? 'text-alert' : ''}`}>{gapText(gap)}</p>
          <Field id={noteId} label={gap === 0 ? 'Catatan (boleh kosong)' : 'Penyebab selisih (wajib)'} error={error} className="mt-5">
            {(p) => <textarea {...p} rows={3} className="field py-2" value={note} onChange={(e) => { setNote(e.target.value); setError('') }} />}
          </Field>
        </div>
      </div>
    </Dialog>
  )
}

/* The only way out of a shift, shared by the menu and the Shift page so both apply the same checks. */
export default function ExitDialog({ onClose }) {
  const shift = useShop((s) => s.shift)
  const sales = useShop((s) => s.sales)
  const cart = useShop((s) => s.cart)
  const closeShift = useShop((s) => s.closeShift)
  const signOut = useShop((s) => s.signOut)
  const staysIn = useAccount()?.role === 'admin'
  if (!shift) return null
  if (cart.lines.length > 0) return <OpenTicketDialog onClose={onClose} />
  // A cashier leaves the app together with the shift. The owner closes a shift and keeps watching.
  const done = (counted, note) => {
    closeShift(counted, note)
    if (staysIn) onClose()
    else signOut()
  }
  return <CountDialog cashier={shift.cashier} staysIn={staysIn} expected={shiftCash(shift, sales).expected} onClose={onClose} onDone={done} />
}
