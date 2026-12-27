import { PrinterIcon } from '@phosphor-icons/react'
import { Button, Dialog } from '../../components/ui'
import Strings from '../../components/Strings'
import { rupiah } from '../../lib/format'
import { outstandingOf } from '../../lib/pricing'
import { useUi } from '../../store/useUi'
import Receipt from './Receipt'

export default function DoneDialog({ sale, onClose }) {
  const ring = useUi((s) => s.ring)
  const rest = outstandingOf(sale)
  return (
    <Dialog
      title={rest > 0 ? 'DP tercatat' : 'Lunas'}
      width={440}
      onClose={onClose}
      footer={(close) => (
        <div className="grid grid-cols-2 gap-2">
          <Button icon={PrinterIcon} onClick={() => window.print()}>
            Cetak struk
          </Button>
          <Button variant="main" onClick={close}>
            Nota berikutnya
          </Button>
        </div>
      )}
    >
      {sale.change > 0 && (
        <p className="mb-3">
          Kembalian <strong className="wide block text-3xl">{rupiah(sale.change)}</strong>
        </p>
      )}
      {rest > 0 && <p className="mb-3">Sisa {rupiah(rest)} bisa dilunasi dari halaman Transaksi.</p>}
      <Strings trigger={ring.n} strum className="-mx-5 w-[calc(100%+2.5rem)] text-pine" />
      <div className="-mx-5 -mb-5 bg-sunken px-6 pb-6">
        <div className="receipt-feed">
          <Receipt sale={sale} />
        </div>
      </div>
    </Dialog>
  )
}
