import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import { Button, Field, MoneyInput } from '../components/ui'
import Strings from '../components/Strings'
import { PHOTOS } from '../data/photos'
import { formatDate, rupiah } from '../lib/format'
import { useShop } from '../store/useShop'
import { useUi } from '../store/useUi'

export default function OpenStore() {
  const { shift, shifts, openShift, settings } = useShop()
  const ring = useUi((s) => s.ring)
  const ringAll = useUi((s) => s.ringAll)
  const navigate = useNavigate()
  const last = shifts[0]
  const [cashier, setCashier] = useState(last?.cashier ?? '')
  const [cash, setCash] = useState(last?.counted ?? 0)
  const [error, setError] = useState('')
  const [leaving, setLeaving] = useState(false)
  const hero = PHOTOS['toko']

  useEffect(() => {
    document.title = 'Buka toko | Senar'
  }, [])

  if (shift && !leaving) return <Navigate to="/kasir" replace />

  const submit = (e) => {
    e.preventDefault()
    if (!cashier.trim()) return setError('Tulis nama kasir yang bertugas.')
    setLeaving(true)
    ringAll()
    openShift(cashier.trim(), cash)
    setTimeout(() => navigate('/kasir'), 520)
  }

  return (
    <main className="grid min-h-dvh bg-paper lg:grid-cols-[minmax(0,1.35fr)_minmax(420px,1fr)]">
      <div className="relative h-[34dvh] overflow-hidden bg-bar lg:h-auto">
        <motion.img
          src="/photos/toko.webp"
          srcSet={`/photos/toko-s.webp ${hero?.sw}w, /photos/toko.webp ${hero?.w}w`}
          sizes="(min-width: 1024px) 58vw, 100vw"
          width={hero?.w}
          height={hero?.h}
          fetchPriority="high"
          alt="Dinding toko penuh gitar akustik yang digantung"
          className="absolute inset-0 size-full object-cover"
          initial={{ scale: 1.08 }}
          animate={{ scale: 1 }}
          transition={{ duration: 1.4, ease: [0.2, 0.7, 0.2, 1] }}
        />
      </div>

      <div className="relative flex flex-col justify-center px-5 py-10 sm:px-12">
        <motion.div
          className="mx-auto w-full max-w-md"
          initial={{ opacity: 0, x: 20 }}
          animate={leaving ? { opacity: 0, x: -20 } : { opacity: 1, x: 0 }}
          transition={{ duration: 0.35 }}
        >
          <p className="wide text-2xl">Senar</p>
          <Strings trigger={ring.n || 1} strum gap={6} className="my-6 hidden w-full text-pine lg:block" />
          <h1 className="wide mt-6 text-[clamp(1.9rem,1.4rem+2vw,2.9rem)] lg:mt-0">Buka laci, mulai jualan</h1>
          <p className="mt-3 text-soft">
            {settings.storeName}, {formatDate(new Date(), 'EEEE d MMMM yyyy')}. Isi kasir yang bertugas dan uang yang ada di laci sekarang.
          </p>
          <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
            <Field label="Nama kasir" error={error}>
              {(p) => (
                <input
                  {...p}
                  className="field"
                  autoComplete="off"
                  value={cashier}
                  onChange={(e) => {
                    setCashier(e.target.value)
                    setError('')
                  }}
                />
              )}
            </Field>
            <Field
              label="Kas awal di laci"
              hint={last ? `Hitungan tutup shift terakhir ${rupiah(last.counted)}` : 'Boleh nol kalau laci masih kosong'}
            >
              {(p) => <MoneyInput {...p} value={cash} onChange={setCash} />}
            </Field>
            <Button type="submit" variant="main" className="min-h-14! w-full text-lg">
              Buka shift
            </Button>
          </form>
          <p className="mt-6 text-sm text-soft">
            Versi template: belum ada login. Data disimpan di browser ini saja, dan semua produk serta transaksi awal adalah contoh.
          </p>
        </motion.div>
      </div>
    </main>
  )
}
