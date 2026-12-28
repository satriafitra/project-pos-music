import { useState } from 'react'
import { StarIcon } from '@phosphor-icons/react'
import { Button, Tag } from '../../components/ui'
import { formatDate, starText } from '../../lib/format'
import { Stars } from './Stars'

const FIRST = 4

export default function Reviews({ reviews, stats }) {
  const [all, setAll] = useState(false)
  if (!reviews.length) return <p className="text-soft">Belum ada ulasan. Pembeli bisa menulisnya setelah barang sampai.</p>
  const written = reviews.filter((r) => r.text)
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-12">
      <div>
        <p className="flex items-center gap-3">
          <StarIcon weight="fill" size={44} aria-hidden="true" className="text-amber" />
          <span className="wide text-6xl">{starText(stats.stars)}</span>
          <span className="text-soft">dari 5,0</span>
        </p>
        <p className="mt-1">
          {reviews.length} rating, {written.length} ulasan
        </p>
        <ul className="mt-4 space-y-1.5">
          {[5, 4, 3, 2, 1].map((n) => {
            const count = reviews.filter((r) => r.stars === n).length
            return (
              <li key={n} className="flex items-center gap-2.5">
                <span className="flex w-9 items-center gap-1 font-semibold">
                  <StarIcon weight="fill" size={15} aria-hidden="true" className="text-amber" />
                  {n}
                  <span className="sr-only"> bintang</span>
                </span>
                <span aria-hidden="true" className="h-2.5 flex-1 rounded-full bg-sunken">
                  <span className="block h-full rounded-full bg-fern" style={{ width: `${(count / reviews.length) * 100}%` }} />
                </span>
                <span className="w-6 text-right text-soft">{count}</span>
              </li>
            )
          })}
        </ul>
      </div>
      <div>
        {written.length === 0 ? (
          <p className="text-soft">Pembeli memberi bintang tanpa ulasan tertulis.</p>
        ) : (
          <ul>
            {written.slice(0, all ? undefined : FIRST).map((r) => (
              <li key={r.id} className="border-b border-line py-4 first:pt-0 last:border-b-0">
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <strong>{r.name}</strong>
                  <Stars value={r.stars} />
                  <span className="text-sm text-soft">{formatDate(r.at)}</span>
                  {r.sample && <Tag>Ulasan contoh</Tag>}
                </p>
                {r.variantLabel && <p className="text-sm text-soft">Varian: {r.variantLabel}</p>}
                <p className="mt-1.5 max-w-[65ch]">{r.text}</p>
              </li>
            ))}
          </ul>
        )}
        {written.length > FIRST && (
          <Button className="mt-3" onClick={() => setAll(!all)}>
            {all ? 'Ringkas ulasan' : `Lihat ${written.length - FIRST} ulasan lain`}
          </Button>
        )}
      </div>
    </div>
  )
}
