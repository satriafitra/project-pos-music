export const DEFAULT_CENTER = [-6.2088, 106.8456]

export const hasCoords = (addr) =>
  typeof addr?.lat === 'number' && typeof addr?.lng === 'number' && Number.isFinite(addr.lat) && Number.isFinite(addr.lng)

export const formatCoords = (lat, lng) => `${lat.toFixed(6)}, ${lng.toFixed(6)}`

export const mapsUrl = (lat, lng) => `https://www.google.com/maps?q=${lat},${lng}`

export function getGpsPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Browser ini belum mendukung GPS.'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: Number(pos.coords.latitude.toFixed(6)), lng: Number(pos.coords.longitude.toFixed(6)), accuracy: pos.coords.accuracy }),
      (err) => {
        if (err.code === 1) reject(new Error('Izin lokasi ditolak. Aktifkan izin lokasi di browser, atau pilih titik langsung di peta.'))
        else if (err.code === 2) reject(new Error('Sinyal lokasi sedang tidak tersedia. Coba lagi atau pilih titik langsung di peta.'))
        else if (err.code === 3) reject(new Error('Waktu pencarian GPS habis. Coba lagi atau geser titik langsung di peta.'))
        else reject(new Error('Gagal membaca lokasi GPS. Silakan pilih titik langsung di peta.'))
      },
      { enableHighAccuracy: true, timeout: 12_000, maximumAge: 30_000 },
    )
  })
}

const cleanList = (parts) => {
  const seen = new Set()
  return parts
    .map((p) => (p ?? '').trim())
    .filter((p) => {
      if (!p) return false
      const key = p.toLowerCase()
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
}

function parseAddress(data) {
  const a = data?.address ?? {}
  const road = a.road || a.pedestrian || a.footway || a.residential || a.path || a.neighbourhood || a.hamlet || ''
  const roadLine = road && a.house_number ? `${road} No. ${a.house_number}` : road
  const area = a.village || a.suburb || a.quarter || a.city_district || a.township || ''
  const city = a.city || a.town || a.county || a.municipality || a.state_district || a.state || ''
  const streetParts = cleanList([roadLine, area && area.toLowerCase() !== city.toLowerCase() ? area : ''])
  let street = streetParts.join(', ')
  if (!street && data?.display_name) {
    street = data.display_name
      .split(',')
      .slice(0, 3)
      .map((s) => s.trim())
      .join(', ')
  }
  return {
    street: street.slice(0, 160),
    city: city.slice(0, 60),
  }
}

export async function reverseGeocode(lat, lng, signal) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&zoom=18&addressdetails=1&accept-language=id`
  const res = await fetch(url, { signal, headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error('Gagal membaca nama jalan dari koordinat.')
  const data = await res.json()
  return parseAddress(data)
}

export async function searchPlace(query, signal) {
  const q = query.trim()
  if (q.length < 3) return []
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(q)}&countrycodes=id&limit=5&addressdetails=1&accept-language=id`
  const res = await fetch(url, { signal, headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error('Gagal mencari lokasi.')
  const rows = await res.json()
  return rows.map((r) => ({
    id: String(r.place_id),
    label: r.display_name,
    lat: Number(Number(r.lat).toFixed(6)),
    lng: Number(Number(r.lon).toFixed(6)),
    ...parseAddress(r),
  }))
}
