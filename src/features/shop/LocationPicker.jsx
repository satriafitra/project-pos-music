import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { ArrowSquareOutIcon, CrosshairIcon, MagnifyingGlassIcon, MapPinIcon, TrashIcon } from '@phosphor-icons/react'
import { Button } from '../../components/ui'
import { DEFAULT_CENTER, formatCoords, getGpsPosition, hasCoords, mapsUrl, reverseGeocode, searchPlace } from '../../lib/geo'

const PIN_ICON = L.divIcon({
  className: '',
  iconSize: [30, 38],
  iconAnchor: [15, 36],
  html: `<div style="width:30px;height:30px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#c4501b;border:3px solid #fff8ec;box-shadow:0 4px 10px rgba(42,26,17,.45);display:grid;place-items:center"><div style="width:9px;height:9px;border-radius:50%;background:#fff8ec"></div></div>`,
})

function MapCanvas({ lat, lng, onSelect }) {
  const host = useRef(null)
  const mapRef = useRef(null)
  const markerRef = useRef(null)
  const onSelectRef = useRef(onSelect)

  useEffect(() => {
    onSelectRef.current = onSelect
  }, [onSelect])

  useEffect(() => {
    const start = hasCoords({ lat, lng }) ? [lat, lng] : DEFAULT_CENTER
    const map = L.map(host.current, { zoomControl: true }).setView(start, hasCoords({ lat, lng }) ? 17 : 12)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map)

    const placeMarker = (pos) => {
      if (markerRef.current) {
        markerRef.current.setLatLng(pos)
      } else {
        const m = L.marker(pos, { icon: PIN_ICON, draggable: true }).addTo(map)
        m.on('dragend', () => {
          const p = m.getLatLng()
          onSelectRef.current(Number(p.lat.toFixed(6)), Number(p.lng.toFixed(6)))
        })
        markerRef.current = m
      }
    }

    if (hasCoords({ lat, lng })) placeMarker(start)

    map.on('click', (e) => {
      const nextLat = Number(e.latlng.lat.toFixed(6))
      const nextLng = Number(e.latlng.lng.toFixed(6))
      placeMarker([nextLat, nextLng])
      onSelectRef.current(nextLat, nextLng)
    })

    mapRef.current = map
    const timer = setTimeout(() => map.invalidateSize(), 60)
    return () => {
      clearTimeout(timer)
      map.remove()
      mapRef.current = null
      markerRef.current = null
    }
    // Mount map once; subsequent lat/lng updates are handled by the sync effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    if (!hasCoords({ lat, lng })) {
      if (markerRef.current) {
        markerRef.current.remove()
        markerRef.current = null
      }
      return
    }
    const pos = [lat, lng]
    if (markerRef.current) {
      markerRef.current.setLatLng(pos)
    } else {
      const m = L.marker(pos, { icon: PIN_ICON, draggable: true }).addTo(map)
      m.on('dragend', () => {
        const p = m.getLatLng()
        onSelectRef.current(Number(p.lat.toFixed(6)), Number(p.lng.toFixed(6)))
      })
      markerRef.current = m
    }
    map.setView(pos, Math.max(map.getZoom(), 16), { animate: true })
  }, [lat, lng])

  return <div ref={host} className="isolate z-0 h-64 w-full overflow-hidden rounded-ctl border border-edge bg-sunken sm:h-72" />
}

