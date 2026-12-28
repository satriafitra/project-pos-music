import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { CopyIcon, TrashIcon } from '@phosphor-icons/react'
import { Button, Dialog, Field, IconButton, MoneyInput, Segmented } from '../../components/ui'
import Money from '../../components/Money'
import { rupiah } from '../../lib/format'
import { cashSuggestions, METHODS, methodLabel, QRIS_LIMIT } from '../../lib/pricing'
import { useShop } from '../../store/useShop'
import { useUi } from '../../store/useUi'

const MIN_DP = 0.2
const REF_HINT = {
  kartu: 'Mis. BCA 4 digit akhir atau kode approval EDC',
  transfer: 'Mis. BCA a.n. Budi atau nomor referensi',
  qris: 'Mis. RRN atau nama e-wallet',
}

export default function PayDialog({ due, title = 'Pembayaran', allowDeposit, depositHint, onClose, onDone }) {
  const settings = useShop((s) => s.settings)
  const toast = useUi((s) => s.toast)
  const [payments, setPayments] = useState([])
  const [method, setMethod] = useState('tunai')
  const paid = payments.reduce((s, p) => s + p.amount, 0)
  const left = due - paid
  const [amount, setAmount] = useState(due)
  const [ref, setRef] = useState('')
  const [error, setError] = useState('')
  const change = method === 'tunai' ? Math.max(0, amount - left) : 0
  const covers = amount >= left
  const bank = settings.bank ?? {}
  const hasBank = Boolean(bank.name || bank.number || bank.holder)

  const copy = async (text, label) => {
    try {
      await navigator.clipboard.writeText(String(text))
      toast(`${label} disalin.`)
    } catch {
      toast(`${label}: ${text}`)
    }
  }

  const choose = (m) => {
    setMethod(m)
    setError('')
    setRef('')
    setAmount(m === 'qris' ? Math.min(left, QRIS_LIMIT) : left)
  }

  const problem = () => {
    if (left > 0 && !amount) return 'Isi jumlah yang dibayar.'
    if (method === 'qris' && amount > QRIS_LIMIT) return `QRIS dibatasi ${rupiah(QRIS_LIMIT)} per transaksi. Bagi pembayaran atau pakai metode lain.`
    if (method !== 'tunai' && amount > left) return `Pembayaran ${methodLabel(method)} tidak boleh lebih dari sisa ${rupiah(left)}.`
    return ''
  }

  const entry = () => ({
    method,
    amount: Math.min(amount, left),
    tendered: amount,
    ...(method !== 'tunai' && ref.trim() ? { ref: ref.trim() } : {}),
  })

  const finish = () => {
    const p = problem()
    setError(p)
    if (p) return
    onDone(left > 0 ? [...payments, entry()] : payments, change)
  }

  const addPart = () => {
    const p = problem()
    setError(p)
    if (p) return
    const next = [...payments, entry()]
    const rest = due - next.reduce((s, x) => s + x.amount, 0)
    setPayments(next)
    setRef('')
    setAmount(method === 'qris' ? Math.min(rest, QRIS_LIMIT) : rest)
  }

  const dropPart = (i) => {
    const next = payments.filter((_, k) => k !== i)
    const rest = due - next.reduce((s, x) => s + x.amount, 0)
    setPayments(next)
    setAmount(method === 'qris' ? Math.min(rest, QRIS_LIMIT) : rest)
    setError('')
  }

  const deposit = () => {
    const p = problem()
    const total = paid + Math.min(amount, left)
    if (p) return setError(p)
    if (total < due * MIN_DP) return setError(`DP minimal 20%, yaitu ${rupiah(Math.ceil(due * MIN_DP))}.`)
    onDone([...payments, entry()], 0)
  }

  return (
    <Dialog
      title={title}
      width={760}
      onClose={onClose}
      footer={
        covers || left <= 0 ? (
          <Button variant="pay" className="min-h-14! w-full text-lg" onClick={finish}>
            {change > 0 ? `Selesai, kembali ${rupiah(change)}` : 'Selesaikan pembayaran'}
          </Button>
        ) : (
          <div className="flex flex-wrap justify-end gap-2">
            {allowDeposit && <Button onClick={deposit}>Simpan sebagai DP</Button>}
            <Button variant="main" onClick={addPart}>
              Catat, lalu bayar sisanya
            </Button>
          </div>
        )
      }
    >
      <div className="grid gap-x-8 gap-y-6 md:grid-cols-[1fr_260px]">
        <div className="min-w-0 space-y-5">
          <Segmented label="Metode pembayaran" options={METHODS} value={method} onChange={choose} className="grid! w-full grid-cols-2 sm:grid-cols-4 [&>button]:px-1! [&>button]:whitespace-normal!" />
          <Field label={method === 'tunai' ? 'Uang diterima' : 'Jumlah dibayar'} error={error}>
            {(p) => <MoneyInput {...p} value={amount} onChange={(v) => { setAmount(v); setError('') }} />}
          </Field>
          {method === 'tunai' && left > 0 && (
            <div className="flex flex-wrap gap-2">
              {cashSuggestions(left).map((v, i) => (
                <Button key={v} onClick={() => setAmount(v)}>
                  {i === 0 ? 'Uang pas' : rupiah(v)}
                </Button>
              ))}
            </div>
          )}
          {method === 'qris' && (
            <div className="flex flex-wrap items-center gap-5">
              <div className="rounded-ctl bg-white p-3">
                <QRCodeSVG value={`CONTOH-BUKAN-QRIS|${amount}`} size={148} fgColor="#2a1a11" title="Kode QR contoh" />
              </div>
              <p className="min-w-40 flex-1 text-soft">
                Kode QR contoh, tidak bisa dibayar. Sambungkan penyedia QRIS toko Anda untuk memakai kode asli.
              </p>
            </div>
          )}
          {method === 'kartu' && <p className="text-soft">Gesek atau tempel kartu di mesin EDC, lalu selesaikan setelah struk EDC keluar.</p>}
          {method === 'transfer' && (
            <div className="space-y-2">
              {hasBank ? (
                <div className="rounded-ctl bg-sunken px-4 py-3 text-sm">
                  <p className="font-semibold">{bank.name || 'Rekening toko'}</p>
                  {bank.number && (
                    <div className="mt-0.5 flex flex-wrap items-center justify-between gap-2">
                      <span className="wide text-lg tracking-wide">{bank.number}</span>
                      <button
                        type="button"
                        onClick={() => copy(bank.number, 'Nomor rekening')}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-panel px-3 text-sm font-semibold text-ink transition-colors hover:bg-line"
                      >
                        <CopyIcon weight="bold" size={15} aria-hidden="true" />
                        Salin
                      </button>
                    </div>
                  )}
                  {bank.holder && <p className="text-soft">a.n. {bank.holder}</p>}
                  {settings.bankInfo && <p className="mt-1.5 whitespace-pre-line text-soft">{settings.bankInfo}</p>}
                </div>
              ) : (
                settings.bankInfo && <p className="whitespace-pre-line rounded-ctl bg-sunken px-4 py-3 text-sm">{settings.bankInfo}</p>
              )}
              <p className="text-soft">Cek mutasi rekening toko sebelum menyelesaikan pembayaran.</p>
            </div>
          )}
          {method !== 'tunai' && left > 0 && (
            <Field label="Catatan / referensi (boleh kosong)" hint="Tercetak di struk dan membantu rekonsiliasi shift">
              {(p) => <input {...p} className="field" autoComplete="off" maxLength={60} placeholder={REF_HINT[method]} value={ref} onChange={(e) => setRef(e.target.value)} />}
            </Field>
          )}
          {!allowDeposit && depositHint && !covers && <p className="text-sm text-soft">{depositHint}</p>}
        </div>

        <div className="order-first md:order-last">
          <p className="text-soft">{payments.length ? 'Sisa tagihan' : 'Total tagihan'}</p>
          <Money value={Math.max(0, left)} className="wide text-3xl" />
          {payments.length > 0 && (
            <ul className="mt-4 divide-y divide-line border-y border-line">
              {payments.map((p, i) => (
                <li key={i} className="flex items-center justify-between py-1.5">
                  <span className="min-w-0 pr-2">
                    <span className="block text-sm text-soft">
                      {methodLabel(p.method)}
                      {p.ref && ` • ${p.ref}`}
                    </span>
                    {rupiah(p.amount)}
                  </span>
                  <IconButton label={`Hapus pembayaran ${methodLabel(p.method)}`} icon={TrashIcon} size={18} onClick={() => dropPart(i)} />
                </li>
              ))}
            </ul>
          )}
          {change > 0 && (
            <div className="mt-4">
              <p className="text-soft">Kembalian</p>
              <Money value={change} className="wide text-2xl" />
            </div>
          )}
        </div>
      </div>
    </Dialog>
  )
}
