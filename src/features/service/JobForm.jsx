import { useState } from 'react'
import { addDays, format } from 'date-fns'
import { Button, Dialog, Field, MoneyInput } from '../../components/ui'
import { useShop } from '../../store/useShop'
import { useUi } from '../../store/useUi'

const COMMON = ['Setup action dan intonasi', 'Ganti senar', 'Refret', 'Ganti nut', 'Solder jack dan potensio']
const toInput = (d) => format(new Date(d), 'yyyy-MM-dd')

export default function JobForm({ job, onClose }) {
  const customers = useShop((s) => s.customers)
  const saveJob = useShop((s) => s.saveJob)
  const toast = useUi((s) => s.toast)
  const [form, setForm] = useState({
    instrument: '', serial: '', issue: '', cost: 0, tech: '', customerId: '', ...job,
    due: toInput(job.due ?? addDays(new Date(), 3)),
  })
  const [errors, setErrors] = useState({})
  const put = (patch) => setForm((f) => ({ ...f, ...patch }))

  const submit = (close) => {
    const next = {}
    if (!form.customerId) next.customerId = 'Pilih pemilik alat supaya bisa dikabari.'
    if (!form.instrument.trim()) next.instrument = 'Tulis merek dan model.'
    if (!form.issue.trim()) next.issue = 'Tulis keluhan atau pekerjaan yang diminta.'
    if (!form.due) next.due = 'Isi tanggal janji selesai.'
    setErrors(next)
    if (Object.keys(next).length) return
    saveJob({ ...form, instrument: form.instrument.trim(), issue: form.issue.trim(), due: new Date(`${form.due}T00:00:00`).toISOString() })
    toast(job.id ? `Servis ${form.instrument.trim()} diperbarui.` : `${form.instrument.trim()} diterima untuk servis.`)
    close()
  }

  return (
    <Dialog
      side
      title={job.id ? job.no : 'Terima servis'}
      onClose={onClose}
      footer={(close) => (
        <div className="flex justify-end gap-2">
          <Button onClick={close}>Batal</Button>
          <Button variant="main" onClick={() => submit(close)}>
            {job.id ? 'Simpan perubahan' : 'Terima alat ini'}
          </Button>
        </div>
      )}
    >
      <div className="space-y-4">
        <Field label="Pemilik" error={errors.customerId} hint={customers.length ? undefined : 'Tambahkan pelanggan dulu di halaman Pelanggan'}>
          {(p) => (
            <select {...p} className="field" value={form.customerId} onChange={(e) => put({ customerId: e.target.value })}>
              <option value="">Pilih pelanggan</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}, {c.phone}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Alat" error={errors.instrument}>
          {(p) => <input {...p} className="field" autoComplete="off" value={form.instrument} onChange={(e) => put({ instrument: e.target.value })} />}
        </Field>
        <Field label="Nomor seri" hint="Catat supaya alat tidak tertukar">
          {(p) => <input {...p} className="field" autoComplete="off" value={form.serial} onChange={(e) => put({ serial: e.target.value })} />}
        </Field>
        <Field label="Keluhan atau pekerjaan" error={errors.issue}>
          {(p) => <textarea {...p} rows={3} className="field py-2" value={form.issue} onChange={(e) => put({ issue: e.target.value })} />}
        </Field>
        <div role="group" aria-label="Pekerjaan umum" className="flex flex-wrap gap-2">
          {COMMON.map((c) => (
            <Button key={c} className="px-3! text-sm" onClick={() => put({ issue: form.issue ? `${form.issue}, ${c.toLowerCase()}` : c })}>
              {c}
            </Button>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Taksiran biaya">{(p) => <MoneyInput {...p} value={form.cost} onChange={(cost) => put({ cost })} />}</Field>
          <Field label="Janji selesai" error={errors.due}>
            {(p) => <input {...p} type="date" className="field" value={form.due} onChange={(e) => put({ due: e.target.value })} />}
          </Field>
        </div>
        <Field label="Teknisi" hint="Boleh diisi nanti">
          {(p) => <input {...p} className="field" autoComplete="off" value={form.tech} onChange={(e) => put({ tech: e.target.value })} />}
        </Field>
      </div>
    </Dialog>
  )
}
