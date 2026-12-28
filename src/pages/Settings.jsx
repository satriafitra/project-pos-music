import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, Confirm, Field, MoneyInput, PageHead, Segmented } from '../components/ui'
import { formatDate } from '../lib/format'
import { COD_LIMIT } from '../lib/pricing'
import { saveFile } from '../lib/csv'
import { exportData, readBackup, useShop } from '../store/useShop'
import { useUi } from '../store/useUi'

const THEMES = [
  { id: 'light', label: 'Terang' },
  { id: 'dark', label: 'Gelap' },
]
const ONOFF = [
  { id: true, label: 'Nyala' },
  { id: false, label: 'Mati' },
]
const TAX_MODE = [
  { id: true, label: 'Sudah termasuk PPN' },
  { id: false, label: 'Ditambah PPN' },
]

function Block({ title, note, children }) {
  return (
    <section className="mb-5 grid gap-x-12 gap-y-4 rounded-panel bg-panel p-5 shadow-soft sm:p-7 md:grid-cols-[240px_minmax(0,1fr)]">
      <div>
        <h2 className="wide text-lg">{title}</h2>
        {note && <p className="mt-1 text-soft">{note}</p>}
      </div>
      <div className="max-w-xl space-y-4">{children}</div>
    </section>
  )
}

function Choice({ label, ...rest }) {
  return (
    <div>
      <p className="mb-1.5 text-sm font-semibold">{label}</p>
      <Segmented label={label} {...rest} />
    </div>
  )
}

