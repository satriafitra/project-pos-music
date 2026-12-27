import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowsLeftRightIcon,
  CaretDownIcon,
  MinusIcon,
  PauseIcon,
  PlusIcon,
  TrashIcon,
  UserIcon,
} from '@phosphor-icons/react'
import clsx from 'clsx'
import { Button, Confirm, Field, IconButton, MoneyInput, Segmented } from '../../components/ui'
import Money from '../../components/Money'
import Strings from '../../components/Strings'
import Vinyl from '../../components/Vinyl'
import { rupiah } from '../../lib/format'
import { cartTotals, lineGross, lineTotal } from '../../lib/pricing'
import { stockOf, variantOf } from '../../lib/variants'
import { useShop } from '../../store/useShop'
import { useUi } from '../../store/useUi'
import CustomerPicker from './CustomerPicker'
import TradeInDialog from './TradeInDialog'
import HoldDialog from './HoldDialog'

const DISC_TYPES = [
  { id: 'rp', label: 'Rp' },
  { id: 'pct', label: '%' },
]

function DiscountInput({ label, disc, onChange, max }) {
  return (
    <Field label={label} hint={disc.type === 'pct' ? 'Maksimal 100%' : `Maksimal ${rupiah(max)}`}>
      {(p) => (
        <div className="flex gap-2">
          <Segmented label="Jenis potongan" options={DISC_TYPES} value={disc.type} onChange={(type) => onChange({ type, value: 0 })} />
          {disc.type === 'rp' ? (
            <MoneyInput {...p} className="min-w-0 flex-1" value={disc.value} onChange={(v) => onChange({ type: 'rp', value: Math.min(v, max) })} />
          ) : (
            <input
              {...p}
              inputMode="numeric"
              className="field min-w-0 flex-1"
              placeholder="0"
              value={disc.value || ''}
              onChange={(e) => onChange({ type: 'pct', value: Math.min(100, Number(e.target.value.replace(/\D/g, '')) || 0) })}
            />
          )}
        </div>
      )}
    </Field>
  )
}

function Line({ line, maxQty }) {
  const [open, setOpen] = useState(false)
  const update = useShop((s) => s.updateLine)
  const remove = useShop((s) => s.removeLine)
  const gross = lineGross(line)
  const net = lineTotal(line)
  const single = Boolean(line.serial || line.jobId)

  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -24, transition: { duration: 0.14 } }}
      transition={{ duration: 0.22 }}
      className="border-b border-line py-3"
    >
      <div className="flex items-start gap-2">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="group flex min-h-11 min-w-0 flex-1 flex-col text-left"
        >
          <span className="font-semibold leading-snug group-hover:underline">
            {line.name}
            <CaretDownIcon
              weight="bold"
              size={12}
              aria-hidden="true"
              className={clsx('ml-1.5 inline transition-transform', open && 'rotate-180')}
            />
          </span>
          <span className="slim text-sm text-soft">{line.serial ? `SN ${line.serial}` : line.sku}</span>
          {line.variantLabel && <span className="text-sm">{line.variantLabel}</span>}
        </button>
        <div className="shrink-0 text-right">
          <p className="font-semibold">{rupiah(net)}</p>
          {net < gross && <p className="text-sm text-soft line-through">{rupiah(gross)}</p>}
        </div>
      </div>
      <div className="mt-1 flex items-center justify-between">
        {single ? (
          <span className="text-sm text-soft">{line.jobId ? 'Jasa' : '1 unit'}</span>
        ) : (
          <div className="flex items-center rounded-ctl border border-edge">
            <IconButton
              label={`Kurangi ${line.name}`}
              icon={MinusIcon}
              size={15}
              disabled={line.qty <= 1}
              onClick={() => update(line.key, { qty: line.qty - 1 })}
            />
            <span className="w-8 text-center font-semibold" aria-label={`Jumlah ${line.qty}`}>
              {line.qty}
            </span>
            <IconButton
              label={`Tambah ${line.name}`}
              icon={PlusIcon}
              size={15}
              disabled={line.qty >= maxQty}
              onClick={() => update(line.key, { qty: line.qty + 1 })}
            />
          </div>
        )}
        <IconButton label={`Hapus ${line.name}`} icon={TrashIcon} size={18} onClick={() => remove(line.key)} />
      </div>
      {open && (
        <div className="mt-2">
          <DiscountInput label="Potongan barang ini" disc={line.disc} max={gross} onChange={(disc) => update(line.key, { disc })} />
        </div>
      )}
    </motion.li>
  )
}

