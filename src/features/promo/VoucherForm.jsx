import { useState } from 'react'
import { Button, Dialog, Field, MoneyInput, Segmented } from '../../components/ui'
import VoucherTicket from '../shop/VoucherTicket'
import { CATEGORIES } from '../../data/categories'
import { VOUCHER_TYPES } from '../../lib/vouchers'
import { useShop } from '../../store/useShop'
import { useUi } from '../../store/useUi'

const digits = (v, max) => Math.min(max, Number(v.replace(/\D/g, '')) || 0)

export default function VoucherForm({ voucher, onClose }) {
  const products = useShop((s) => s.products)
  const saveVoucher = useShop((s) => s.saveVoucher)
  const toast = useUi((s) => s.toast)
  const [form, setForm] = useState(voucher)
  const [errors, setErrors] = useState({})
  const put = (patch) => {
    setForm((f) => ({ ...f, ...patch }))
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !(k in patch))))
  }
  const count = (key, max) => ({ inputMode: 'numeric', className: 'field', value: form[key] || '', placeholder: '0', onChange: (e) => put({ [key]: digits(e.target.value, max) }) })

  const submit = (close) => {
    const next = {}
    if (!/^[A-Z0-9]{4,20}$/.test(form.code.trim().toUpperCase())) next.code = 'Pakai 4 sampai 20 huruf atau angka, tanpa spasi.'
    if (!form.value) next.value = form.type === 'pct' ? 'Isi persennya, 1 sampai 90.' : 'Isi nilai potongannya.'
    if (!form.quota) next.quota = 'Isi jumlah voucher yang dibagikan.'
    if (!form.perBuyer) next.perBuyer = 'Minimal 1 kali.'
    if (!form.from) next.from = 'Pilih tanggal mulai.'
    if (!form.until) next.until = 'Pilih tanggal berakhir.'
    else if (form.until < form.from) next.until = 'Tanggal berakhir ada sebelum tanggal mulai.'
    if (Object.keys(next).length) return setErrors(next)
    const { error, voucher: saved } = saveVoucher(form)
    if (error) return setErrors({ code: error })
    toast(`Voucher ${saved.code} tersimpan.`)
    close()
  }

  return (
    <Dialog
      side
      width={560}
      title={voucher.id ? `Ubah ${voucher.code}` : 'Buat voucher'}
      onClose={onClose}
      footer={(close) => (
        <div className="flex justify-end gap-2">
          <Button onClick={close}>Batal</Button>
          <Button variant="main" onClick={() => submit(close)}>
            Simpan voucher
          </Button>
        </div>
      )}
    >
      <p className="mb-2 text-sm font-semibold">Yang dilihat pembeli</p>
      <div className="mb-6 rounded-panel bg-sunken p-4">
        <VoucherTicket voucher={{ ...form, code: form.code.trim().toUpperCase() || 'KODE', until: form.until || form.from || new Date() }} products={products} className="rounded-ctl" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Kode voucher" error={errors.code}>
          {(p) => <input {...p} className="field uppercase" autoComplete="off" maxLength={20} value={form.code} onChange={(e) => put({ code: e.target.value })} />}
        </Field>
        <Field label="Berlaku untuk">
          {(p) => (
            <select {...p} className="field" value={form.scope} onChange={(e) => put({ scope: e.target.value })}>
              <option value="semua">Semua barang</option>
              <optgroup label="Satu kategori">
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={`kat:${c.id}`}>
                    {c.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Satu barang">
                {products
                  .filter((x) => x.price > 0)
                  .map((x) => (
                    <option key={x.id} value={`brg:${x.id}`}>
                      {x.name}
                    </option>
                  ))}
              </optgroup>
            </select>
          )}
        </Field>
        <div className="sm:col-span-2">
          <p className="mb-1.5 text-sm font-semibold">Jenis potongan</p>
          <Segmented label="Jenis potongan" options={VOUCHER_TYPES} value={form.type} onChange={(type) => put({ type, value: 0, max: 0 })} className="w-full" />
        </div>
        {form.type === 'pct' ? (
          <>
            <Field label="Besar diskon (%)" error={errors.value} hint="1 sampai 90">
              {(p) => <input {...p} {...count('value', 90)} />}
            </Field>
            <Field label="Potongan maksimal" hint="Kosong berarti tanpa batas">
              {(p) => <MoneyInput {...p} value={form.max} onChange={(max) => put({ max })} />}
            </Field>
          </>
        ) : (
          <Field label={form.type === 'rp' ? 'Besar potongan' : 'Potongan ongkir sampai'} error={errors.value} className="sm:col-span-2">
            {(p) => <MoneyInput {...p} value={form.value} onChange={(value) => put({ value })} />}
          </Field>
        )}
        <Field label="Belanja minimal" hint="Dihitung setelah diskon barang">
          {(p) => <MoneyInput {...p} value={form.min} onChange={(min) => put({ min })} />}
        </Field>
        <Field label="Jumlah voucher" error={errors.quota} hint="Berapa kali bisa dipakai semua pembeli">
          {(p) => <input {...p} {...count('quota', 99_999)} />}
        </Field>
        <Field label="Batas per pembeli" error={errors.perBuyer}>
          {(p) => <input {...p} {...count('perBuyer', 999)} />}
        </Field>
        <span className="max-sm:hidden" />
        <Field label="Mulai" error={errors.from}>
          {(p) => <input {...p} type="date" className="field" value={form.from} onChange={(e) => put({ from: e.target.value })} />}
        </Field>
        <Field label="Berakhir" error={errors.until}>
          {(p) => <input {...p} type="date" className="field" min={form.from} value={form.until} onChange={(e) => put({ until: e.target.value })} />}
        </Field>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold sm:col-span-2">
          <input type="checkbox" className="size-5 accent-pine" checked={form.active} onChange={(e) => put({ active: e.target.checked })} />
          Aktif, tampil di toko pembeli
        </label>
      </div>
    </Dialog>
  )
}
