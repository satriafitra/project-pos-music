import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { addDays, format } from 'date-fns'
import { PencilSimpleIcon, PlusIcon, TrashIcon } from '@phosphor-icons/react'
import { Button, Confirm, Empty, IconButton, PageHead, Segmented, Tag } from '../components/ui'
import Discounts from '../features/promo/Discounts'
import VoucherForm from '../features/promo/VoucherForm'
import VoucherTicket from '../features/shop/VoucherTicket'
import { number, rupiah } from '../lib/format'
import { usesOf, VOUCHER_STATES, voucherState } from '../lib/vouchers'
import { useShop } from '../store/useShop'
import { useUi } from '../store/useUi'

const VIEWS = [
  { id: 'voucher', label: 'Voucher' },
  { id: 'diskon', label: 'Diskon barang' },
]
const day = (d) => format(d, 'yyyy-MM-dd')
const blank = () => ({ code: '', type: 'pct', value: 10, max: 0, min: 0, scope: 'semua', quota: 50, perBuyer: 1, from: day(new Date()), until: day(addDays(new Date(), 30)), active: true })

function VoucherCard({ voucher, onEdit, onRemove }) {
  const orders = useShop((s) => s.orders)
  const products = useShop((s) => s.products)
  const saveVoucher = useShop((s) => s.saveVoucher)
  const toast = useUi((s) => s.toast)
  const used = usesOf(voucher, orders)
  const state = voucherState(voucher, orders)
  const given = orders
    .filter((o) => o.voucher?.id === voucher.id && o.status !== 'draf' && o.status !== 'dibatalkan')
    .reduce((s, o) => s + o.voucher.cut + o.voucher.shipCut, 0)
  return (
    <motion.li layout="position" transition={{ duration: 0.25 }} className="overflow-hidden rounded-panel bg-panel shadow-soft">
      <VoucherTicket voucher={voucher} products={products} off={state !== 'aktif'} className="border-b border-line" />
      <div className="px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Tag tone={state === 'aktif' ? 'done' : 'plain'}>{VOUCHER_STATES[state]}</Tag>
          <span className="text-soft">
            <strong className="text-ink">{number(used)}</strong> dari {number(voucher.quota)} terpakai
          </span>
        </div>
        <div aria-hidden="true" className="mt-2.5 h-3 rounded-full bg-sunken">
          <motion.div className="h-full origin-left rounded-full bg-fern" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.5 }} style={{ width: `${Math.min(100, (used / voucher.quota) * 100)}%` }} />
        </div>
        <p className="mt-2.5 text-soft">
          Potongan diberikan {rupiah(given)}. Tiap pembeli bisa {voucher.perBuyer} kali.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button icon={PencilSimpleIcon} onClick={onEdit} aria-label={`Ubah ${voucher.code}`}>
            Ubah
          </Button>
          <Button
            aria-label={`${voucher.active ? 'Matikan' : 'Aktifkan'} ${voucher.code}`}
            onClick={() => {
              saveVoucher({ ...voucher, active: !voucher.active })
              toast(`${voucher.code} ${voucher.active ? 'dimatikan' : 'aktif lagi'}.`)
            }}
          >
            {voucher.active ? 'Matikan' : 'Aktifkan'}
          </Button>
          {used === 0 && (
            <IconButton icon={TrashIcon} onClick={onRemove} label={`Hapus ${voucher.code}`} className="ml-auto" />
          )}
        </div>
      </div>
    </motion.li>
  )
}

export default function Promo() {
  const vouchers = useShop((s) => s.vouchers)
  const orders = useShop((s) => s.orders)
  const discounted = useShop((s) => s.products.filter((p) => p.price > 0 && p.discount > 0).length)
  const removeVoucher = useShop((s) => s.removeVoucher)
  const toast = useUi((s) => s.toast)
  const [params, setParams] = useSearchParams()
  const [editing, setEditing] = useState(null)
  const [removing, setRemoving] = useState(null)
  const view = params.get('bagian') === 'diskon' ? 'diskon' : 'voucher'
  const live = vouchers.filter((v) => voucherState(v, orders) === 'aktif').length

  return (
    <div className="mx-auto max-w-[1300px] px-4 py-6 sm:py-8 xl:px-6">
      <PageHead title="Promo" note={`${live} voucher berjalan, ${discounted} barang sedang diskon`}>
        <Button variant="main" icon={PlusIcon} onClick={() => setEditing(blank())}>
          Buat voucher
        </Button>
      </PageHead>
      <Segmented label="Bagian promo" options={VIEWS} value={view} onChange={(id) => setParams(id === 'diskon' ? { bagian: id } : {}, { replace: true })} className="mb-6 max-sm:w-full" />
      {view === 'diskon' ? (
        <Discounts />
      ) : vouchers.length === 0 ? (
        <Empty title="Belum ada voucher" body="Tentukan kode, besar potongan, dan jumlahnya. Voucher aktif langsung tampil di toko pembeli.">
          <Button variant="main" onClick={() => setEditing(blank())}>
            Buat voucher pertama
          </Button>
        </Empty>
      ) : (
        <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {vouchers.map((v) => (
            <VoucherCard key={v.id} voucher={v} onEdit={() => setEditing(v)} onRemove={() => setRemoving(v)} />
          ))}
        </ul>
      )}
      {editing && <VoucherForm voucher={editing} onClose={() => setEditing(null)} />}
      {removing && (
        <Confirm
          title={`Hapus ${removing.code}?`}
          body="Voucher ini belum pernah dipakai, jadi tidak ada pesanan yang berubah."
          action="Hapus voucher"
          onConfirm={() => toast(removeVoucher(removing.id) ? `${removing.code} dihapus.` : `${removing.code} baru saja dipakai, jadi tidak bisa dihapus.`)}
          onClose={() => setRemoving(null)}
        />
      )}
    </div>
  )
}
