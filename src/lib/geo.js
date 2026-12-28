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

const withPrefix = (value, prefix, pattern) => {
  const text = (value ?? '').trim()
  if (!text) return ''
  return pattern.test(text) ? text : `${prefix} ${text}`
}

function parseNominatim(data) {
  const a = data?.address ?? {}
  const roadBase = a.road || a.pedestrian || a.footway || a.residential || a.path || ''
  const road = roadBase && a.house_number ? `${roadBase} No. ${a.house_number}` : roadBase
  const village = a.village || a.suburb || a.quarter || a.neighbourhood || a.hamlet || ''
  const district = a.city_district || a.township || (a.county && a.town ? a.town : '') || ''
  const regency = a.county || a.city || a.municipality || a.state_district || a.town || ''
  const province = a.state || ''
  const postcode = a.postcode || ''
  const isRegency = Boolean(a.county && !a.city)
  return { road, village, district, regency, province, postcode, isRegency, fallback: data?.display_name ?? '' }
}

function parseArcgis(data) {
  const a = data?.address
  if (!a) return null
  const road = (a.Address || '').trim()
  const village = (a.Neighborhood || '').trim()
  const district = (a.City || '').trim()
  const regency = (a.Subregion || a.District || a.MetroArea || a.City || '').trim()
  const province = (a.Region || '').trim()
  const postcode = (a.Postal || '').trim()
  return { road, village, district, regency, province, postcode, fallback: a.LongLabel || '' }
}

function composeAddress(arc, nom) {
  const road = arc?.road || nom?.road || ''
  const village = arc?.village || nom?.village || ''
  const regency = arc?.regency || nom?.regency || ''
  const rawDistrict = arc?.district || nom?.district || ''
  const district = rawDistrict && rawDistrict.toLowerCase() !== village.toLowerCase() ? rawDistrict : ''
  const province = arc?.province || nom?.province || ''
  const postcode = arc?.postcode || nom?.postcode || ''
  const isUrban = /^(kota\b|jakarta\b)/i.test(regency) || (!nom?.isRegency && Boolean(nom && !nom.isRegency && regency && !/^kab/i.test(regency)))

  const villagePart = withPrefix(village, isUrban ? 'Kel.' : 'Desa', /^(desa|kel\.?|kelurahan|kampung|kp\.?)\b/i)
  const districtPart = withPrefix(district, 'Kec.', /^(kec\.?|kecamatan)\b/i)
  const regionPart = [province, postcode].filter(Boolean).join(' ')

  let street = cleanList([road, villagePart, districtPart, regionPart]).join(', ')
  if (!street) {
    const fallback = arc?.fallback || nom?.fallback || ''
    street = fallback
      .split(',')
      .slice(0, 4)
      .map((s) => s.trim())
      .join(', ')
  }

  return {
    street: street.slice(0, 240),
    city: (regency || province).slice(0, 60),
    parts: { road, village: villagePart, district: districtPart, regency, province, postcode },
  }
}

async function fetchArcgis(lat, lng, signal) {
  const url = `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/reverseGeocode?f=json&location=${encodeURIComponent(`${lng},${lat}`)}&langCode=id`
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error('ArcGIS reverse geocode gagal.')
  const data = await res.json()
  if (data.error) throw new Error(data.error.message || 'ArcGIS tidak menemukan alamat.')
  return parseArcgis(data)
}

async function fetchNominatim(lat, lng, signal) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&zoom=18&addressdetails=1&accept-language=id`
  const res = await fetch(url, { signal, headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error('Nominatim reverse geocode gagal.')
  return parseNominatim(await res.json())
}

export async function reverseGeocode(lat, lng, signal) {
  const [arcRes, nomRes] = await Promise.allSettled([fetchArcgis(lat, lng, signal), fetchNominatim(lat, lng, signal)])
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')
  const arc = arcRes.status === 'fulfilled' ? arcRes.value : null
  const nom = nomRes.status === 'fulfilled' ? nomRes.value : null
  if (!arc && !nom) throw new Error('Gagal membaca detail alamat dari koordinat.')
  return composeAddress(arc, nom)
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
  }))
}
