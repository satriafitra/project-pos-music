import { useMemo, useState } from 'react'
import { CheckIcon, PlusIcon } from '@phosphor-icons/react'
import clsx from 'clsx'
import { Button, Dialog, Empty, Field, PageHead, Segmented, Tag } from '../components/ui'
import PasswordInput from '../features/auth/PasswordInput'
import { check, focusFirstError, nameError, passwordError, usernameError } from '../features/auth/validate'
import { PERMISSIONS, ROLE_IDS, ROLES, roleLabel } from '../lib/access'
import { friendlyDate } from '../lib/format'
import { useAccount } from '../store/useAccount'
import { useShop } from '../store/useShop'
import { useUi } from '../store/useUi'

const FILTERS = [{ id: '', label: 'Semua' }, ...ROLE_IDS.map((id) => ({ id, label: ROLES[id].label }))]
const DISC = { admin: 'bg-amber text-coal', kasir: 'bg-rust text-white', pengguna: 'bg-fern text-white' }

function AccountForm({ account, onClose }) {
  const me = useAccount()
  const saveAccount = useShop((s) => s.saveAccount)
  const toast = useUi((s) => s.toast)
  const [v, setV] = useState({ name: '', username: '', role: 'kasir', active: true, ...account, password: '' })
  const [errors, setErrors] = useState({})
  const own = account.id === me.id
  const change = (patch) => {
    setV({ ...v, ...patch })
    setErrors({})
  }
  return (
    <Dialog title={account.id ? `Ubah ${account.username}` : 'Akun baru'} width={480} onClose={onClose}>
      {(close) => (
        <form
          noValidate
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            const form = e.currentTarget
            const wrong = check({
              name: nameError(v.name),
              username: usernameError(v.username),
              password: account.id && !v.password ? '' : passwordError(v.password),
            })
            const result = wrong ? null : saveAccount({ id: account.id, name: v.name.trim(), username: v.username, role: v.role, active: v.active, password: v.password })
            if (wrong || result.error) {
              setErrors(wrong ?? { username: result.error })
              return focusFirstError(form)
            }
            toast(`Akun ${result.account.username} tersimpan.`)
            close()
          }}
        >
          <Field label="Nama" error={errors.name}>{(p) => <input {...p} className="field" autoComplete="off" maxLength={60} value={v.name} onChange={(e) => change({ name: e.target.value })} />}</Field>
          <Field label="Username" error={errors.username}>{(p) => <input {...p} className="field" autoComplete="off" autoCapitalize="none" spellCheck="false" value={v.username} onChange={(e) => change({ username: e.target.value })} />}</Field>
          <Field label={account.id ? 'Password baru' : 'Password'} hint={account.id ? 'Kosongkan kalau tidak diganti' : 'Minimal 8 karakter dan ada angkanya'} error={errors.password}>
            {(p) => <PasswordInput {...p} autoComplete="new-password" value={v.password} onChange={(e) => change({ password: e.target.value })} />}
          </Field>
          {own ? (
            <p className="rounded-ctl bg-sunken px-4 py-3">Ini akun yang sedang Anda pakai, jadi role dan statusnya tidak bisa diubah dari sini.</p>
          ) : (
            <>
              <div>
                <p className="mb-1.5 text-sm font-semibold">Role</p>
                <Segmented label="Role" options={FILTERS.slice(1)} value={v.role} onChange={(role) => change({ role })} className="flex!" />
                <p className="mt-1.5 text-sm text-soft">{ROLES[v.role].note}</p>
              </div>
              <label className="flex min-h-11 cursor-pointer items-center gap-3">
                <input type="checkbox" className="size-5 accent-pine" checked={v.active} onChange={(e) => change({ active: e.target.checked })} />
                Akun boleh masuk
              </label>
            </>
          )}
          <Button type="submit" variant="main" className="min-h-13! w-full">
            Simpan akun
          </Button>
        </form>
      )}
    </Dialog>
  )
}

