import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowLeftIcon } from '@phosphor-icons/react'
import clsx from 'clsx'
import { Button, Field } from '../components/ui'
import Strings from '../components/Strings'
import StorageWarning from '../components/StorageWarning'
import Vinyl from '../components/Vinyl'
import PasswordInput from '../features/auth/PasswordInput'
import { check, focusFirstError, nameError, passwordError, phoneError, usernameError } from '../features/auth/validate'
import { SAMPLE_LOGINS } from '../data/accounts'
import { canOpen, ROLES } from '../lib/access'
import { passwordFits } from '../lib/hash'
import { useAccount } from '../store/useAccount'
import { useShop } from '../store/useShop'
import { useUi } from '../store/useUi'

const EASE = [0.2, 0.7, 0.2, 1]
const COVERS = {
  admin: { bg: 'bg-amber text-coal', art: 'ampli', at: '-bottom-3 right-2 h-[38%]', tilt: -5 },
  kasir: { bg: 'bg-rust text-white', art: 'efek', at: '-bottom-6 right-4 h-[46%]', tilt: 2 },
  pengguna: { bg: 'bg-cream text-coal', art: 'elektrik', at: '-right-6 bottom-3 h-[38%]', tilt: 6 },
}

/* A sample account is offered only while its published password still works. */
function useSampleLogins() {
  const accounts = useShop((s) => s.accounts)
  return SAMPLE_LOGINS.filter((l) => accounts.some((a) => a.id === l.id && a.active && a.username === l.username && passwordFits(a, l.password)))
}

function Covers({ logins, picked, onPick }) {
  return (
    <ul className="grid grid-cols-3 gap-2.5 sm:gap-5">
      {logins.map((l, i) => {
        const c = COVERS[l.role]
        const on = picked === l.username
        return (
          <motion.li
            key={l.id}
            initial={{ y: 60, rotate: 0 }}
            animate={{ y: on ? -10 : 0, rotate: on ? 0 : c.tilt }}
            transition={{ type: 'spring', stiffness: 170, damping: 17, delay: on ? 0 : i * 0.05 }}
            className="relative"
          >
            <motion.span
              aria-hidden="true"
              className="vinyl absolute left-[8%] top-0 aspect-square w-[84%]"
              animate={{ y: on ? '-38%' : '0%', rotate: on ? 200 : 0 }}
              transition={{ duration: 0.6, ease: EASE }}
            />
            <button
              type="button"
              aria-pressed={on}
              onClick={() => onPick(l)}
              className={clsx('on-bar group relative flex aspect-[4/5] w-full flex-col items-start overflow-hidden rounded-[18px] p-3 text-left shadow-lift sm:rounded-[26px] sm:p-5', c.bg)}
            >
              <span className="wide block text-[clamp(1.05rem,2.2vw,1.9rem)]">{ROLES[l.role].label}</span>
              <span className="mt-1.5 hidden text-[14px] leading-snug md:block">{ROLES[l.role].note}</span>
              <img src={`/cut/${c.art}.webp`} alt="" className={clsx('absolute w-auto max-w-none transition-transform duration-500 group-hover:-translate-y-2 group-hover:rotate-3', c.at)} />
            </button>
          </motion.li>
        )
      })}
    </ul>
  )
}

function SignInForm({ values, setValues, onDone }) {
  const signIn = useShop((s) => s.signIn)
  const [errors, setErrors] = useState({})
  const change = (key) => (e) => {
    setValues({ ...values, [key]: e.target.value })
    setErrors({})
  }
  const submit = (e) => {
    e.preventDefault()
    const form = e.currentTarget
    const wrong = check({
      username: values.username.trim() ? '' : 'Isi username.',
      password: values.password ? '' : 'Isi password.',
    })
    const result = wrong ? null : signIn(values.username, values.password)
    if (wrong || result.error) {
      setErrors(wrong ?? { password: result.error })
      return focusFirstError(form)
    }
    onDone(result.account)
  }
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field label="Username" error={errors.username}>
        {(p) => <input {...p} className="field min-h-12!" autoComplete="username" autoCapitalize="none" spellCheck="false" value={values.username} onChange={change('username')} />}
      </Field>
      <Field label="Password" error={errors.password}>
        {(p) => <PasswordInput {...p} autoComplete="current-password" value={values.password} onChange={change('password')} />}
      </Field>
      <Button type="submit" variant="main" className="min-h-14! w-full text-lg">
        Masuk
      </Button>
    </form>
  )
}