export default function Ticket({ onPay, className }) {
  const cart = useShop((s) => s.cart)
  const held = useShop((s) => s.held)
  const settings = useShop((s) => s.settings)
  const products = useShop((s) => s.products)
  const customers = useShop((s) => s.customers)
  const patchCart = useShop((s) => s.patchCart)
  const clearCart = useShop((s) => s.clearCart)
  const ring = useUi((s) => s.ring)
  const [dialog, setDialog] = useState(null)
  const [showDisc, setShowDisc] = useState(false)
  const totals = cartTotals(cart, settings)
  const customer = customers.find((c) => c.id === cart.customerId)
  const empty = cart.lines.length === 0

  return (
    <section aria-label="Nota" className={clsx('flex min-h-0 flex-col bg-panel', className)}>
      <div aria-hidden="true" className="stripes h-3.5 shrink-0" />
      <div className="flex items-center gap-1 py-2 pl-5 pr-3">
        <button
          type="button"
          onClick={() => setDialog('customer')}
          className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-ctl text-left font-semibold hover:underline"
        >
          <UserIcon weight="bold" size={18} aria-hidden="true" className="shrink-0" />
          <span className="truncate">{customer ? customer.name : 'Pilih pelanggan'}</span>
        </button>
        <Button variant="quiet" icon={PauseIcon} className="px-3!" onClick={() => setDialog('hold')} disabled={empty && !held.length}>
          Tahan{held.length > 0 && ` (${held.length})`}
        </Button>
        <IconButton label="Kosongkan nota" icon={TrashIcon} disabled={empty} onClick={() => setDialog('clear')} />
      </div>

      <div className="thin-scroll min-h-0 flex-1 overflow-y-auto px-5">
        {empty ? (
          <div className="flex flex-col items-center py-8 text-center">
            <Vinyl className="size-44 max-h-[26vh] max-w-[26vh]" />
            <p className="wide mt-6 text-2xl">Nota kosong</p>
            <p className="mt-1 max-w-64 text-soft">Ketuk barang di katalog, atau pindai barcode dari kolom cari.</p>
          </div>
        ) : (
          <ul>
            <AnimatePresence initial={false}>
              {cart.lines.map((l) => {
                const p = products.find((x) => x.id === l.productId)
                return <Line key={l.key} line={l} maxQty={p ? stockOf(p, variantOf(p, l.variantId)) : 1} />
              })}
            </AnimatePresence>
          </ul>
        )}
        {!empty && showDisc && (
          <div className="py-4">
            <DiscountInput
              label="Potongan seluruh nota"
              disc={cart.discount}
              max={totals.subtotal}
              onChange={(discount) => patchCart({ discount })}
            />
          </div>
        )}
      </div>

      <div className="relative shrink-0">
        <Strings trigger={ring.n} index={ring.index} strum={ring.strum} className="w-full text-pine" />
        <span aria-hidden="true" className="absolute -left-3.5 top-1/2 hidden size-7 -translate-y-1/2 rounded-full bg-paper lg:block" />
        <span aria-hidden="true" className="absolute -right-3.5 top-1/2 hidden size-7 -translate-y-1/2 rounded-full bg-paper lg:block" />
      </div>

      <div className="px-5 pb-5">
        <div className="flex flex-wrap gap-x-1">
          <Button variant="quiet" className="-ml-3 px-3! text-sm" disabled={empty} aria-expanded={showDisc} onClick={() => setShowDisc(!showDisc)}>
            Potongan nota
          </Button>
          <Button variant="quiet" icon={ArrowsLeftRightIcon} className="px-3! text-sm" disabled={empty} onClick={() => setDialog('trade')}>
            Tukar tambah
          </Button>
        </div>
        <dl className="mt-1 space-y-1 text-[15px]">
          {totals.discount > 0 && (
            <div className="flex justify-between">
              <dt className="text-soft">Potongan</dt>
              <dd>-{rupiah(totals.discount)}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-soft">
              {settings.priceIncludesTax ? 'Termasuk PPN' : 'PPN'} {settings.ppn}%
            </dt>
            <dd>{rupiah(totals.tax)}</dd>
          </div>
          {totals.tradeIn > 0 && (
            <div className="flex justify-between gap-3">
              <dt className="min-w-0 truncate text-soft">Tukar tambah, {cart.tradeIn.name}</dt>
              <dd className="shrink-0">-{rupiah(totals.tradeIn)}</dd>
            </div>
          )}
        </dl>
        <div className="mt-3 flex items-baseline justify-between gap-3">
          <span className="font-semibold">Total</span>
          <Money value={totals.due} className="wide text-[clamp(1.7rem,1.3rem+1vw,2.3rem)]" />
        </div>
        <Button variant="pay" className="mt-3 min-h-14! w-full text-lg" disabled={empty} onClick={onPay}>
          Bayar{totals.count > 0 && ` ${totals.count} barang`}
        </Button>
      </div>

      {dialog === 'customer' && <CustomerPicker onClose={() => setDialog(null)} />}
      {dialog === 'trade' && <TradeInDialog onClose={() => setDialog(null)} max={totals.total} />}
      {dialog === 'hold' && <HoldDialog onClose={() => setDialog(null)} />}
      {dialog === 'clear' && (
        <Confirm
          title="Kosongkan nota?"
          body={`${totals.count} barang akan dikeluarkan dari nota. Stok tidak berubah.`}
          action="Kosongkan nota"
          onConfirm={clearCart}
          onClose={() => setDialog(null)}
        />
      )}
    </section>
  )
}