export default function Accounts() {
  const accounts = useShop((s) => s.accounts)
  const log = useShop((s) => s.log)
  const orders = useShop((s) => s.orders)
  const me = useAccount()
  const [role, setRole] = useState('')
  const [editing, setEditing] = useState(null)
  const rows = accounts.filter((a) => !role || a.role === role)
  // The feed keeps the newest first, so the first sign-in found per person is the latest one.
  const lastSeen = useMemo(() => {
    const m = new Map()
    for (const l of log) if (l.text === 'masuk' && !m.has(l.who)) m.set(l.who, l.at)
    return m
  }, [log])

  return (
    <div className="mx-auto max-w-[1300px] px-4 py-6 sm:py-8 xl:px-6">
      <PageHead title="Akun" note={`${accounts.length} akun, ${accounts.filter((a) => a.active).length} aktif`}>
        <Button variant="main" icon={PlusIcon} onClick={() => setEditing({})}>
          Tambah akun
        </Button>
      </PageHead>
      <Segmented label="Saring role" options={FILTERS} value={role} onChange={setRole} className="mb-5 max-sm:flex! [&>button]:max-sm:px-1.5!" />
      {rows.length === 0 ? (
        <Empty title="Belum ada akun dengan role ini" body="Tambah akun baru dan pilih rolenya." />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((a) => {
            const bought = orders.filter((o) => o.accountId === a.id && o.status !== 'draf').length
            return (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => setEditing(a)}
                  aria-label={`Ubah akun ${a.username}`}
                  className={clsx('group flex size-full items-center gap-4 rounded-panel bg-panel p-5 text-left shadow-soft transition-transform duration-200 hover:-translate-y-1', !a.active && 'opacity-65')}
                >
                  <span aria-hidden="true" className="vinyl relative grid size-18 shrink-0 place-items-center transition-transform duration-700 group-hover:rotate-[360deg]">
                    <span className={clsx('wide grid size-9 place-items-center rounded-full text-lg', DISC[a.role])}>{a.name[0]}</span>
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold leading-snug">{a.name}</span>
                    <span className="slim block text-soft">{a.username}</span>
                    <span className="mt-1.5 flex flex-wrap gap-1.5">
                      <Tag>{roleLabel(a.role)}</Tag>
                      {!a.active && <Tag tone="act">Nonaktif</Tag>}
                      {a.id === me.id && <Tag tone="done">Anda</Tag>}
                    </span>
                    <span className="mt-1.5 block text-sm text-soft">
                      {lastSeen.has(a.name) ? `Masuk ${friendlyDate(lastSeen.get(a.name)).toLowerCase()}` : 'Belum pernah masuk'}
                      {bought > 0 && `, ${bought} pesanan`}
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}

      <section aria-labelledby="hak" className="mt-10 rounded-panel bg-panel p-5 shadow-soft sm:p-7">
        <h2 id="hak" className="wide text-2xl">
          Siapa boleh apa
        </h2>
        <p className="mt-1 text-soft">Menu, alamat halaman, dan tindakan mengikuti tabel ini. Mengubahnya lewat berkas src/lib/access.js.</p>
        <div className="thin-scroll mt-4 overflow-x-auto" tabIndex={0} role="region" aria-labelledby="hak">
          <table className="w-full min-w-[520px]">
            <thead>
              <tr className="border-b border-edge">
                <th scope="col" className="py-2 text-left font-semibold">
                  Hak
                </th>
                {ROLE_IDS.map((id) => (
                  <th key={id} scope="col" className="w-28 px-2 text-center font-semibold">
                    {ROLES[id].label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PERMISSIONS.map((p) => (
                <tr key={p.id} className="border-b border-line last:border-b-0">
                  <th scope="row" className="py-2.5 text-left font-normal">
                    {p.label}
                  </th>
                  {ROLE_IDS.map((id) => (
                    <td key={id} className="text-center">
                      {p.roles.includes(id) ? (
                        <span className={clsx('mx-auto grid size-7 place-items-center rounded-full', DISC[id])}>
                          <CheckIcon weight="bold" size={15} aria-hidden="true" />
                          <span className="sr-only">Boleh</span>
                        </span>
                      ) : (
                        <span className="sr-only">Tidak boleh</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {editing && <AccountForm account={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}
