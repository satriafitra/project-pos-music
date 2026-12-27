import { Link, Navigate, useLocation } from 'react-router-dom'
import { can, PERMISSIONS, ROLES, roleLabel } from '../lib/access'
import { useAccount } from '../store/useAccount'
import { useShop } from '../store/useShop'
import Vinyl from './Vinyl'

/* Wraps a page that needs a permission. Guests sign in first; the wrong role is told so instead of being bounced around. */
export default function Guard({ need, shift: needsShift, children }) {
  const account = useAccount()
  const shift = useShop((s) => s.shift)
  const { pathname, search } = useLocation()
  if (!account) return <Navigate to="/masuk" replace state={{ from: pathname + search }} />
  if (!can(account, need)) {
    const owners = PERMISSIONS.find((p) => p.id === need).roles.map((r) => roleLabel(r).toLowerCase())
    return (
      <section className="mx-auto flex max-w-xl flex-col items-start px-5 py-16">
        <Vinyl className="size-28" />
        <h1 className="wide mt-6 text-3xl">Halaman ini untuk {owners.join(' dan ')}</h1>
        <p className="mt-2 text-soft">Anda masuk sebagai {account.name}, dengan role {roleLabel(account.role).toLowerCase()}.</p>
        <Link to={ROLES[account.role].home} className="mt-6 inline-flex min-h-12 items-center rounded-full bg-pine px-6 font-semibold text-on-pine">
          Ke halaman saya
        </Link>
      </section>
    )
  }
  if (needsShift && !shift) return <Navigate to="/buka-kasir" replace />
  return children
}
