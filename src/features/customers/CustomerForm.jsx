import { useState } from 'react'
import { Button, Dialog, Field } from '../../components/ui'
import { useShop } from '../../store/useShop'

export default function CustomerForm({ initial, onClose, onSaved }) {
  const save = useShop((s) => s.saveCustomer)
  const customers = useShop((s) => s.customers)
  const [form, setForm] = useState({ name: '', phone: '', note: '', ...initial })
  const [errors, setErrors] = useState({})
  const put = (patch) => setForm({ ...form, ...patch })

  const submit = (close) => {
    const digits = form.phone.replace(/\D/g, '')
    const next = {}
    if (!form.name.trim()) next.name = 'Nama wajib diisi.'
    if (digits.length < 9) next.phone = 'Nomor telepon minimal 9 angka.'
    else if (customers.some((c) => c.id !== form.id && c.phone.replace(/\D/g, '') === digits)) next.phone = 'Nomor ini sudah dipakai pelanggan lain.'
    setErrors(next)
    if (Object.keys(next).length) return
    onSaved?.(save({ ...form, name: form.name.trim(), phone: form.phone.trim() }))
    close()
  }

  return (
    <Dialog
      title={form.id ? 'Ubah pelanggan' : 'Pelanggan baru'}
      width={460}
      onClose={onClose}
      footer={(close) => (
        <div className="flex justify-end gap-2">
          <Button onClick={close}>Batal</Button>
          <Button variant="main" onClick={() => submit(close)}>
            Simpan pelanggan
          </Button>
        </div>
      )}
    >
      <div className="space-y-4">
        <Field label="Nama" error={errors.name}>
          {(p) => <input {...p} className="field" autoComplete="off" value={form.name} onChange={(e) => put({ name: e.target.value })} />}
        </Field>
        <Field label="Telepon" error={errors.phone}>
          {(p) => <input {...p} type="tel" inputMode="tel" className="field" autoComplete="off" value={form.phone} onChange={(e) => put({ phone: e.target.value })} />}
        </Field>
        <Field label="Catatan" hint="Misalnya ukuran senar favorit atau setelan action">
          {(p) => <textarea {...p} rows={3} className="field py-2" value={form.note} onChange={(e) => put({ note: e.target.value })} />}
        </Field>
      </div>
    </Dialog>
  )
}
