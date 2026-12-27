import { useState } from 'react'
import { StarIcon } from '@phosphor-icons/react'
import clsx from 'clsx'
import { Button, Field } from '../../components/ui'
import ProductPhoto from '../shop/ProductPhoto'
import { Stars } from '../shop/Stars'
import { groupUnits } from '../../lib/orders'
import { useShop } from '../../store/useShop'
import { useUi } from '../../store/useUi'

const WORDS = ['', 'Buruk', 'Kurang', 'Cukup', 'Bagus', 'Bagus sekali']

function Item({ order, item }) {
  const mine = useShop((s) => s.reviews.find((r) => r.orderNo === order.no && r.productId === item.productId))
  const rateProduct = useShop((s) => s.rateProduct)
  const { toast, ringAll } = useUi()
  const [editing, setEditing] = useState(false)
  const [stars, setStars] = useState(mine?.stars ?? 0)
  const [text, setText] = useState(mine?.text ?? '')
  const [error, setError] = useState('')
  const open = editing || !mine

  const submit = (e) => {
    e.preventDefault()
    if (!stars) return setError('Pilih jumlah bintangnya dulu.')
    if (!rateProduct(order.id, item.productId, stars, text.trim())) return toast('Ulasan belum bisa disimpan.')
    setEditing(false)
    ringAll()
    toast('Terima kasih. Ulasan Anda tampil di halaman barang.')
  }

  return (
    <li className="flex gap-4 border-b border-line py-4 last:border-b-0">
      <ProductPhoto product={item} bare className="size-16 shrink-0 rounded-ctl" sizes="64px" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold leading-snug">{item.name}</p>
        {open ? (
          <form onSubmit={submit}>
            <fieldset aria-describedby={error ? `bintang-${item.productId}` : undefined}>
              <legend className="sr-only">Bintang untuk {item.name}</legend>
              <div className="-ml-2 flex flex-wrap items-center">
                {[1, 2, 3, 4, 5].map((n) => (
                  <label key={n} className="grid size-11 cursor-pointer place-items-center rounded-full transition-transform hover:scale-115 has-focus-visible:outline-3 has-focus-visible:outline-pine">
                    <input
                      type="radio"
                      name={`bintang-${item.productId}`}
                      className="sr-only"
                      checked={stars === n}
                      onChange={() => {
                        setStars(n)
                        setError('')
                      }}
                    />
                    <span className="sr-only">
                      {n} bintang, {WORDS[n]}
                    </span>
                    <StarIcon weight={n <= stars ? 'fill' : 'regular'} size={30} aria-hidden="true" className={clsx(n <= stars ? 'text-amber' : 'text-edge')} />
                  </label>
                ))}
                <span className="ml-2 font-semibold">{WORDS[stars]}</span>
              </div>
            </fieldset>
            {error && (
              <p id={`bintang-${item.productId}`} role="alert" className="text-alert">
                {error}
              </p>
            )}
            <Field label="Ceritakan barangnya (boleh kosong)" className="mt-1">
              {(p) => <textarea {...p} className="field min-h-20! py-2" maxLength={300} value={text} onChange={(e) => setText(e.target.value)} />}
            </Field>
            <Button type="submit" variant="main" className="mt-3">
              {mine ? 'Simpan perubahan' : 'Kirim ulasan'}
            </Button>
          </form>
        ) : (
          <>
            <Stars value={mine.stars} size={20} className="mt-1" />
            {mine.text && <p className="mt-1">{mine.text}</p>}
            <Button className="mt-2" onClick={() => setEditing(true)}>
              Ubah ulasan
            </Button>
          </>
        )}
      </div>
    </li>
  )
}

export default function RateItems({ order }) {
  const items = [...new Map(groupUnits(order.lines).map((g) => [g.productId, g])).values()]
  return (
    <section aria-labelledby="ulas" className="rounded-panel bg-panel p-5 shadow-soft sm:p-7">
      <h2 id="ulas" className="wide text-2xl">
        Bagaimana barangnya?
      </h2>
      <ul>
        {items.map((item) => (
          <Item key={item.productId} order={order} item={item} />
        ))}
      </ul>
    </section>
  )
}
