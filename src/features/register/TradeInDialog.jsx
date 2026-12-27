import { useState } from 'react'
import { Button, Dialog, Field, MoneyInput } from '../../components/ui'
import { CATEGORIES } from '../../data/categories'
import { rupiah } from '../../lib/format'
import { useShop } from '../../store/useShop'

const CONDITIONS = ['Mulus', 'Bekas pakai wajar', 'Perlu servis']

export default function TradeInDialog({ onClose, max }) {
  const existing = useShop((s) => s.cart.tradeIn)
  const patchCart = useShop((s) => s.patchCart)
  const [form, setForm] = useState(existing ?? { name: '', serial: '', category: 'elektrik', condition: CONDITIONS[1], value: 0 })
  const [errors, setErrors] = useState({})
  const put = (patch) => setForm({ ...form, ...patch })

  const submit = (close) => {
    const next = {}
    if (!form.name.trim()) next.name = 'Tulis merek dan model gitar yang ditukar.'
    if (!form.value) next.value = 'Isi nilai yang disepakati.'
    else if (form.value > max) next.value = `Nilai tukar melebihi total nota ${rupiah(max)}.`
    setErrors(next)
    if (Object.keys(next).length) return
    patchCart({ tradeIn: { ...form, name: form.name.trim() } })
    close()
  }

  return (
    <Dialog
      title="Tukar tambah"
      onClose={onClose}
      footer={(close) => (
        <div className="flex flex-wrap justify-between gap-2">
          <Button
            disabled={!existing}
            onClick={() => {
              patchCart({ tradeIn: null })
              close()
            }}
          >
            Batalkan tukar tambah
          </Button>
          <Button variant="main" onClick={() => submit(close)}>
            Potong dari total
          </Button>
        </div>
      )}
    >
      <p className="mb-5 text-soft">Setelah dibayar, barang ini masuk daftar produk sebagai barang bekas yang belum diberi harga jual.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Merek dan model" error={errors.name} className="sm:col-span-2">
          {(p) => <input {...p} className="field" autoComplete="off" value={form.name} onChange={(e) => put({ name: e.target.value })} />}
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
        <Field label="Kondisi">
          {(p) => (
            <select {...p} className="field" value={form.condition} onChange={(e) => put({ condition: e.target.value })}>
              {CONDITIONS.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Nomor seri" hint="Boleh dikosongkan">
          {(p) => <input {...p} className="field" autoComplete="off" value={form.serial} onChange={(e) => put({ serial: e.target.value })} />}
        </Field>
        <Field label="Nilai tukar" error={errors.value}>
          {(p) => <MoneyInput {...p} value={form.value} onChange={(value) => put({ value })} />}
        </Field>
      </div>
    </Dialog>
  )
}
