import { useState } from 'react'
import { Button, Dialog, Field } from '../../components/ui'
import { useShop } from '../../store/useShop'
import { useUi } from '../../store/useUi'

const REASONS = {
  pembeli: ['Salah pilih barang', 'Ingin ganti alamat atau pengiriman', 'Ingin ganti cara bayar', 'Tidak jadi beli'],
  toko: ['Pembayaran tidak masuk', 'Barang rusak saat dicek', 'Alamat tidak bisa dijangkau', 'Paket kembali ke toko'],
}
const OTHER = 'Alasan lain'

export default function CancelDialog({ order, by, onClose }) {
  const cancelOrder = useShop((s) => s.cancelOrder)
  const toast = useUi((s) => s.toast)
  const [reason, setReason] = useState('')
  const [detail, setDetail] = useState('')
  const [error, setError] = useState('')
  const paid = Boolean(order.saleNo)
  const draft = order.status === 'draf'

  const submit = (close) => {
    const text = reason === OTHER ? detail.trim() : reason
    if (!text) return setError(reason ? 'Tulis alasannya.' : 'Pilih satu alasan.')
    const ok = cancelOrder(order.id, text)
    toast(ok ? `${order.no} dibatalkan.${draft ? '' : ' Stok barang kembali.'}` : `${order.no} sudah berubah status, jadi tidak bisa dibatalkan.`)
    close()
  }
  return (
    <Dialog
      title={`Batalkan ${order.no}?`}
      width={480}
      onClose={onClose}
      footer={(close) => (
        <div className="flex flex-wrap justify-end gap-2">
          <Button onClick={close}>Tidak jadi</Button>
          <Button variant="warn" onClick={() => submit(close)}>
            Batalkan pesanan
          </Button>
        </div>
      )}
    >
      {(paid || order.claimed) && (
        <p className="mb-4 rounded-ctl bg-sunken px-4 py-3">
          {by === 'pembeli' ? 'Toko perlu mengembalikan uang yang sudah Anda bayar. Aplikasi ini hanya mencatatnya.' : 'Kembalikan uang pembeli lewat cara bayar yang sama. Aplikasi ini hanya mencatatnya.'}
        </p>
      )}
      <fieldset aria-describedby={error ? 'alasan-salah' : undefined}>
        <legend className="mb-1 font-semibold">Alasan pembatalan</legend>
        {[...REASONS[by], OTHER].map((r) => (
          <label key={r} className="flex min-h-12 cursor-pointer items-center gap-3 border-b border-line">
            <input
              type="radio"
              name="alasan"
              className="size-5 accent-pine"
              checked={reason === r}
              onChange={() => {
                setReason(r)
                setError('')
              }}
            />
            {r}
          </label>
        ))}
      </fieldset>
      {reason === OTHER && (
        <Field label="Tulis alasannya" className="mt-4">
          {(p) => <input {...p} className="field" maxLength={120} autoComplete="off" value={detail} onChange={(e) => { setDetail(e.target.value); setError('') }} />}
        </Field>
      )}
      {error && (
        <p id="alasan-salah" role="alert" className="mt-3 text-alert">
          {error}
        </p>
      )}
    </Dialog>
  )
}
