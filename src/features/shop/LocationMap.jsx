import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { DEFAULT_CENTER, hasCoords } from '../../lib/geo'

const PIN_ICON = L.divIcon({
  className: '',
  iconSize: [30, 38],
  iconAnchor: [15, 36],
  html: `<div style="width:30px;height:30px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#c4501b;border:3px solid #fff8ec;box-shadow:0 4px 10px rgba(42,26,17,.45);display:grid;place-items:center"><div style="width:9px;height:9px;border-radius:50%;background:#fff8ec"></div></div>`,
})

export default function LocationMap({ lat, lng, onSelect }) {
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
