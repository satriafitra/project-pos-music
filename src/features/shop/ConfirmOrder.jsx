import { useState } from 'react'
import { Button, Dialog } from '../../components/ui'
import { rupiah } from '../../lib/format'
import { methodLabel } from '../../lib/pricing'
import Destination from './Destination'
import ProductPhoto from './ProductPhoto'

/* Two steps before an order is sent: first what is in it, then the one thing that cannot be taken back quietly, the amount. */
export default function ConfirmOrder({ quote, address, payment, pickup, onPlace, onClose }) {
  const [sure, setSure] = useState(false)
  const { totals, lines, shipping } = quote
  return (
    <Dialog
      title={sure ? 'Kirim pesanan ke toko?' : 'Sudah benar semua?'}
      width={460}
      onClose={onClose}
      footer={(close) => (
        <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-2">
          <Button onClick={sure ? () => setSure(false) : close}>{sure ? 'Kembali' : 'Ubah dulu'}</Button>
          {sure ? (
            <Button variant="pay" onClick={onPlace}>
              Ya, pesan sekarang
            </Button>
          ) : (
            <Button variant="main" onClick={() => setSure(true)}>
              Ya, lanjutkan
            </Button>
          )}
        </div>
      )}
    >
      {sure ? (
        <>
          <p className="text-soft">Total yang dibayar</p>
          <p className="wide text-4xl">{rupiah(totals.total)}</p>
          <p className="mt-3">Setelah ini stoknya disimpan untuk Anda dan kasir menerima pesanannya.</p>
        </>
      ) : (
        <>
          <ul className="space-y-3">
            {lines.map((l) => (
              <li key={l.key} className="flex items-center gap-4">
                <ProductPhoto product={l} bare className="size-16 shrink-0 rounded-ctl" sizes="64px" />
                <div className="min-w-0">
                  <p className="font-semibold leading-snug">
                    {l.qty > 1 && `${l.qty} x `}
                    {l.name}
                  </p>
                  {l.variantLabel && <p className="text-sm text-soft">{l.variantLabel}</p>}
                </div>
              </li>
            ))}
          </ul>
          <dl className="mt-5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-3 border-t border-line pt-5 [&_dt]:text-soft">
            <dt>{pickup ? 'Diambil' : 'Dikirim'}</dt>
            <dd>
              <Destination address={address} pickup={pickup} />
            </dd>
            <dt>Lewat</dt>
            <dd>{shipping.label}</dd>
            <dt>Bayar</dt>
            <dd>{methodLabel(payment)}</dd>
          </dl>
        </>
      )}
    </Dialog>
  )
}