function SignUpForm({ onDone }) {
  const signUp = useShop((s) => s.signUp)
  const [values, setValues] = useState({ name: '', phone: '', username: '', password: '' })
  const [errors, setErrors] = useState({})
  const field = (key) => ({
    value: values[key],
    onChange: (e) => {
      setValues({ ...values, [key]: e.target.value })
      setErrors({ ...errors, [key]: undefined })
    },
  })
  const submit = (e) => {
    e.preventDefault()
    const form = e.currentTarget
    const wrong = check({
      name: nameError(values.name),
      phone: phoneError(values.phone),
      username: usernameError(values.username),
      password: passwordError(values.password),
    })
    const result = wrong ? null : signUp(values)
    if (wrong || result.error) {
      setErrors(wrong ?? { username: result.error })
      return focusFirstError(form)
    }
    onDone(result.account)
  }
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field label="Nama lengkap" error={errors.name}>{(p) => <input {...p} className="field min-h-12!" autoComplete="name" maxLength={60} {...field('name')} />}</Field>
      <Field label="Nomor telepon" error={errors.phone}>{(p) => <input {...p} type="tel" className="field min-h-12!" autoComplete="tel" {...field('phone')} />}</Field>
      <Field label="Username" error={errors.username}>{(p) => <input {...p} className="field min-h-12!" autoComplete="username" autoCapitalize="none" spellCheck="false" {...field('username')} />}</Field>
      <Field label="Password" hint="Minimal 8 karakter dan ada angkanya" error={errors.password}>{(p) => <PasswordInput {...p} autoComplete="new-password" {...field('password')} />}</Field>
      <Button type="submit" variant="main" className="min-h-14! w-full text-lg">
        Buat akun pembeli
      </Button>
    </form>
  )
}

export default function Login({ joining = false }) {
  const account = useAccount()
  const logins = useSampleLogins()
  const { ring, ringAll, ringString } = useUi()
  const navigate = useNavigate()
  const { state } = useLocation()
  const [values, setValues] = useState({ username: '', password: '' })

  useEffect(() => {
    document.title = `${joining ? 'Daftar' : 'Masuk'} | Senar`
    window.scrollTo(0, 0)
  }, [joining])

  if (account) return <Navigate to={state?.from && canOpen(account, state.from) ? state.from : ROLES[account.role].home} replace />

  // Signing in renders this page again with an account, and the line above moves on.
  const done = () => ringAll()

  return (
    <main className="flex min-h-dvh flex-col overflow-hidden bg-green text-cream">
      <StorageWarning />
      <header className="mx-auto flex w-full max-w-[1300px] items-center justify-between gap-4 px-5 pt-5 sm:px-10">
        <Link to="/" aria-label="Senar, ke halaman depan" className="on-bar wide flex min-h-11 items-center gap-3 rounded-full text-3xl">
          <Vinyl className="size-10" />
          Senar
        </Link>
        <Link to="/" className="on-bar inline-flex min-h-11 items-center gap-2 rounded-full bg-cream px-4 font-semibold text-coal transition-colors hover:bg-white sm:px-5">
          <ArrowLeftIcon weight="bold" size={18} aria-hidden="true" />
          Halaman depan
        </Link>
      </header>

      <div className="mx-auto grid w-full max-w-[1300px] flex-1 items-center gap-x-16 gap-y-8 px-5 py-8 sm:px-10 lg:grid-cols-[minmax(0,1fr)_420px]">
        <div>
          <h1 className="wide text-[clamp(2.6rem,6.4vw,5.6rem)]">{joining ? 'Daftar, lalu pilih gitarnya' : 'Siapa yang masuk?'}</h1>
          {!joining && logins.length > 0 && (
            <>
              <p className="mt-3 max-w-[46ch] sm:text-lg">Ketuk satu sampul untuk mengisi akun contohnya, atau tulis akun Anda sendiri.</p>
              <div className="mt-12 max-w-[680px] sm:mt-24">
                <Covers
                  logins={logins}
                  picked={values.username}
                  onPick={(l) => {
                    setValues({ username: l.username, password: l.password })
                    ringString(SAMPLE_LOGINS.indexOf(l) * 2)
                  }}
                />
              </div>
            </>
          )}
          {joining && (
            <p className="mt-4 max-w-[46ch] text-lg">Akun pembeli dipakai untuk menyimpan keranjang, alamat, dan melacak pesanan. Akun kasir dan penjual dibuat oleh penjual.</p>
          )}
        </div>

        <motion.section
          aria-label={joining ? 'Formulir daftar' : 'Formulir masuk'}
          key={joining}
          initial={{ y: 30 }}
          animate={{ y: 0 }}
          transition={{ duration: 0.5, ease: EASE }}
          className="overflow-hidden rounded-[30px] bg-panel text-ink shadow-lift"
        >
          <div aria-hidden="true" className="stripes h-3.5" />
          <div className="px-6 pb-6 pt-6 sm:px-8 sm:pb-8">
            {state?.why && (
              <p role="status" className="mb-4 rounded-ctl bg-sunken px-4 py-2.5">
                {state.why}
              </p>
            )}
            {joining ? <SignUpForm onDone={done} /> : <SignInForm values={values} setValues={setValues} onDone={done} />}
            <p className="mt-4 text-center">
              {joining ? 'Sudah punya akun?' : 'Baru mau belanja?'}{' '}
              <Link
                to={joining ? '/masuk' : '/daftar'}
                state={state}
                className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
              >
                {joining ? 'Masuk' : 'Daftar akun pembeli'}
              </Link>
            </p>
            <button type="button" onClick={() => navigate('/toko')} className="min-h-11 w-full text-center font-semibold underline underline-offset-4">
              Lihat toko tanpa akun
            </button>
          </div>
        </motion.section>
      </div>
      <Strings trigger={ring.n || 1} strum gap={7} className="relative w-full shrink-0" />
      <p className="mx-auto w-full max-w-[1300px] px-5 pb-5 pt-1 text-sm sm:px-10">Versi template. Akun, produk, dan pesanan hanya tersimpan di browser ini.</p>
    </main>
  )
}