export default function Settings() {
  const settings = useShop((s) => s.settings)
  const updateSettings = useShop((s) => s.updateSettings)
  const loadSample = useShop((s) => s.loadSample)
  const clearData = useShop((s) => s.clearData)
  const importData = useShop((s) => s.importData)
  const { toast, ringString } = useUi()
  const navigate = useNavigate()
  const file = useRef(null)
  const [ask, setAsk] = useState(null)
  const [importError, setImportError] = useState('')
  const text = (key) => ({ value: settings[key], onChange: (e) => updateSettings({ [key]: e.target.value }) })

  const pickFile = async (e) => {
    const f = e.target.files[0]
    e.target.value = ''
    if (!f) return
    try {
      const data = readBackup(await f.text())
      setImportError('')
      setAsk({
        title: 'Ganti data dengan isi cadangan?',
        body: `Berkas ${f.name} berisi ${data.products.length} produk dan ${data.sales.length} transaksi. Semua data yang ada sekarang akan diganti.`,
        action: 'Pulihkan cadangan',
        run: () => {
          importData(data)
          toast('Cadangan dipulihkan.')
        },
      })
    } catch (err) {
      setImportError(err instanceof SyntaxError ? 'Berkas tidak bisa dibaca sebagai JSON.' : err.message)
    }
  }

  return (
    <div className="mx-auto max-w-[1000px] px-4 py-6 sm:py-8 xl:px-6">
      <PageHead title="Pengaturan" note="Perubahan langsung tersimpan di browser ini." />

      <Block title="Toko" note="Tercetak di kepala dan kaki struk.">
        <Field label="Nama toko">{(p) => <input {...p} className="field" autoComplete="organization" {...text('storeName')} />}</Field>
        <Field label="Alamat">{(p) => <input {...p} className="field" autoComplete="street-address" {...text('address')} />}</Field>
        <Field label="Telepon">{(p) => <input {...p} type="tel" className="field" autoComplete="tel" {...text('phone')} />}</Field>
        <Field label="Pesan di kaki struk">{(p) => <textarea {...p} rows={2} className="field py-2" {...text('footer')} />}</Field>
      </Block>

      <Block title="Pajak" note="Tarif efektif PPN barang nonmewah di 2026 adalah 11%. Pastikan lagi ke konsultan pajak Anda.">
        <Field label="Tarif PPN (%)" className="max-w-40">
          {(p) => (
            <input
              {...p}
              inputMode="numeric"
              className="field"
              value={settings.ppn}
              onChange={(e) => updateSettings({ ppn: Math.min(100, Number(e.target.value.replace(/\D/g, '')) || 0) })}
            />
          )}
        </Field>
        <Choice label="Harga di katalog" options={TAX_MODE} value={settings.priceIncludesTax} onChange={(v) => updateSettings({ priceIncludesTax: v })} />
      </Block>

      <Block title="Toko online" note="Dilihat pembeli saat checkout dan membayar.">
        <div className="grid gap-4 sm:grid-cols-2">
          {settings.shipping.map((s) => (
            <Field key={s.id} label={`Ongkos kirim ${s.label.toLowerCase()}`} hint={`Perkiraan ${s.eta}`}>
              {(p) => <MoneyInput {...p} value={s.fee} onChange={(fee) => updateSettings({ shipping: settings.shipping.map((x) => (x.id === s.id ? { ...x, fee } : x)) })} />}
            </Field>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Batas maksimal COD" hint="Kosongkan atau isi 0 untuk menonaktifkan COD">
            {(p) => <MoneyInput {...p} value={settings.codLimit ?? COD_LIMIT} onChange={(codLimit) => updateSettings({ codLimit })} />}
          </Field>
          <Field label="Batas waktu bayar (jam)" hint="Berlaku untuk transfer bank dan QRIS">
            {(p) => (
              <input
                {...p}
                inputMode="numeric"
                className="field"
                value={settings.payHours ?? 24}
                onChange={(e) => updateSettings({ payHours: Math.min(168, Math.max(1, Number(e.target.value.replace(/\D/g, '')) || 24)) })}
              />
            )}
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nama bank" hint="Misalnya BCA, Mandiri, atau BRI">
            {(p) => <input {...p} className="field" maxLength={40} value={settings.bank?.name ?? ''} onChange={(e) => updateSettings({ bank: { ...settings.bank, name: e.target.value } })} />}
          </Field>
          <Field label="Nomor rekening">
            {(p) => <input {...p} className="field" inputMode="numeric" maxLength={40} value={settings.bank?.number ?? ''} onChange={(e) => updateSettings({ bank: { ...settings.bank, number: e.target.value } })} />}
          </Field>
        </div>
        <Field label="Atas nama rekening">
          {(p) => <input {...p} className="field" maxLength={80} value={settings.bank?.holder ?? ''} onChange={(e) => updateSettings({ bank: { ...settings.bank, holder: e.target.value } })} />}
        </Field>
        <Field label="Catatan transfer (boleh kosong)" hint="Petunjuk tambahan selain bank, nomor rekening, dan pemilik">
          {(p) => <textarea {...p} rows={2} className="field py-2" {...text('bankInfo')} />}
        </Field>
      </Block>

      <Block title="Tampilan dan suara" note="Suara petikan dibuat langsung oleh browser, tanpa berkas audio.">
        <Choice label="Tema" options={THEMES} value={settings.theme} onChange={(theme) => updateSettings({ theme })} />
        <Choice
          label="Suara senar"
          options={ONOFF}
          value={settings.sound}
          onChange={(sound) => {
            updateSettings({ sound })
            if (sound) ringString(2)
          }}
        />
      </Block>

      <Block title="Data" note="Semua data tinggal di browser ini. Cadangkan sebelum membersihkan riwayat browser.">
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => saveFile(`senar-cadangan-${formatDate(new Date(), 'yyyy-MM-dd')}.json`, JSON.stringify(exportData()), 'application/json')}>
            Unduh cadangan
          </Button>
          <Button onClick={() => file.current.click()}>Pulihkan dari berkas</Button>
          <input ref={file} type="file" accept="application/json,.json" className="hidden" aria-label="Berkas cadangan" onChange={pickFile} />
        </div>
        {importError && (
          <p role="alert" className="text-alert">
            {importError}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={() =>
              setAsk({
                title: 'Muat ulang data contoh?',
                body: 'Produk, pelanggan, transaksi, pesanan online, dan servis sekarang diganti dengan data contoh. Shift yang terbuka ikut ditutup, akun tetap ada.',
                action: 'Muat data contoh',
                run: () => {
                  loadSample()
                  navigate('/ringkasan')
                },
              })
            }
          >
            Muat data contoh
          </Button>
          <Button
            variant="warn"
            onClick={() =>
              setAsk({
                title: 'Kosongkan semua data?',
                body: 'Semua produk, pelanggan, transaksi, pesanan online, servis, dan shift terhapus dan tidak bisa dikembalikan. Akun dan pengaturan toko tetap ada.',
                action: 'Kosongkan data',
                run: () => {
                  clearData()
                  navigate('/ringkasan')
                },
              })
            }
          >
            Kosongkan data
          </Button>
        </div>
      </Block>

      <p className="px-2 pt-3">
        <Link to="/kredit-foto" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
          Lihat kredit dan lisensi foto
        </Link>
      </p>
      {ask && <Confirm title={ask.title} body={ask.body} action={ask.action} onConfirm={ask.run} onClose={() => setAsk(null)} />}
    </div>
  )
}
