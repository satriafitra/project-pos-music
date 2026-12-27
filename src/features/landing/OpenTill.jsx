import { Link } from 'react-router-dom'
import clsx from 'clsx'
import { ROLES } from '../../lib/access'
import { useAccount } from '../../store/useAccount'

/* The main button is a record half out of its sleeve. Hovering pulls the record further out and spins it. */
export default function OpenTill({ small = false }) {
  const account = useAccount()
  const back = { admin: 'Ke dashboard', kasir: 'Kembali ke kasir', pengguna: 'Ke toko' }[account?.role]
  return (
    <Link
      to={account ? ROLES[account.role].home : '/masuk'}
      className={clsx(
        'press group inline-flex shrink-0 items-center whitespace-nowrap rounded-full bg-amber font-semibold text-coal [--deep:#8f5611]',
        small ? 'min-h-11 gap-2 pl-4 pr-1.5 max-[400px]:pr-4 [--rise:3px]' : 'min-h-15 gap-4 pl-7 pr-2 text-lg [--rise:6px]',
      )}
    >
      {back ?? 'Masuk'}
      <span
        aria-hidden="true"
        className={clsx('vinyl block transition-transform duration-700 ease-out group-hover:rotate-[300deg] group-hover:scale-110 group-focus-visible:rotate-[300deg]', small ? 'size-8 max-[400px]:hidden' : 'size-11')}
      />
    </Link>
  )
}
