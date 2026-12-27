import clsx from 'clsx'
import Photo from '../../components/Photo'
import { CATEGORIES } from '../../data/categories'

/* Items without a photo get their name on a printed label, never a picture of something else. */
export default function ProductPhoto({ product, className, big, bare, ...rest }) {
  if (product.photo) return <Photo id={product.photo} category={product.category} className={className} {...rest} />
  return (
    <div className={clsx('relative overflow-hidden', CATEGORIES.find((c) => c.id === product.category)?.tile, className)}>
      <span aria-hidden="true" className={clsx('rings absolute inset-0', big ? '[--u:46px]' : '[--u:19px]')} />
      {!bare && (
        <span aria-hidden="true" className={clsx('wide absolute left-0 top-0 max-w-full', big ? 'px-[14%] pt-[24%] text-4xl' : 'px-[14%] pt-[22%] text-[17px]')}>
          {product.name}
        </span>
      )}
    </div>
  )
}
