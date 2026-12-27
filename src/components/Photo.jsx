import { useState } from 'react'
import clsx from 'clsx'
import { PHOTOS } from '../data/photos'
import { categoryLabel, categoryPaint } from '../data/categories'

/* Studio shots on white (`cut`) blend into their category's paint colour; every other photo fills its frame. */
export default function Photo({ id, alt = '', category, sizes = '320px', className, eager = false, quiet = false, imgRef }) {
  const [state, setState] = useState('loading')
  const photo = PHOTOS[id]
  if (!photo || state === 'error') {
    return (
      <div className={clsx('grid place-items-center bg-sunken p-2 text-center text-xs text-soft', className)}>
        <span className={quiet ? 'sr-only' : undefined}>{state === 'error' ? 'Foto gagal dimuat' : category ? `${categoryLabel(category)}, belum ada foto` : 'Belum ada foto'}</span>
      </div>
    )
  }
  return (
    <div
      className={clsx('overflow-hidden', photo.cut ? 'bg-surf' : 'bg-sunken', className)}
      style={photo.cut ? { backgroundColor: categoryPaint(category) } : undefined}
    >
      <img
        ref={imgRef}
        src={`/photos/${id}.webp`}
        srcSet={`/photos/${id}-s.webp ${photo.sw}w, /photos/${id}.webp ${photo.w}w`}
        sizes={sizes}
        width={photo.w}
        height={photo.h}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : undefined}
        decoding="async"
        onLoad={() => setState('ready')}
        onError={() => setState('error')}
        style={{ objectPosition: photo.pos }}
        className={clsx(
          'size-full transition-[opacity,scale] duration-300',
          photo.cut ? 'object-contain p-[6%] mix-blend-multiply' : 'object-cover',
          state === 'loading' && 'opacity-0',
        )}
      />
    </div>
  )
}
