import { useState } from 'react'
import { PlusIcon, TrashIcon } from '@phosphor-icons/react'
import { Button, Confirm, Dialog, Field, IconButton, MoneyInput, Segmented } from '../../components/ui'
import Photo from '../../components/Photo'
import { CATEGORIES } from '../../data/categories'
import { PHOTOS } from '../../data/photos'
import { rupiah } from '../../lib/format'
import { netPrice, variantLabel, variantOfUnit } from '../../lib/variants'
import { useShop } from '../../store/useShop'
import { useUi } from '../../store/useUi'
import Variants from './Variants'

const TRACK = [
  { id: 'jumlah', label: 'Per jumlah' },
  { id: 'seri', label: 'Per nomor seri' },
]
const LIBRARY = Object.keys(PHOTOS).filter((k) => k !== 'toko')

export default function ProductForm({ product, onClose }) {
  const isNew = !product.id
  const products = useShop((s) => s.products)
  const saveProduct = useShop((s) => s.saveProduct)
  const removeProduct = useShop((s) => s.removeProduct)
  const inCart = useShop((s) => s.cart.lines.some((l) => l.productId === product.id))
  const toast = useUi((s) => s.toast)
  const [form, setForm] = useState({
    sku: '', name: '', brand: '', category: 'elektrik', price: 0, cost: 0, stock: 0, minStock: 1, serials: null, photo: null, discount: 0, about: '', variants: null, unitOf: {}, ...product,
  })
  // One fact per line, "Bodi: Alder", which is quicker to fill in than two columns of fields.
  const [facts, setFacts] = useState((product.detail ?? (product.specs ?? []).map((x) => [x, ''])).map(([k, v]) => (v ? `${k}: ${v}` : k)).join('\n'))
  const [sn, setSn] = useState('')
  const [errors, setErrors] = useState({})
  const [removing, setRemoving] = useState(false)
  const put = (patch) => setForm((f) => ({ ...f, ...patch }))

  const addSerial = () => {
    const code = sn.trim()
    if (!code) return
    if (products.some((p) => p.id !== form.id && p.serials?.includes(code)) || form.serials.includes(code)) {
      setErrors({ ...errors, sn: `Nomor seri ${code} sudah tercatat.` })
      return
    }
    put({ serials: [...form.serials, code] })
    setSn('')
    setErrors({ ...errors, sn: undefined })
  }

  const submit = (close) => {
    const next = {}
    if (!form.name.trim()) next.name = 'Nama produk wajib diisi.'
    if (!form.sku.trim()) next.sku = 'SKU wajib diisi, dipakai saat memindai barcode.'
    else if (products.some((p) => p.id !== form.id && p.sku.toLowerCase() === form.sku.trim().toLowerCase())) next.sku = 'SKU ini sudah dipakai produk lain.'
    if (form.price && form.price < form.cost) next.price = `Harga jual di bawah modal ${rupiah(form.cost)}.`
    if (form.variants?.some((v) => !variantLabel(v).trim())) next.variants = 'Isi warna atau versi di setiap varian.'
    else if (form.variants && new Set(form.variants.map((v) => variantLabel(v).trim().toLowerCase())).size < form.variants.length) next.variants = 'Ada dua varian dengan warna dan versi yang sama.'
    setErrors(next)
    if (Object.keys(next).length) return
    const detail = facts.split('\n').map((x) => x.trim()).filter(Boolean).map((x) => {
      const at = x.indexOf(':')
      return at > 0 ? [x.slice(0, at).trim(), x.slice(at + 1).trim()] : ['Lainnya', x]
    })
    saveProduct({ ...form, about: form.about.trim(), detail, specs: detail.map(([, v]) => v), name: form.name.trim(), sku: form.sku.trim() })
    toast(`${form.name.trim()} tersimpan.`)
    close()
  }

  return (
    <Dialog
      side
      width={560}
      title={isNew ? 'Tambah produk' : form.name || 'Ubah produk'}
      onClose={onClose}
      footer={(close) => (
        <div className="flex flex-wrap justify-between gap-2">
          {isNew ? <span /> : (
            <Button variant="quiet" icon={TrashIcon} disabled={inCart} title={inCart ? 'Masih ada di nota' : undefined} onClick={() => setRemoving(true)}>
              Hapus
            </Button>
          )}
          <div className="flex gap-2">
            <Button onClick={close}>Batal</Button>
            <Button variant="main" onClick={() => submit(close)}>
              Simpan produk
            </Button>
          </div>
        </div>
      )}
    >
      {(close) => (
        <>
          <Photo id={form.photo} alt={form.name} sizes="520px" className="mb-3 h-60 rounded-panel" />
          <fieldset className="mb-6">
            <legend className="mb-1.5 text-sm font-semibold">Foto dari pustaka</legend>
            <div className="thin-scroll flex gap-2 overflow-x-auto p-1">
              <button
                type="button"
                aria-pressed={!form.photo}
                onClick={() => put({ photo: null })}
                className="size-16 shrink-0 rounded-ctl border border-edge text-xs aria-pressed:outline-3 aria-pressed:outline-pine"
              >
                Tanpa foto
              </button>
              {LIBRARY.map((id) => (
                <button
                  key={id}
                  type="button"
                  aria-label={PHOTOS[id].title}
                  aria-pressed={form.photo === id}
                  onClick={() => put({ photo: id })}
                  className="size-16 shrink-0 overflow-hidden rounded-ctl aria-pressed:outline-3 aria-pressed:outline-pine"
                >
                  <Photo id={id} sizes="64px" className="size-full" />
                </button>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nama produk" error={errors.name} className="sm:col-span-2">
              {(p) => <input {...p} className="field" autoComplete="off" value={form.name} onChange={(e) => put({ name: e.target.value })} />}
            </Field>
            <Field label="SKU atau barcode" error={errors.sku}>
              {(p) => <input {...p} className="field" autoComplete="off" value={form.sku} onChange={(e) => put({ sku: e.target.value })} />}
            </Field>
            <Field label="Merek">
              {(p) => <input {...p} className="field" autoComplete="off" value={form.brand} onChange={(e) => put({ brand: e.target.value })} />}
            </Field>
            <Field label="Kategori">
              {(p) => (
                <select {...p} className="field" value={form.category} onChange={(e) => put({ category: e.target.value })}>
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field label="Batas stok tipis" hint="Muncul di Ringkasan saat stok sampai angka ini">
              {(p) => (
                <input {...p} inputMode="numeric" className="field" value={form.minStock} onChange={(e) => put({ minStock: Number(e.target.value.replace(/\D/g, '')) || 0 })} />
              )}
            </Field>
            <Field label="Harga modal">{(p) => <MoneyInput {...p} value={form.cost} onChange={(cost) => put({ cost })} />}</Field>
            <Field label="Harga jual" error={errors.price} hint="Kosong berarti belum tampil di kasir">
              {(p) => <MoneyInput {...p} value={form.price} onChange={(price) => put({ price })} />}
            </Field>
            <Field label="Diskon (%)" hint={form.discount && form.price ? `Pembeli bayar ${rupiah(netPrice(form, null))}` : 'Berlaku di toko online dan di kasir'}>
              {(p) => <input {...p} inputMode="numeric" className="field" placeholder="0" value={form.discount || ''} onChange={(e) => put({ discount: Math.min(90, Number(e.target.value.replace(/\D/g, '')) || 0) })} />}
            </Field>
            <Field label="Deskripsi untuk pembeli" className="sm:col-span-2">
              {(p) => <textarea {...p} className="field min-h-24! py-2" maxLength={600} value={form.about} onChange={(e) => put({ about: e.target.value })} />}
            </Field>
            <Field label="Spesifikasi, satu per baris" hint="Contoh: Bodi: Alder" className="sm:col-span-2">
              {(p) => <textarea {...p} className="field min-h-24! py-2" value={facts} onChange={(e) => setFacts(e.target.value)} />}
            </Field>
          </div>

          <Variants form={form} put={put} error={errors.variants} />

          <div className="mt-6 border-t border-line pt-5">
            <p className="mb-2 text-sm font-semibold">Cara menghitung stok</p>
            <Segmented
              label="Cara menghitung stok"
              options={TRACK}
              value={form.serials ? 'seri' : 'jumlah'}
              onChange={(v) => put(v === 'seri' ? { serials: product.serials ?? [] } : { serials: null, stock: form.serials?.length ?? form.stock })}
            />
            {form.serials ? (
              <div className="mt-4">
                <Field label="Tambah nomor seri" error={errors.sn}>
                  {(p) => (
                    <div className="flex gap-2">
                      <input
                        {...p}
                        className="field min-w-0 flex-1"
                        autoComplete="off"
                        value={sn}
                        onChange={(e) => setSn(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            addSerial()
                          }
                        }}
                      />
                      <Button icon={PlusIcon} onClick={addSerial}>
                        Catat
                      </Button>
                    </div>
                  )}
                </Field>
                <ul className="mt-3 divide-y divide-line">
                  {form.serials.map((s) => (
                    <li key={s} className="flex flex-wrap items-center justify-between gap-x-3">
                      <span className="slim min-w-0 flex-1 [overflow-wrap:anywhere]">SN {s}</span>
                      {form.variants && (
                        <select aria-label={`Varian nomor seri ${s}`} className="field w-52!" value={variantOfUnit(form, s)?.id} onChange={(e) => put({ unitOf: { ...form.unitOf, [s]: e.target.value } })}>
                          {form.variants.map((v, i) => (
                            <option key={v.id} value={v.id}>
                              {variantLabel(v) || `Varian ${i + 1}`}
                            </option>
                          ))}
                        </select>
                      )}
                      <IconButton label={`Hapus nomor seri ${s}`} icon={TrashIcon} size={18} onClick={() => put({ serials: form.serials.filter((x) => x !== s) })} />
                    </li>
                  ))}
                </ul>
                {form.serials.length === 0 && <p className="mt-2 text-soft">Belum ada unit. Stok dihitung dari jumlah nomor seri.</p>}
              </div>
            ) : (
              form.variants ? <p className="mt-3 text-soft">Stok dihitung dari jumlah tiap varian: {form.variants.reduce((t, v) => t + (v.stock || 0), 0)}.</p> : <Field label="Jumlah stok" className="mt-4 max-w-48">
                {(p) => (
                  <input {...p} inputMode="numeric" className="field" value={form.stock} onChange={(e) => put({ stock: Number(e.target.value.replace(/\D/g, '')) || 0 })} />
                )}
              </Field>
            )}
          </div>
          {removing && (
            <Confirm
              title="Hapus produk ini?"
              body={`${form.name} hilang dari katalog. Transaksi lama yang memuatnya tetap tersimpan.`}
              action="Hapus produk"
              onConfirm={() => {
                removeProduct(product.id)
                toast(`${form.name} dihapus.`)
                close()
              }}
              onClose={() => setRemoving(false)}
            />
          )}
        </>
      )}
    </Dialog>
  )
}
