import { StarIcon } from '@phosphor-icons/react'
import clsx from 'clsx'

/* Five stars for one review. The number is always readable, not only the colour. */
export function Stars({ value, size = 17, className }) {
  return (
    <span role="img" aria-label={`${value} dari 5 bintang`} className={clsx('inline-flex gap-0.5', className)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <StarIcon key={n} weight={n <= value ? 'fill' : 'regular'} size={size} aria-hidden="true" className={n <= value ? 'text-amber' : 'text-edge'} />
      ))}
    </span>
  )
}
