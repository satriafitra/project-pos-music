import { useState } from 'react'
import clsx from 'clsx'
import { Button, Empty, Field } from '../../components/ui'
import ProductPhoto from '../shop/ProductPhoto'
import { CATEGORIES } from '../../data/categories'
import { rupiah } from '../../lib/format'
import { listPrice, netPrice } from '../../lib/variants'
import { useShop } from '../../store/useShop'
import { useUi } from '../../store/useUi'

const MAX = 90
const toPct = (v) => Math.min(MAX, Number(v.replace(/\D/g, '')) || 0)

/* The number is saved when the seller leaves the field or presses Enter, so half-typed values never reach the shop. */
function Row({ product }) {
  const setDiscount = useShop((s) => s.setDiscount)
  const toast = useUi((s) => s.toast)
  const saved = product.discount ?? 0
  const [draft, setDraft] = useState(null)
  const value = draft ?? saved
  const variant = product.variants?.[0] ?? null
  const price = netPrice({ ...product, discount: value }, variant)
  const list = listPrice(product, variant)
  const loss = price < product.cost
  const commit = () => {
    setDraft(null)
    if (draft === null || draft === saved) return
    setDiscount([product.id], draft)
    toast(draft ? `Diskon ${product.name} jadi ${draft}%.` : `Diskon ${product.name} dihapus.`)
  }
  return (
    <li className="grid grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 border-b border-line py-3 last:border-b-0 md:grid-cols-[56px_minmax(0,1.4fr)_120px_minmax(0,1fr)]">
      <ProductPhoto product={product} bare className="size-14 rounded-ctl" sizes="56px" />
      <div className="min-w-0">
        <p className="font-semibold leading-snug">{product.name}</p>
        <p className="text-sm text-soft">
          {rupiah(list)}, modal {rupiah(product.cost)}
        </p>
      </div>
      <div className="relative w-24 md:w-full">
        <input
          aria-label={`Diskon ${product.name} dalam persen`}
          inputMode="numeric"
          className="field pr-9! text-right"
          placeholder="0"
          value={value || ''}
          onChange={(e) => setDraft(toPct(e.target.value))}
          onBlur={commit}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-soft">
          %
        </span>
      </div>
      <p className="col-span-2 col-start-2 md:col-span-1 md:col-start-auto md:text-right">
        {value > 0 ? (
          <>
            Jadi <strong>{rupiah(price)}</strong>
          </>
        ) : (
          <span className="text-soft">Tanpa diskon</span>
        )}
        {loss && <span className="block text-sm font-semibold text-alert">Rugi {rupiah(product.cost - price)} per unit</span>}
      </p>
    </li>
  )
}

export default function Discounts() {
  const products = useShop((s) => s.products)
  const setDiscount = useShop((s) => s.setDiscount)
  const toast = useUi((s) => s.toast)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [bulk, setBulk] = useState(0)
  const q = query.trim().toLowerCase()
  const rows = products.filter((p) => p.price > 0 && (!category || p.category === category) && (!q || `${p.name} ${p.brand} ${p.sku}`.toLowerCase().includes(q)))

  return (
    <>
      <div className="mb-5 grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_200px_auto]">
        <Field label="Cari barang">{(p) => <input {...p} className="field" autoComplete="off" value={query} onChange={(e) => setQuery(e.target.value)} />}</Field>
        <Field label="Kategori">
          {(p) => (
            <select {...p} className="field" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">Semua kategori</option>
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          )}
        </Field>
        <form
          className="flex items-end gap-2 sm:col-span-2 lg:col-span-1"
          onSubmit={(e) => {
            e.preventDefault()
            setDiscount(
              rows.map((p) => p.id),
              bulk,
            )
            toast(bulk ? `Diskon ${bulk}% dipasang di ${rows.length} barang.` : `Diskon ${rows.length} barang dihapus.`)
          }}
        >
          <Field label="Diskon untuk semua di daftar (%)" className="min-w-0 flex-1 lg:w-56">
            {(p) => <input {...p} inputMode="numeric" className="field" placeholder="0" value={bulk || ''} onChange={(e) => setBulk(toPct(e.target.value))} />}
          </Field>
          <Button type="submit" variant="main" disabled={!rows.length}>
            {bulk ? 'Pasang' : 'Hapus diskon'}
          </Button>
        </form>
      </div>
      {rows.length === 0 ? (
        <Empty title="Tidak ada barang yang cocok" body="Ganti kategori atau kata pencarian." />
      ) : (
        <ul className={clsx('rounded-panel bg-panel px-4 shadow-soft sm:px-6')}>
          {rows.map((p) => (
            <Row key={p.id} product={p} />
          ))}
        </ul>
      )}
    </>
  )
}
