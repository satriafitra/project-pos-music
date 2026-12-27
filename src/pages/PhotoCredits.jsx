import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeftIcon } from '@phosphor-icons/react'
import { PageHead } from '../components/ui'
import Photo from '../components/Photo'
import { PHOTOS } from '../data/photos'
import { ROLES } from '../lib/access'
import { useAccount } from '../store/useAccount'

export default function PhotoCredits() {
  const account = useAccount()
  useEffect(() => {
    document.title = 'Kredit foto | Senar'
    window.scrollTo(0, 0)
  }, [])
  return (
    <main className="mx-auto max-w-[1100px] px-4 py-6 sm:py-8 xl:px-6">
      <Link to={account ? ROLES[account.role].home : '/'} className="mb-3 inline-flex min-h-11 items-center gap-2 font-semibold underline underline-offset-4">
        <ArrowLeftIcon weight="bold" size={18} aria-hidden="true" />
        Kembali
      </Link>
      <PageHead
        title="Kredit foto"
        note="Semua foto berlisensi terbuka dari Wikimedia Commons dan Flickr. Foto diperkecil, sebagian dipangkas atau dihapus latarnya, dan diubah ke WebP."
      />
      <ul className="grid gap-x-8 sm:grid-cols-2">
        {Object.entries(PHOTOS).map(([id, p]) => (
          <li key={id} className="flex gap-4 border-t border-line py-4">
            <Photo id={id} alt="" sizes="80px" className="size-20 shrink-0 rounded-ctl" />
            <div className="min-w-0 [overflow-wrap:anywhere]">
              <a href={p.source} target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-4">
                {p.title}
              </a>
              <p className="text-soft">Oleh {p.by}</p>
              {p.licenseUrl ? (
                <a href={p.licenseUrl} target="_blank" rel="noreferrer license" className="text-sm underline underline-offset-4">
                  {p.license}
                </a>
              ) : (
                <p className="text-sm">{p.license}</p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </main>
  )
}
