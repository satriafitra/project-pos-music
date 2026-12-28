import { useState } from 'react'
import { addHours } from 'date-fns'
import { QRCodeSVG } from 'qrcode.react'
import { CopyIcon } from '@phosphor-icons/react'
import { Field } from '../../components/ui'
import { formatDate, rupiah } from '../../lib/format'
import { useShop } from '../../store/useShop'
import { useUi } from '../../store/useUi'

/* One thing to type into a banking app, with its own copy button. */
function CopyRow({ label, value, copyText, copyLabel, note, big }) {
  const toast = useUi((s) => s.toast)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(String(copyText))
      toast(`${label} disalin.`)
    } catch {
      toast(`${label}: ${copyText}`)
    }
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-coal/25 py-3.5">
      <div className="min-w-0">
        <p className="text-sm">{label}</p>
        <p className={big ? 'wide text-[clamp(1.7rem,1.2rem+2vw,2.5rem)]' : 'wide text-2xl [overflow-wrap:anywhere]'}>{value}</p>
        {note && <p className="text-sm">{note}</p>}
      </div>
      <button type="button" aria-label={copyLabel} onClick={copy} className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-coal px-4 font-semibold transition-colors hover:bg-coal hover:text-cream">
        <CopyIcon weight="bold" size={17} aria-hidden="true" />
        Salin
      </button>
    </div>
  )
}

/* What the buyer still has to pay, set out in the order they need it. */
export default function PayBox({ order }) {
  const settings = useShop((s) => s.settings)
  const claimPaid = useShop((s) => s.claimPaid)
  const toast = useUi((s) => s.toast)
  const [sender, setSender] = useState('')
  const [ref, setRef] = useState('')
  const bank = settings.bank ?? {}
  const hasBank = Boolean(bank.name || bank.number || bank.holder)
  const deadline = addHours(new Date(order.at), order.payHours ?? settings.payHours ?? 24)
  const overdue = !order.claimed && Date.now() > deadline.getTime()
  const until = formatDate(deadline, 'd MMM yyyy, HH.mm')
  const proof = [order.paymentProof?.sender && `Pengirim: ${order.paymentProof.sender}`, order.paymentProof?.ref && `Catatan: ${order.paymentProof.ref}`].filter(Boolean)
  const holder = [bank.name, bank.holder && `a.n. ${bank.holder}`].filter(Boolean).join(' ')

  return (
    <section aria-labelledby="bayar" className="sleeve-actions min-w-0 rounded-panel bg-amber px-5 py-6 text-coal sm:px-8 sm:py-7">
      <h2 id="bayar" className="wide text-2xl">
        {order.payment === 'qris' ? 'Bayar dengan QRIS' : 'Transfer ke toko'}
      </h2>
      {!order.claimed && <p className="mt-1">{overdue ? `Batas waktunya lewat ${until}. Hubungi toko sebelum membayar.` : `Paling lambat ${until}.`}</p>}

      <div className="mt-2">
        <CopyRow big label="Nominal" value={rupiah(order.total)} copyText={order.total} copyLabel="Salin nominal" />
        {order.payment !== 'qris' && bank.number && <CopyRow label="Nomor rekening" value={bank.number} copyText={bank.number} copyLabel="Salin nomor rekening" note={holder} />}
      </div>
      {order.payment === 'qris' ? (
        <div className="mt-5 flex flex-wrap items-center gap-5">
          <div className="rounded-ctl bg-white p-3">
            <QRCodeSVG value={`CONTOH-BUKAN-QRIS|${order.no}|${order.total}`} size={160} fgColor="#2a1a11" title="Kode QR contoh" />
          </div>
          <p className="min-w-44 flex-1">Kode QR contoh, tidak bisa dibayar. Penjual perlu menyambungkan penyedia QRIS untuk memakai kode asli.</p>
        </div>
      ) : (
        <>
          {hasBank && !bank.number && <p className="mt-4 font-semibold">{holder}</p>}
          {(settings.bankInfo || !hasBank) && <p className="mt-4 max-w-[60ch] whitespace-pre-line">{settings.bankInfo || 'Penjual belum mengisi rekening di Pengaturan. Di toko contoh ini tidak ada uang yang perlu ditransfer.'}</p>}
        </>
      )}

      {order.claimed ? (
        <div role="status" className="mt-5">
          <p className="font-semibold">Menunggu dicek kasir. Anda tidak perlu melakukan apa-apa lagi.</p>
          {proof.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      ) : (
        <form
          className="mt-3"
          onSubmit={(e) => {
            e.preventDefault()
            claimPaid(order.id, { sender, ref })
            toast('Konfirmasi pembayaran dikirim ke kasir.')
          }}
        >
          <details>
            <summary className="flex min-h-11 w-fit items-center font-semibold underline underline-offset-4">Tambah catatan pembayaran (boleh kosong)</summary>
            <div className="grid gap-3 pb-2 pt-1 sm:grid-cols-2">
              <Field label="Pengirim atau bank asal">{(p) => <input {...p} className="field" maxLength={60} placeholder="Mis. BCA a.n. Budi" value={sender} onChange={(e) => setSender(e.target.value)} />}</Field>
              <Field label="Nomor referensi atau jam">{(p) => <input {...p} className="field" maxLength={60} placeholder="Mis. ref 8291" value={ref} onChange={(e) => setRef(e.target.value)} />}</Field>
            </div>
          </details>
          <button type="submit" className="mt-3 min-h-14 w-full rounded-full bg-green px-7 text-lg font-semibold text-cream transition-[background-color,transform] hover:bg-coal active:scale-[0.98] sm:w-auto">
            Saya sudah bayar
          </button>
        </form>
      )}
    </section>
  )
}