export default function LocationPicker({ lat, lng, onPick }) {
  const [open, setOpen] = useState(false)
  const [locating, setLocating] = useState(false)
  const [resolving, setResolving] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const [results, setResults] = useState([])
  const abortRef = useRef(null)
  const pinned = hasCoords({ lat, lng })

  useEffect(() => () => abortRef.current?.abort(), [])

  const applyCoords = async (nextLat, nextLng, preset) => {
    setError('')
    setResults([])
    if (preset) {
      onPick({ lat: nextLat, lng: nextLng, street: preset.street, city: preset.city })
      setStatus('Titik dipilih. Geser pin di peta kalau kurang pas, lalu lengkapi nomor rumah jika perlu.')
      return
    }
    onPick({ lat: nextLat, lng: nextLng })
    abortRef.current?.abort()
    const ctrl = new AbortController()
    abortRef.current = ctrl
    setResolving(true)
    setStatus('Mengambil nama jalan dari titik koordinat...')
    try {
      const addr = await reverseGeocode(nextLat, nextLng, ctrl.signal)
      onPick({ lat: nextLat, lng: nextLng, street: addr.street, city: addr.city })
      setStatus(
        addr.street || addr.city
          ? 'Alamat otomatis terisi dari titik peta. Lengkapi nomor rumah atau patokan bila perlu.'
          : 'Titik koordinat tersimpan. Tulis alamat jalan secara manual di bawah.',
      )
    } catch (err) {
      if (err.name === 'AbortError') return
      setStatus('Titik koordinat tersimpan, tetapi nama jalan gagal diambil otomatis. Anda bisa ketik alamatnya di bawah.')
    } finally {
      setResolving(false)
    }
  }

  const locate = async () => {
    setError('')
    setStatus('Meminta lokasi GPS perangkat...')
    setLocating(true)
    try {
      const pos = await getGpsPosition()
      setOpen(true)
      await applyCoords(pos.lat, pos.lng)
    } catch (err) {
      setStatus('')
      setError(err.message)
      setOpen(true)
    } finally {
      setLocating(false)
    }
  }

  const runSearch = async () => {
    if (query.trim().length < 3) {
      setError('Ketik minimal 3 huruf nama jalan, perumahan, atau kota.')
      return
    }
    setError('')
    setSearching(true)
    try {
      const rows = await searchPlace(query)
      setResults(rows)
      if (!rows.length) setError('Lokasi tidak ditemukan. Coba kata kunci lebih umum atau klik langsung di peta.')
    } catch {
      setError('Pencarian peta sedang bermasalah. Anda bisa klik titik langsung di peta.')
    } finally {
      setSearching(false)
    }
  }

  return (
    <div className="space-y-3 rounded-ctl bg-sunken/70 p-3.5 sm:col-span-2 sm:p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button icon={CrosshairIcon} disabled={locating} onClick={locate}>
          {locating ? 'Mencari GPS...' : 'Pakai lokasi GPS'}
        </Button>
        <Button icon={MapPinIcon} onClick={() => setOpen((x) => !x)}>
          {open ? 'Tutup peta' : pinned ? 'Atur titik di peta' : 'Pilih titik di peta'}
        </Button>
        {pinned && (
          <Button
            variant="quiet"
            icon={TrashIcon}
            className="px-3! text-sm"
            onClick={() => {
              onPick({ lat: null, lng: null })
              setStatus('')
              setError('')
            }}
          >
            Hapus titik
          </Button>
        )}
      </div>

      {pinned && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="slim text-soft">
            Koordinat rumah: <strong className="text-ink">{formatCoords(lat, lng)}</strong>
          </span>
          <a
            href={mapsUrl(lat, lng)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-semibold underline underline-offset-4"
          >
            Cek di Google Maps
            <ArrowSquareOutIcon weight="bold" size={15} aria-hidden="true" />
          </a>
        </div>
      )}

      {status && (
        <p role="status" className="text-sm text-soft">
          {resolving ? `${status}` : status}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm font-semibold text-alert">
          {error}
        </p>
      )}

      {open && (
        <div className="space-y-2.5 pt-1">
          <div className="flex gap-2">
            <div className="relative min-w-0 flex-1">
              <MagnifyingGlassIcon weight="bold" size={18} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-3 text-soft" />
              <input
                type="search"
                className="field pl-10!"
                placeholder="Cari jalan, perumahan, atau kecamatan..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    runSearch()
                  }
                }}
              />
            </div>
            <Button disabled={searching} onClick={runSearch}>
              {searching ? 'Mencari...' : 'Cari'}
            </Button>
          </div>

          {results.length > 0 && (
            <ul className="divide-y divide-line overflow-hidden rounded-ctl border border-edge bg-panel text-sm">
              {results.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => applyCoords(r.lat, r.lng, r)}
                    className="flex w-full items-start gap-2 px-3.5 py-2.5 text-left transition-colors hover:bg-sunken"
                  >
                    <MapPinIcon weight="fill" size={17} aria-hidden="true" className="mt-0.5 shrink-0 text-rust" />
                    <span className="line-clamp-2">{r.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          <MapCanvas lat={lat} lng={lng} onSelect={(nextLat, nextLng) => applyCoords(nextLat, nextLng)} />
          <p className="text-xs text-soft">Klik peta atau seret pin oranye tepat ke titik rumah Anda. Alamat dan kota akan terisi otomatis dan tetap bisa diedit manual.</p>
        </div>
      )}
    </div>
  )
}
