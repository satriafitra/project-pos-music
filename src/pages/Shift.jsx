import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Dialog, Field, MoneyInput, PageHead, Segmented } from '../components/ui'
import Money from '../components/Money'
import { formatDate, friendlyDate, rupiah } from '../lib/format'
import { shiftCash } from '../lib/pricing'
import { useShop } from '../store/useShop'

const NOTES = [100_000, 50_000, 20_000, 10_000, 5_000, 2_000, 1_000]
const MOVE_TYPES = [
  { id: 'keluar', label: 'Uang keluar' },
  { id: 'masuk', label: 'Uang masuk' },
]
const signed = (n) => (n > 0 ? `+${rupiah(n)}` : rupiah(n))
const gapText = (n) => (n === 0 ? 'Pas' : n > 0 ? `Lebih ${rupiah(n)}` : `Kurang ${rupiah(-n)}`)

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

function CloseDialog({ expected, onClose, onDone }) {
  const [counts, setCounts] = useState({})
  const [coins, setCoins] = useState(0)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const counted = NOTES.reduce((s, n) => s + n * (counts[n] ?? 0), 0) + coins
  const gap = counted - expected
  const submit = () => {
    if (gap !== 0 && !note.trim()) return setError('Ada selisih, tulis penyebabnya sebelum menutup shift.')
    onDone(counted, note.trim())
  }
  return (
    <Dialog
      title="Hitung isi laci"
      width={620}
      onClose={onClose}
      footer={
        <Button variant="pay" className="min-h-14! w-full text-lg" onClick={submit}>
          Tutup shift dengan {rupiah(counted)}
        </Button>
      }
    >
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
          <p className={`wide text-xl ${gap < 0 ? 'text-fiesta' : ''}`}>{gapText(gap)}</p>
          <Field label="Catatan" error={error} className="mt-5">
            {(p) => <textarea {...p} rows={3} className="field py-2" value={note} onChange={(e) => { setNote(e.target.value); setError('') }} />}
          </Field>
        </div>
      </div>
    </Dialog>
  )
}

export default function Shift() {
  const { shift, shifts, sales, closeShift, cart } = useShop()
  const navigate = useNavigate()
  const [dialog, setDialog] = useState(null)
  const cash = useMemo(() => (shift ? shiftCash(shift, sales) : null), [shift, sales])
  if (!shift) return null
  const mine = sales.filter((s) => s.shiftId === shift.id)

  const rows = [
    ['Kas awal', shift.openingCash],
    ['Penjualan dan pelunasan tunai', cash.cashIn],
    ['Retur tunai', -cash.cashOut],
    ...shift.moves.map((m) => [m.reason, m.type === 'masuk' ? m.amount : -m.amount]),
  ]

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-6 sm:py-8 xl:px-6">
      <PageHead title="Shift" note={`${shift.cashier}, dibuka ${friendlyDate(shift.openedAt).toLowerCase()}`}>
        <Button onClick={() => setDialog('move')}>Catat uang laci</Button>
        <Button variant="pay" onClick={() => setDialog('close')} disabled={cart.lines.length > 0}>
          Tutup shift
        </Button>
      </PageHead>
      {cart.lines.length > 0 && <p className="mb-6">Selesaikan atau tahan nota yang terbuka di kasir sebelum menutup shift.</p>}

      <div className="grid gap-x-16 gap-y-10 md:grid-cols-2">
        <section aria-labelledby="laci">
          <h2 id="laci" className="text-lg font-semibold">
            Uang yang seharusnya ada di laci
          </h2>
          <Money value={cash.expected} className="wide mt-1 block text-[clamp(2rem,1.4rem+2.8vw,3.4rem)]" />
          <p className="mt-3 text-soft">{mine.length} nota di shift ini. Pembayaran nontunai tidak masuk hitungan laci.</p>
        </section>
        <dl className="self-end">
          {rows.map(([k, v], i) => (
            <div key={i} className="flex justify-between gap-4 border-t border-line py-2.5 last:border-b">
              <dt className="min-w-0">{k}</dt>
              <dd className="shrink-0 font-semibold">{i === 0 ? rupiah(v) : signed(v)}</dd>
            </div>
          ))}
        </dl>
      </div>

      <section aria-labelledby="riwayat" className="mt-14">
        <h2 id="riwayat" className="wide mb-3 text-xl">
          Shift sebelumnya
        </h2>
        {shifts.length === 0 ? (
          <p className="text-soft">Belum ada shift yang ditutup. Hasil hitungan laci akan tersimpan di sini.</p>
        ) : (
          <ul className="border-t border-edge">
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
                <span className={s.counted < s.expected ? 'font-semibold text-fiesta' : ''}>
                  {gapText(s.counted - s.expected)}
                  {s.note && <span className="block text-sm font-normal text-soft">{s.note}</span>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {dialog === 'move' && <MoveDialog available={cash.expected} onClose={() => setDialog(null)} />}
      {dialog === 'close' && (
        <CloseDialog
          expected={cash.expected}
          onClose={() => setDialog(null)}
          onDone={(counted, note) => {
            closeShift(counted, note)
            navigate('/')
          }}
        />
      )}
    </div>
  )
}
