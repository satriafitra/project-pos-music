import Strings from './Strings'

export default function Loading() {
  return (
    <div role="status" className="flex h-[60vh] flex-col items-center justify-center gap-4 text-soft">
      <Strings trigger={1} strum className="w-40" />
      Membuka halaman
    </div>
  )
}
