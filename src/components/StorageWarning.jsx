import { WarningIcon } from '@phosphor-icons/react'
import { useStorageHealth } from '../lib/storage'

export default function StorageWarning() {
  const failed = useStorageHealth((s) => s.failed)
  if (!failed) return null
  return (
    <p role="alert" className="flex items-start gap-3 bg-fiesta px-4 py-3 font-semibold text-on-fiesta xl:px-6">
      <WarningIcon weight="bold" size={20} aria-hidden="true" className="mt-0.5 shrink-0" />
      <span>
        Data tidak tersimpan di browser ini, dan akan hilang kalau halaman ditutup. Unduh cadangan dari Pengaturan, lalu kosongkan ruang
        disk atau keluar dari mode penyamaran.
      </span>
    </p>
  )
}
