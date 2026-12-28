import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Dialog, Field, MoneyInput, PageHead, Segmented } from '../components/ui'
import Money from '../components/Money'
import ExitDialog from '../features/shift/ExitDialog'
import { formatDate, friendlyDate, gapText, rupiah } from '../lib/format'
import { shiftCash } from '../lib/pricing'
import { useCan } from '../store/useAccount'
import { useShop } from '../store/useShop'

const MOVE_TYPES = [
  { id: 'keluar', label: 'Uang keluar' },
  { id: 'masuk', label: 'Uang masuk' },
]
const signed = (n) => (n > 0 ? `+${rupiah(n)}` : rupiah(n))

function MoveDialog({ onClose, available }) {
  const addCashMove = useShop((s) => s.addCashMove)
  const [type, setType] = useState('keluar')
  const [amount, setAmount] = useState(0)
  const [reason, setReason] = useState('')
  const [errors, setErrors] = useState({})
  const submit = (close) => {
    const next = {}
    if (!amount) next.amount = 'Isi jumlah uang.'
    else if (type === 'keluar' && amount > available) next.amount = `Laci hanya berisi ${rupiah(available)}.`
    if (!reason.trim()) next.reason = 'Tulis keperluannya.'
    setErrors(next)
    if (Object.keys(next).length) return
    addCashMove(type, amount, reason.trim())
    close()
  }
  return (
    <Dialog
      title="Catat uang laci"
      width={440}
      onClose={onClose}
      footer={(close) => (
        <div className="flex justify-end gap-2">
          <Button onClick={close}>Batal</Button>
          <Button variant="main" onClick={() => submit(close)}>
            Catat
          </Button>
        </div>
      )}
    >
      <div className="space-y-4">
        <Segmented label="Arah uang" options={MOVE_TYPES} value={type} onChange={setType} className="flex!" />
        <Field label="Jumlah" error={errors.amount}>
          {(p) => <MoneyInput {...p} value={amount} onChange={setAmount} />}
        </Field>
        <Field label="Keperluan" error={errors.reason}>
          {(p) => <input {...p} className="field" autoComplete="off" value={reason} onChange={(e) => setReason(e.target.value)} />}
        </Field>
      </div>
    </Dialog>
  )
}

export default function Shift() {
  const shift = useShop((s) => s.shift)
  const shifts = useShop((s) => s.shifts)
  const sales = useShop((s) => s.sales)
  const [dialog, setDialog] = useState(null)
  const isAdmin = useCan('monitor')
  const cash = useMemo(() => (shift ? shiftCash(shift, sales) : null), [shift, sales])
  const mine = shift ? sales.filter((s) => s.shiftId === shift.id) : []

  const rows = shift && [
    ['Kas awal', shift.openingCash],
    ['Penjualan dan pelunasan tunai', cash.cashIn],
    ['Retur tunai', -cash.cashOut],
    ...shift.moves.map((m) => [m.reason, m.type === 'masuk' ? m.amount : -m.amount]),
  ]

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-6 sm:py-8 xl:px-6">
      <PageHead title="Shift" note={shift ? `${shift.cashier}, dibuka ${friendlyDate(shift.openedAt).toLowerCase()}` : 'Belum ada shift yang berjalan'}>
        {shift ? (
          <>
            <Button onClick={() => setDialog('move')}>Catat uang laci</Button>
            <Button variant="pay" onClick={() => setDialog('close')}>
              {isAdmin ? 'Tutup shift' : 'Tutup shift dan keluar'}
            </Button>
          </>
        ) : (
          <Link to="/buka-kasir" className="inline-flex min-h-11 items-center rounded-full bg-amber px-5 font-semibold text-coal hover:bg-surf">
            Buka kasir
          </Link>
        )}
      </PageHead>

      {shift && (
        <div className="grid items-start gap-6 xl:grid-cols-2">
          <section aria-labelledby="laci" className="rounded-panel bg-panel p-5 shadow-soft sm:p-7">
            <h2 id="laci" className="text-lg font-semibold">
              Uang yang seharusnya ada di laci
            </h2>
            <Money value={cash.expected} className="wide mt-1 block text-[clamp(2rem,1.4rem+2.8vw,3.4rem)]" />
            <p className="mt-3 text-soft">{mine.length} nota di shift ini. Pembayaran nontunai tidak masuk hitungan laci.</p>
          </section>
          <dl className="rounded-panel bg-panel p-5 shadow-soft sm:p-7 [&>div:first-child]:border-t-0 [&>div:last-child]:border-b-0">
            {rows.map(([k, v], i) => (
              <div key={i} className="flex justify-between gap-4 border-t border-line py-2.5 last:border-b">
                <dt className="min-w-0">{k}</dt>
                <dd className="shrink-0 font-semibold">{i === 0 ? rupiah(v) : signed(v)}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {isAdmin && (
      <section aria-labelledby="riwayat" className={shift ? 'mt-14' : ''}>
        <h2 id="riwayat" className="wide mb-3 text-xl">
          Shift sebelumnya
        </h2>
        {shifts.length === 0 ? (
          <p className="text-soft">Belum ada shift yang ditutup. Hasil hitungan laci akan tersimpan di sini.</p>
        ) : (
          <ul className="overflow-hidden rounded-panel bg-panel px-3 shadow-soft sm:px-5 [&>li:last-child]:border-b-0">
            {shifts.map((s) => (
              <li key={s.id} className="grid gap-x-6 gap-y-1 border-b border-line py-3 sm:grid-cols-[1.2fr_1fr_1fr_1fr]">
                <span>
                  <span className="block font-semibold">{s.cashier}</span>
                  <span className="text-sm text-soft">
                    {formatDate(s.openedAt, 'd MMM, HH.mm')} sampai {formatDate(s.closedAt, 'HH.mm')}
                  </span>
                </span>
                <span>
                  {s.salesCount} nota <span className="text-soft">{rupiah(s.salesTotal)}</span>
                </span>
                <span>Laci {rupiah(s.counted)}</span>
                <span className={s.counted < s.expected ? 'font-semibold text-alert' : ''}>
                  {gapText(s.counted - s.expected)}
                  {s.note && <span className="block text-sm font-normal text-soft">{s.note}</span>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
      )}

      {dialog === 'move' && <MoveDialog available={cash.expected} onClose={() => setDialog(null)} />}
      {dialog === 'close' && <ExitDialog onClose={() => setDialog(null)} />}
    </div>
  )
}
