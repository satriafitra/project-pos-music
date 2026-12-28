import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { SignOutIcon } from '@phosphor-icons/react'
import { Button, Field, Segmented } from '../../components/ui'
import PasswordInput from '../../features/auth/PasswordInput'
import LocationPicker from '../../features/shop/LocationPicker'
import { check, focusFirstError, nameError, passwordError, phoneError } from '../../features/auth/validate'
import { hasCoords } from '../../lib/geo'
import { useAccount } from '../../store/useAccount'
import { useShop } from '../../store/useShop'
import { useUi } from '../../store/useUi'

const THEMES = [
  { id: 'light', label: 'Terang' },
  { id: 'dark', label: 'Gelap' },
]
const ONOFF = [
  { id: true, label: 'Nyala' },
  { id: false, label: 'Mati' },
]
const CARD = 'rounded-panel bg-panel p-5 shadow-soft sm:p-7'

function Details({ account }) {
  const saveProfile = useShop((s) => s.saveProfile)
  const toast = useUi((s) => s.toast)
  const [v, setV] = useState({
    name: account.name,
    phone: account.phone,
    street: account.address?.street ?? '',
    city: account.address?.city ?? '',
    lat: account.address?.lat ?? null,
    lng: account.address?.lng ?? null,
  })
  const [errors, setErrors] = useState({})
  const field = (key) => ({ value: v[key], onChange: (e) => { setV({ ...v, [key]: e.target.value }); setErrors({}) } })
  const applyLocation = ({ lat, lng, street, city }) => {
    setV((prev) => ({
      ...prev,
      lat,
      lng,
      ...(street ? { street } : {}),
      ...(city ? { city } : {}),
    }))
    setErrors({})
  }
  const submit = (e) => {
    e.preventDefault()
    const wrong = check({ name: nameError(v.name), phone: phoneError(v.phone) })
    setErrors(wrong ?? {})
    if (wrong) return focusFirstError(e.currentTarget)
    saveProfile({
      name: v.name.trim(),
      phone: v.phone.trim(),
      address: { street: v.street.trim(), city: v.city.trim(), ...(hasCoords(v) ? { lat: v.lat, lng: v.lng } : { lat: null, lng: null }) },
    })
    toast('Data akun tersimpan.')
  }
  return (
    <form onSubmit={submit} noValidate className={CARD}>
      <h2 className="wide mb-4 text-2xl">Data dan alamat</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nama lengkap" error={errors.name}>{(p) => <input {...p} className="field" autoComplete="name" maxLength={60} {...field('name')} />}</Field>
        <Field label="Nomor telepon" error={errors.phone}>{(p) => <input {...p} type="tel" className="field" autoComplete="tel" {...field('phone')} />}</Field>
        <LocationPicker lat={v.lat} lng={v.lng} onPick={applyLocation} />
        <Field label="Alamat">{(p) => <input {...p} className="field" autoComplete="street-address" maxLength={240} {...field('street')} />}</Field>
        <Field label="Kota atau kabupaten">{(p) => <input {...p} className="field" autoComplete="address-level2" maxLength={60} {...field('city')} />}</Field>
      </div>
      <Button type="submit" variant="main" className="mt-5">Simpan data</Button>
    </form>
  )
}

function Password() {
  const saveProfile = useShop((s) => s.saveProfile)
  const toast = useUi((s) => s.toast)
  const [old, setOld] = useState('')
  const [next, setNext] = useState('')
  const [errors, setErrors] = useState({})
  const submit = (e) => {
    e.preventDefault()
    const form = e.currentTarget
    const wrong = check({ old: old ? '' : 'Isi password lama.', next: passwordError(next) })
    const result = wrong ? null : saveProfile({ oldPassword: old, password: next })
    if (wrong || result.error) {
      setErrors(wrong ?? { old: result.error })
      return focusFirstError(form)
    }
    setOld('')
    setNext('')
    setErrors({})
    toast('Password diganti.')
  }
  return (
    <form onSubmit={submit} noValidate className={CARD}>
      <h2 className="wide mb-4 text-2xl">Ganti password</h2>
      <div className="space-y-4">
        <Field label="Password lama" error={errors.old}>{(p) => <PasswordInput {...p} autoComplete="current-password" value={old} onChange={(e) => setOld(e.target.value)} />}</Field>
        <Field label="Password baru" hint="Minimal 8 karakter dan ada angkanya" error={errors.next}>{(p) => <PasswordInput {...p} autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />}</Field>
      </div>
      <Button type="submit" className="mt-5">Ganti password</Button>
    </form>
  )
}

export default function Profile() {
  const account = useAccount()
  const settings = useShop((s) => s.settings)
  const updateSettings = useShop((s) => s.updateSettings)
  const signOut = useShop((s) => s.signOut)
  const navigate = useNavigate()
  useEffect(() => {
    document.title = 'Akun saya | Senar'
  }, [])
  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="wide text-[clamp(2.2rem,1.6rem+2vw,3.4rem)]">{account.name}</h1>
          <p className="text-soft">Masuk sebagai {account.username}</p>
        </div>
        <Button
          variant="warn"
          icon={SignOutIcon}
          onClick={() => {
            navigate('/toko')
            signOut()
          }}
        >
          Keluar
        </Button>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Details account={account} />
          <section className={CARD}>
            <h2 className="wide mb-4 text-2xl">Tampilan dan suara</h2>
            <div className="flex flex-wrap gap-6">
              <div>
                <p className="mb-1.5 text-sm font-semibold">Tema</p>
                <Segmented label="Tema" options={THEMES} value={settings.theme} onChange={(theme) => updateSettings({ theme })} />
              </div>
              <div>
                <p className="mb-1.5 text-sm font-semibold">Suara senar</p>
                <Segmented label="Suara senar" options={ONOFF} value={settings.sound} onChange={(sound) => updateSettings({ sound })} />
              </div>
            </div>
          </section>
        </div>
        <Password />
      </div>
    </>
  )
}
