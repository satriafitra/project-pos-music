import { PlusIcon, TrashIcon } from '@phosphor-icons/react'
import { Button, Field, IconButton, MoneyInput } from '../../components/ui'
import { variantLabel } from '../../lib/variants'

/* Colours and versions of one product. Products counted by quantity keep their stock here, per variant. */
export default function Variants({ form, put, error }) {
  const list = form.variants ?? []
  const edit = (id, patch) => put({ variants: list.map((v) => (v.id === id ? { ...v, ...patch } : v)) })
  const add = () => {
    const id = `v${1 + Math.max(0, ...list.map((v) => Number(v.id.slice(1)) || 0))}`
    // The first variant takes over the stock that was counted for the whole product.
    put({ variants: [...list, { id, color: '', hex: '#c4501b', version: '', add: 0, photo: null, stock: list.length ? 0 : form.stock }] })
  }
  const remove = (id) => {
    const rest = list.filter((v) => v.id !== id)
    put(rest.length ? { variants: rest } : { variants: null, stock: list[0].stock ?? form.stock })
  }
  return (
    <section aria-labelledby="varian" className="mt-6 border-t border-line pt-5">
      <h3 id="varian" className="font-semibold">
        Warna dan versi
      </h3>
      <p className="mb-3 text-sm text-soft">Kosongkan kalau barang ini hanya satu macam. Tambahan harga dihitung dari harga jual di atas.</p>
      <ul className="space-y-3">
        {list.map((v, i) => (
          <li key={v.id} className="rounded-ctl border border-line p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-semibold">{variantLabel(v) || `Varian ${i + 1}`}</span>
              <IconButton label={`Hapus varian ${variantLabel(v) || i + 1}`} icon={TrashIcon} size={18} onClick={() => remove(v.id)} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Warna">
                {(p) => (
                  <div className="flex gap-2">
                    <input type="color" aria-label={`Contoh warna varian ${i + 1}`} className="h-11 w-13 shrink-0 cursor-pointer rounded-ctl border border-edge bg-panel p-1" value={v.hex || '#c4501b'} onChange={(e) => edit(v.id, { hex: e.target.value })} />
                    <input {...p} className="field min-w-0 flex-1" autoComplete="off" maxLength={30} value={v.color} onChange={(e) => edit(v.id, { color: e.target.value, hex: v.hex || '#c4501b' })} />
                  </div>
                )}
              </Field>
              <Field label="Versi">{(p) => <input {...p} className="field" autoComplete="off" maxLength={40} value={v.version} onChange={(e) => edit(v.id, { version: e.target.value })} />}</Field>
              <Field label="Tambahan harga">{(p) => <MoneyInput {...p} value={Math.max(0, v.add)} onChange={(value) => edit(v.id, { add: value })} />}</Field>
              {!form.serials && (
                <Field label="Stok varian ini">
                  {(p) => <input {...p} inputMode="numeric" className="field" placeholder="0" value={v.stock || ''} onChange={(e) => edit(v.id, { stock: Number(e.target.value.replace(/\D/g, '')) || 0 })} />}
                </Field>
              )}
            </div>
          </li>
        ))}
      </ul>
      {error && (
        <p role="alert" className="mt-2 text-alert">
          {error}
        </p>
      )}
      <Button icon={PlusIcon} className="mt-3" onClick={add}>
        Tambah varian
      </Button>
    </section>
  )
}
