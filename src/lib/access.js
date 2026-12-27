/* Role-based access. Menus, page addresses, and store actions all ask this one table. */
export const ROLES = {
  admin: { label: 'Penjual', note: 'Memantau dan mengatur seluruh toko', home: '/ringkasan' },
  kasir: { label: 'Kasir', note: 'Melayani pembeli di toko dan pesanan online', home: '/kasir' },
  pengguna: { label: 'Pembeli', note: 'Belanja dan melacak pesanan', home: '/toko' },
}
export const ROLE_IDS = Object.keys(ROLES)
export const roleLabel = (role) => ROLES[role]?.label ?? role

const ALL = ['admin']
const STAFF = ['admin', 'kasir']
export const PERMISSIONS = [
  { id: 'monitor', label: 'Dashboard dan aktivitas toko', roles: ALL },
  { id: 'laporan', label: 'Laporan omzet dan laba', roles: ALL },
  { id: 'jual', label: 'Kasir, shift, dan laci', roles: STAFF },
  { id: 'pesanan', label: 'Memproses pesanan online', roles: STAFF },
  { id: 'transaksi', label: 'Transaksi, pelunasan, dan retur', roles: STAFF },
  { id: 'servis', label: 'Meja servis', roles: STAFF },
  { id: 'pelanggan', label: 'Data pelanggan', roles: STAFF },
  { id: 'produk', label: 'Melihat produk dan stok', roles: STAFF },
  { id: 'produk.ubah', label: 'Mengubah produk, harga, dan modal', roles: ALL },
  { id: 'promo', label: 'Voucher dan diskon barang', roles: ALL },
  { id: 'akun', label: 'Mengelola akun dan role', roles: ALL },
  { id: 'atur', label: 'Pengaturan toko dan data', roles: ALL },
  { id: 'belanja', label: 'Belanja dan melacak pesanan sendiri', roles: ['admin', 'pengguna'] },
]
const TABLE = Object.fromEntries(PERMISSIONS.map((p) => [p.id, new Set(p.roles)]))

export const can = (account, permission) => Boolean(account?.active && TABLE[permission]?.has(account.role))

/* Which permission each staff page asks for. The router and the menu both read this. */
export const PAGES = {
  '/ringkasan': 'monitor',
  '/laporan': 'laporan',
  '/kasir': 'jual',
  '/buka-kasir': 'jual',
  '/shift': 'jual',
  '/pesanan': 'pesanan',
  '/transaksi': 'transaksi',
  '/servis': 'servis',
  '/produk': 'produk',
  '/pelanggan': 'pelanggan',
  '/promo': 'promo',
  '/akun': 'akun',
  '/pengaturan': 'atur',
}
export function canOpen(account, address) {
  const path = address.split('?')[0]
  return can(account, PAGES[path] ?? (path.startsWith('/toko') ? 'belanja' : 'atur'))
}
