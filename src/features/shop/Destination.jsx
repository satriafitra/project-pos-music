import { ArrowSquareOutIcon } from '@phosphor-icons/react'
import { hasCoords, mapsUrl } from '../../lib/geo'
import { useShop } from '../../store/useShop'

/* Who receives the order and where, written the same way before and after ordering. */
export default function Destination({ address, pickup }) {
  const settings = useShop((s) => s.settings)
  return (
    <address className="not-italic">
      <span className="block font-semibold">{address.name}</span>
      <span className="block">{address.phone}</span>
      <span className="block max-w-[46ch]">{pickup ? [settings.storeName, settings.address].filter(Boolean).join(', ') : `${address.street}, ${address.city}`}</span>
      {!pickup && hasCoords(address) && (
        <a href={mapsUrl(address.lat, address.lng)} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1.5 font-semibold underline underline-offset-4">
          Lihat titik di peta
          <ArrowSquareOutIcon weight="bold" size={15} aria-hidden="true" />
        </a>
      )}
    </address>
  )
}
