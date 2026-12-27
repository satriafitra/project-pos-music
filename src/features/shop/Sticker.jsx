import clsx from 'clsx'

/* The discount the seller set, stuck on the corner of the photo. */
export default function Sticker({ value, big, className }) {
  if (!value) return null
  return (
    <span
      className={clsx(
        'burst pointer-events-none absolute z-10 grid place-items-center bg-rust text-center leading-none text-white transition-transform duration-300 -rotate-12 group-hover:rotate-6 group-hover:scale-110',
        big ? 'size-28' : 'size-[62px]',
        className,
      )}
    >
      <span>
        <span className={clsx('slim block font-semibold', big ? 'text-[15px]' : 'text-[11px]')}>Diskon</span>
        <span className={clsx('wide block', big ? 'text-3xl' : 'text-[17px]')}>{value}%</span>
      </span>
    </span>
  )
}
