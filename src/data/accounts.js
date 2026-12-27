import { hashPassword } from '../lib/hash'

/* Sample accounts for trying each role. Change these passwords from the Akun page before real use. */
export const SAMPLE_LOGINS = [
  { id: 'u-admin', username: 'admin', password: 'admin123', name: 'Admin Toko', role: 'admin' },
  { id: 'u-kasir', username: 'kasir', password: 'kasir123', name: 'Kasir Toko', role: 'kasir' },
  { id: 'u-pengguna', username: 'pengguna', password: 'pengguna123', name: 'Pembeli Contoh', role: 'pengguna' },
]

export const buildAccounts = () =>
  SAMPLE_LOGINS.map(({ password, ...a }) => ({
    ...a,
    phone: a.role === 'pengguna' ? '0800-0000-0007' : '',
    address: a.role === 'pengguna' ? { street: 'Jalan Contoh No. 7', city: 'Kota Contoh' } : null,
    active: true,
    salt: a.id,
    hash: hashPassword(password, a.id),
    createdAt: new Date().toISOString(),
  }))
