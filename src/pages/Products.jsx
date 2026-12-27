import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { DownloadSimpleIcon, PlusIcon } from '@phosphor-icons/react'
import clsx from 'clsx'
import { Button, Empty, PageHead, Segmented, Tag } from '../components/ui'
import Photo from '../components/Photo'
import ProductForm from '../features/products/ProductForm'
import { CATEGORIES, categoryLabel } from '../data/categories'
import { formatDate, number, rupiah } from '../lib/format'
import { saveCsv } from '../lib/csv'
import { useCan } from '../store/useAccount'
import { useShop } from '../store/useShop'

const FILTERS = [
  { id: 'semua', label: 'Semua' },
  { id: 'tipis', label: 'Stok tipis' },
  { id: 'harga', label: 'Belum berharga' },
]
const margin = (p) => (p.price ? Math.round(((p.price - p.cost) / p.price) * 100) : null)
const low = (p) => p.price > 0 && p.stock <= p.minStock

export default function Products() {
  const products = useShop((s) => s.products)
  const [params, setParams] = useSearchParams()
  const [filter, setFilter] = useState('semua')
  const [category, setCategory] = useState('')
  const [editing, setEditing] = useState(null)
  // Cost and margin stay with the owner. A cashier uses this page to look up stock and serial numbers.
  const canEdit = useCan('produk.ubah')
  const cols = canEdit ? 'md:grid-cols-[56px_minmax(0,1fr)_150px_130px_130px_80px]' : 'md:grid-cols-[56px_minmax(0,1fr)_minmax(0,1fr)_110px_130px]'
  const query = params.get('cari') ?? ''
  const q = query.trim().toLowerCase()

  const Row = canEdit ? 'button' : 'div'

  const rows = useMemo(
    () =>
      products.filter(
        (p) =>
          (!category || p.category === category) &&
          (filter === 'semua' || (filter === 'tipis' ? low(p) : !p.price)) &&
          (!q || `${p.name} ${p.brand} ${p.sku} ${(p.serials ?? []).join(' ')}`.toLowerCase().includes(q)),
      ),
    [products, category, filter, q],
  )
  const asset = rows.reduce((s, p) => s + p.cost * p.stock, 0)

  const download = () =>
    saveCsv(
      `produk-${formatDate(new Date(), 'yyyy-MM-dd')}.csv`,
      ['SKU', 'Nama', 'Merek', 'Kategori', 'Harga jual', 'Diskon (%)', 'Harga modal', 'Stok', 'Batas stok', 'Nomor seri'],
      rows.map((p) => [p.sku, p.name, p.brand, categoryLabel(p.category), p.price, p.discount ?? 0, p.cost, p.stock, p.minStock, (p.serials ?? []).join(' ')]),
    )

  return (
    <div className="mx-auto max-w-[1500px] px-4 py-6 sm:py-8 xl:px-6">
      <PageHead title="Produk" note={`${number(rows.length)} produk${canEdit ? `, nilai modal stok ${rupiah(asset)}` : ''}`}>
        {canEdit && (
          <>
            <Button icon={DownloadSimpleIcon} onClick={download} disabled={!rows.length}>
              Unduh CSV
            </Button>
            <Button variant="main" icon={PlusIcon} onClick={() => setEditing({})}>
              Tambah produk
            </Button>
          </>
        )}
      </PageHead>

      <div className="mb-5 grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_220px] lg:grid-cols-[minmax(0,1fr)_220px_auto]">
        <div>
          <label htmlFor="cari-produk" className="mb-1.5 block text-sm font-semibold">
            Cari nama, SKU, atau nomor seri
          </label>
          <input
            id="cari-produk"
            className="field"
            autoComplete="off"
            value={query}
            onChange={(e) => setParams(e.target.value ? { cari: e.target.value } : {}, { replace: true })}
          />
        </div>
        <div>
          <label htmlFor="kategori-produk" className="mb-1.5 block text-sm font-semibold">
            Kategori
          </label>
          <select id="kategori-produk" className="field" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">Semua kategori</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <Segmented label="Saring stok" options={FILTERS} value={filter} onChange={setFilter} className="sm:col-span-2 lg:col-span-1" />
      </div>

      {rows.length === 0 ? (
        products.length === 0 ? (
          <Empty title="Belum ada produk" body="Mulai dari gitar yang ada di dinding toko. Yang bernomor seri dicatat per unit.">
            {canEdit && (
              <Button variant="main" onClick={() => setEditing({})}>
                Tambah produk pertama
              </Button>
            )}
          </Empty>
        ) : (
          <Empty title="Tidak ada yang cocok dengan saringan ini" body="Longgarkan kategori, status stok, atau kata pencarian.">
            <Button
              onClick={() => {
                setFilter('semua')
                setCategory('')
                setParams({}, { replace: true })
              }}
            >
              Hapus saringan
            </Button>
          </Empty>
        )
      ) : (
        <ul className="overflow-hidden rounded-panel bg-panel px-3 shadow-soft sm:px-5 [&>li:last-child]:border-b-0">
          <li aria-hidden="true" className={clsx('slim hidden gap-4 border-b border-line py-2 text-sm text-soft md:grid', cols)}>
            <span />
            <span>Barang</span>
            {!canEdit && <span>Nomor seri</span>}
            <span>Stok</span>
            <span className="text-right">Harga jual</span>
            {canEdit && (
              <>
                <span className="text-right">Modal</span>
                <span className="text-right">Margin</span>
              </>
            )}
          </li>
          {rows.map((p) => (
            <li key={p.id} className="border-b border-line">
              <Row
                {...(canEdit && { type: 'button', onClick: () => setEditing(p), 'aria-label': `Ubah ${p.name}, stok ${p.stock}` })}
                className={clsx('grid w-full grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-x-4 py-2 text-left', canEdit && 'hover:bg-sunken', cols)}
              >
                <Photo id={p.photo} quiet className="size-14 rounded-ctl" sizes="56px" />
                <span className="min-w-0">
                  <span className="block font-semibold leading-snug">{p.name}</span>
                  <span className="slim text-sm text-soft">
                    {p.sku}, {categoryLabel(p.category)}
                    {p.variants && `, ${p.variants.length} varian`}
                  </span>
                </span>
                {!canEdit && <span className="slim col-start-2 row-start-2 text-sm md:col-start-auto md:row-start-auto">{p.serials?.join(', ')}</span>}
                <span className="flex flex-col items-end gap-1 md:flex-row md:items-center">
                  <span className="font-semibold">{number(p.stock)}</span>
                  {low(p) && <Tag tone={p.stock === 0 ? 'act' : 'plain'}>{p.stock === 0 ? 'Habis' : 'Tipis'}</Tag>}
                </span>
                <span className="col-start-2 md:col-start-auto md:text-right">{p.price ? rupiah(p.price) : <Tag tone="act">Belum berharga</Tag>}
                  {p.price > 0 && p.discount > 0 && <span className="block text-sm font-semibold text-alert">Diskon {p.discount}%</span>}</span>
                {canEdit && (
                  <>
                    <span className="hidden text-right text-soft md:block">{rupiah(p.cost)}</span>
                    <span className="hidden text-right text-soft md:block">{margin(p) == null ? '' : `${margin(p)}%`}</span>
                  </>
                )}
              </Row>
            </li>
          ))}
        </ul>
      )}
      {editing && <ProductForm product={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}
