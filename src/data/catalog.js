import { addDays, format, subDays } from 'date-fns'

/* Shop-window details for the sample products: discount, description, specification, colours, and versions.
   A variant is [colour, hex, version, extra price, units, photo]. The first one describes the stock a product already has. */
const SUNBURST = ['Sunburst', '#a8551c']
const BLACK = ['Black', '#1c1a1a']
const WHITE = ['Olympic White', '#f1e8d0']
const CHERRY = ['Cherry', '#8b1f22']
const NATURAL = ['Natural', '#d9a45f']

export const SHOP_INFO = {
  p01: { rename: ['Stratocaster Sunburst', 'Stratocaster'], discount: 15, about: 'Bentuk Stratocaster klasik dengan tiga single coil dan sakelar lima posisi. Enak untuk clean, funk, sampai blues, dan bodinya mengikuti badan saat dimainkan lama.', detail: [['Bodi', 'Alder'], ['Pickup', '3 single coil'], ['Bridge', 'Tremolo'], ['Jumlah fret', '22']], variants: [[...SUNBURST, 'Fretboard maple'], [...SUNBURST, 'Fretboard rosewood', 600_000, 2], [...BLACK, 'Fretboard maple', 0, 2], [...WHITE, 'Fretboard rosewood', 600_000, 1]] },
  p02: { rename: ['Telecaster Butterscotch', 'Telecaster'], discount: 10, about: 'Telecaster dengan warna butterscotch dan pickguard hitam. Bunyinya terang dan tegas, cocok untuk country, rock, dan ritme yang harus terdengar di antara band.', detail: [['Bodi', 'Ash'], ['Leher', 'Maple'], ['Pickup', '2 single coil'], ['Bridge', 'Hardtail']], variants: [['Butterscotch', '#dda148', 'Kanan'], ['Butterscotch', '#dda148', 'Kidal', 1_200_000, 1], [...BLACK, 'Kanan', 0, 1]] },
  p03: { rename: ['Les Paul Classic Cherry', 'Les Paul Classic'], about: 'Les Paul dengan dua humbucker dan bodi mahoni yang padat. Sustain panjang dan bunyi tebal untuk rock dan blues.', detail: [['Bodi', 'Mahoni'], ['Pickup', '2 humbucker'], ['Bridge', 'Tune-o-matic']], variants: [[...CHERRY, 'Leher 60-an'], ['Honeyburst', '#c67a2b', 'Leher 60-an', 800_000, 1], ['Honeyburst', '#c67a2b', 'Leher 50-an', 800_000, 0]] },
  p04: { rename: ['SG Standard Heritage Cherry', 'SG Standard'], discount: 8, about: 'SG ringan dengan akses fret atas yang mudah. Dua humbucker memberi drive yang rapat tanpa jadi berlumpur.', detail: [['Bodi', 'Mahoni'], ['Pickup', '2 humbucker'], ['Bridge', 'Tune-o-matic']], variants: [['Heritage Cherry', '#7a1f1f', 'Standard'], [...BLACK, 'Standard', 0, 1]] },
  p05: { rename: ['Jazzmaster Teal', 'Jazzmaster'], discount: 12, about: 'Bodi offset dengan tremolo mengambang dan single coil lebar. Karakternya hangat, dipakai dari surf sampai shoegaze.', detail: [['Bodi', 'Offset'], ['Pickup', '2 single coil lebar'], ['Bridge', 'Tremolo mengambang']], variants: [['Teal', '#2f8f8a', 'Standard'], ['Candy Red', '#b3202a', 'Standard', 900_000, 2, 'jazzmaster-red']] },
  p06: { about: 'Top maple bermotif api di atas mahoni. Gitar serbabisa untuk yang mau satu gitar untuk banyak panggung.', detail: [['Top', 'Maple motif api'], ['Pickup', '2 humbucker'], ['Bridge', 'Stoptail']] },
  p07: { rename: ['ES-335 Sunburst', 'ES-335'], discount: 5, about: 'Semi hollow dengan center block. Hangat untuk jazz dan blues, dan tahan feedback saat dinaikkan volumenya.', detail: [['Bodi', 'Semi hollow'], ['Pickup', '2 humbucker'], ['Bridge', 'Tune-o-matic']], variants: [[...SUNBURST, 'Dot inlay'], [...CHERRY, 'Dot inlay', 0, 1], [...CHERRY, 'Block inlay', 2_500_000, 1]] },
  p08: { about: 'Telecaster dengan tremolo Bigsby untuk getaran nada yang halus. Tampilannya paling menonjol di dinding toko.', detail: [['Pickup', '2 single coil'], ['Bridge', 'Tremolo Bigsby']] },
  p09: { rename: ['SE Silver Sky Moon White', 'SE Silver Sky'], discount: 20, about: 'Tiga single coil dengan leher yang nyaman untuk bending. Pilihan masuk akal untuk naik kelas dari gitar pertama.', detail: [['Bodi', 'Poplar'], ['Pickup', '3 single coil'], ['Bridge', 'Tremolo'], ['Jumlah fret', '22']], variants: [['Moon White', '#ece7da', 'Fretboard rosewood'], ['Moon White', '#ece7da', 'Fretboard maple', 300_000, 1], ['Stone Blue', '#7f97a6', 'Fretboard rosewood', 0, 2], ['Stone Blue', '#7f97a6', 'Fretboard maple', 300_000, 0]] },
  p10: { about: 'Finish relic yang dibuat tampak sudah lama dimainkan. Tiap unit punya bekas yang berbeda.', detail: [['Finish', 'Relic'], ['Pickup', '3 single coil'], ['Bridge', 'Tremolo']] },
  p11: { discount: 7, about: 'Les Paul Standard berwarna cherry burst dengan Bigsby. Berat, tebal, dan bergetar dengan halus.', detail: [['Pickup', '2 humbucker'], ['Bridge', 'Tremolo Bigsby'], ['Warna', 'Cherry burst']] },
  p13: { about: 'Reissue Telecaster 1952 dengan spesifikasi vintage. Untuk yang mencari rasa dan bunyi generasi pertama.', detail: [['Seri', 'Reissue 1952'], ['Pickup', '2 single coil'], ['Bridge', 'Tiga saddle']], variants: [['Butterscotch', '#dda148', 'Kanan'], ['Butterscotch', '#dda148', 'Kidal', 1_500_000, 1]] },
  p20: { discount: 10, about: 'Elektro akustik dengan top spruce solid. Bisa langsung masuk mixer untuk kafe dan ibadah.', detail: [['Top', 'Spruce solid'], ['Elektronik', 'Preamp']], variants: [[...NATURAL, 'Elektro akustik'], [...NATURAL, 'Elektro akustik, plus hardcase', 850_000, 2]] },
  p21: { discount: 12, about: 'Gitar klasik ukuran concert dari luthier lokal. Senar nilon, lembut di jari, dan pas untuk belajar petikan.', detail: [['Top', 'Cedar'], ['Senar', 'Nilon'], ['Ukuran', 'Concert']], variants: [[...NATURAL, 'Ukuran 4/4'], [...NATURAL, 'Ukuran 4/4, plus softcase', 250_000, 2]] },
  p22: { rename: ['Talman TCY20 Violin Sunburst', 'Talman TCY20'], discount: 18, about: 'Bodi tipis yang nyaman dipakai berdiri, dengan preamp dan tuner di samping. Favorit untuk pemain elektrik yang butuh akustik.', detail: [['Bodi', 'Tipis'], ['Elektronik', 'Preamp dan tuner']], variants: [['Violin Sunburst', '#b0521c', 'Standard'], [...BLACK, 'Standard', 0, 3]] },
  p23: { rename: ['Ukulele Sopran Mahoni', 'Ukulele'], discount: 15, about: 'Ukulele sopran kecil dan ringan. Empat senar nilon, cepat dikuasai, dan muat di tas.', detail: [['Bodi', 'Laminasi mahoni'], ['Senar', 'Nilon']], variants: [['Mahoni', '#7b4326', 'Sopran'], ['Mahoni', '#7b4326', 'Concert', 160_000, 6], ['Natural', '#d9a45f', 'Sopran', 0, 5]] },
  p24: { rename: ['Akustik Dreadnought Natural', 'Akustik Dreadnought'], about: 'Dreadnought bersuara lantang dengan top spruce. Untuk mengiringi nyanyi tanpa pengeras suara.', detail: [['Top', 'Spruce'], ['Bentuk', 'Dreadnought']], variants: [[...NATURAL, '12 senar'], [...NATURAL, '12 senar, plus pickup', 850_000, 3]] },
  p30: { rename: ['Jazz Bass Sunburst', 'Jazz Bass'], discount: 10, about: 'Jazz Bass dengan leher ramping dan dua single coil. Bunyinya jelas untuk slap maupun petikan jari.', detail: [['Pickup', '2 single coil'], ['Skala', '34 inci']], variants: [[...SUNBURST, '4 senar'], [...SUNBURST, '5 senar', 2_400_000, 1], [...BLACK, '4 senar', 0, 1]] },
  p31: { rename: ['Precision Bass Olympic White', 'Precision Bass'], about: 'Precision Bass dengan split coil. Satu bunyi tebal yang dipakai di ribuan rekaman.', detail: [['Pickup', 'Split coil'], ['Skala', '34 inci']], variants: [[...WHITE, '4 senar'], [...SUNBURST, '4 senar', 0, 1]] },
  p32: { about: 'Bass neck through dengan keluaran stereo. Bunyinya tajam dan mudah dikenali.', detail: [['Konstruksi', 'Neck through'], ['Keluaran', 'Stereo'], ['Warna', 'Fireglo']] },
  p33: { discount: 9, about: 'Bentuk Precision Bass awal dengan satu single coil. Sederhana, satu volume, satu tone.', detail: [['Pickup', '1 single coil'], ['Senar', '4']] },
  p40: { discount: 10, about: 'Ampli tabung 30 watt dengan dua speaker 12 inci. Clean berkilau dan breakup yang manis saat didorong.', detail: [['Daya', '30 watt tabung'], ['Speaker', '2 x 12 inci']], variants: [['Hitam', '#1c1a1a', 'Combo 2x12'], ['Hitam', '#1c1a1a', 'Combo 2x12, plus footswitch', 650_000, 1]] },
  p41: { about: 'Head tabung 50 watt dua kanal. Butuh kabinet terpisah.', detail: [['Daya', '50 watt tabung'], ['Kanal', '2']] },
  p50: { discount: 12, about: 'Overdrive hijau yang mendorong mid. Dipakai sendiri atau untuk merapatkan ampli yang sudah pecah.', detail: [['Jenis', 'Overdrive'], ['Daya', '9 V']] },
  p51: { about: 'Overdrive yang peka pada tekanan tangan. Bening saat pelan, kasar saat dipukul.', detail: [['Jenis', 'Overdrive'], ['Daya', '9 V']] },
  p52: { discount: 10, about: 'Distorsi dengan dua mode. Mode kedua lebih menonjol di mid untuk solo.', detail: [['Jenis', 'Distorsi 2 mode'], ['Daya', '9 V']] },
  p54: { discount: 25, about: 'Fuzz tebal dalam kotak kecil. Sustain panjang untuk lead yang menyanyi.', detail: [['Jenis', 'Fuzz'], ['Daya', '9 V']] },
  p60: { rename: ['Senar elektrik .010 satu set', 'Senar elektrik satu set'], discount: 10, about: 'Satu set senar elektrik isi enam. Ukuran .010 cocok untuk setelan standar.', detail: [['Isi', '6 senar'], ['Untuk', 'Gitar elektrik']], variants: [['', '', 'Ukuran .010'], ['', '', 'Ukuran .009', 0, 24], ['', '', 'Ukuran .011', 5_000, 18]] },
  p61: { rename: ['Senar akustik .012 satu set', 'Senar akustik satu set'], about: 'Satu set senar akustik. Ukuran .012 lebih lantang, .011 lebih ringan ditekan.', detail: [['Isi', '6 senar'], ['Untuk', 'Gitar akustik']], variants: [['', '', 'Ukuran .012'], ['', '', 'Ukuran .011', 0, 16]] },
  p62: { about: 'Satu set senar bass untuk skala 34 inci.', detail: [['Isi', '4 senar'], ['Untuk', 'Bass 34 inci']] },
  p63: { rename: ['Pick nilon .73, isi 6', 'Pick nilon, isi 6'], discount: 20, about: 'Pick nilon isi enam, tidak licin saat tangan berkeringat.', detail: [['Isi', '6 pick'], ['Bahan', 'Nilon']], variants: [['Hitam', '#1c1a1a', '.73 mm'], ['Hitam', '#1c1a1a', '1.0 mm', 0, 40], ['Oranye', '#e07a24', '.73 mm', 0, 35]] },
  p64: { discount: 15, about: 'Capo per yang bisa dipasang satu tangan. Bantalan karet supaya leher tidak tergores.', detail: [['Untuk', 'Gitar akustik'], ['Jenis', 'Per']], variants: [['Hitam', '#1c1a1a', ''], ['Perak', '#b9b9b4', '', 0, 8]] },
  p65: { rename: ['Kabel jack 3 meter', 'Kabel jack'], discount: 10, about: 'Kabel instrumen dengan jack 6,35 mm di kedua ujung.', detail: [['Jack', '6,35 mm']], variants: [['Hitam', '#1c1a1a', '3 meter'], ['Hitam', '#1c1a1a', '6 meter', 90_000, 10], ['Hijau', '#2f6b3f', '3 meter', 0, 7]] },
  p66: { discount: 18, about: 'Strap kulit lebar 6 cm supaya beban gitar terbagi di bahu.', detail: [['Lebar', '6 cm'], ['Bahan', 'Kulit']], variants: [['Cokelat', '#6b3d20', ''], ['Hitam', '#1c1a1a', '', 0, 9], ['Tan', '#b9783f', '', 20_000, 4]] },
  p67: { about: 'Tuner jepit yang membaca getaran, jadi tetap akurat di tempat ramai.', detail: [['Jenis', 'Jepit, kromatik']] },
}

/* Adds the details above once. The colour leaves the name because it is now a choice, unless the seller already renamed the item. Stock the shop already has stays with the first variant. */
export function withShopInfo(product) {
  const info = SHOP_INFO[product.id]
  if (!info || product.variants !== undefined) return product
  const { variants: rows, rename, ...rest } = info
  const next = { ...product, ...rest, name: product.name === rename?.[0] ? rename[1] : product.name, discount: info.discount ?? 0, variants: null }
  if (!rows) return next
  next.variants = rows.map(([color, hex, version, add = 0, , photo], i) => ({ id: `v${i + 1}`, color, hex, version, add, photo: photo ?? null }))
  if (product.serials) {
    const extra = rows.flatMap((r, i) => (i ? Array.from({ length: r[4] ?? 0 }, (_, n) => [`CTH-V${product.id.slice(1)}-${i + 1}${n + 1}`, `v${i + 1}`]) : []))
    next.unitOf = Object.fromEntries([...product.serials.map((sn) => [sn, 'v1']), ...extra])
    next.serials = [...product.serials, ...extra.map(([sn]) => sn)]
    next.stock = next.serials.length
  } else {
    next.variants.forEach((v, i) => {
      v.stock = i ? (rows[i][4] ?? 0) : product.stock
    })
    next.stock = next.variants.reduce((s, v) => s + v.stock, 0)
  }
  return next
}

const day = (d) => format(d, 'yyyy-MM-dd')
export function buildVouchers() {
  const now = new Date()
  const row = (id, code, type, value, max, min, scope, quota, rest) => ({
    id, code, type, value, max, min, scope, quota, perBuyer: 1, from: day(subDays(now, 3)), until: day(addDays(now, 27)), active: true, createdAt: subDays(now, 3).toISOString(), ...rest,
  })
  return [
    row('w1', 'SENAR10', 'pct', 10, 250_000, 300_000, 'semua', 100),
    row('w2', 'ONGKIRNOL', 'ongkir', 95_000, 0, 500_000, 'semua', 60, { perBuyer: 2 }),
    row('w3', 'PETIK250', 'rp', 250_000, 0, 3_000_000, 'kat:akustik', 25),
    row('w4', 'STRAT5', 'pct', 5, 900_000, 0, 'brg:p01', 10),
    row('w5', 'BASSNAIK', 'pct', 7, 1_500_000, 10_000_000, 'kat:bass', 15, { active: false }),
  ]
}

const WORDS = {
  elektrik: ['Setelan pabriknya sudah enak, tinggal main.', 'Finish rapi dan pickup tidak berdengung.', 'Leher halus, warna sesuai foto.', 'Packing tebal, sampai tanpa lecet.'],
  akustik: ['Suaranya bulat, action sudah rendah.', 'Preamp aman dipakai di kafe.', 'Cocok untuk belajar, senar tidak keras.', 'Kayunya rapi, tidak ada bagian kasar.'],
  bass: ['Low end tebal, leher lurus.', 'Pickup bersih, balance di strap enak.'],
  ampli: ['Clean-nya jernih, volume rumah pun masih enak.', 'Datang dengan kabel dan tabung aman.'],
  efek: ['Knob halus, tidak ada noise aneh.', 'Pas untuk mendorong ampli tabung.', 'Kecil dan kuat, aman di pedalboard.'],
  aksesori: ['Sesuai deskripsi, cepat dikemas.', 'Dipakai tiap minggu, masih bagus.', 'Harga pas, akan pesan lagi.'],
}
const PEOPLE = ['Contoh Ayu', 'Contoh Bagas', 'Contoh Citra', 'Contoh Dimas', 'Contoh Eka', 'Contoh Fajar', 'Contoh Gita', 'Contoh Hana']

/* Invented like the rest of the sample data, and marked `sample` so the product page can say so.
   An item never has more reviews than units sold. */
export function buildReviews(products, sales) {
  const now = new Date()
  return products.flatMap((p, i) => {
    if (!SHOP_INFO[p.id]) return []
    const sold = sales.flatMap((x) => x.lines).reduce((t, l) => (l.productId === p.id ? t + l.qty : t), 0)
    const count = Math.min(sold, 3 + ((i * 7) % 9))
    return Array.from({ length: count }, (_, n) => {
      const roll = (i * 31 + n * 17) % 20
      const words = WORDS[p.category]
      const variant = p.variants?.[(i + n) % p.variants.length]
      return {
        id: `r${p.id}-${n}`,
        productId: p.id,
        variantLabel: variant ? [variant.color, variant.version].filter(Boolean).join(', ') : '',
        orderNo: null,
        accountId: null,
        name: PEOPLE[(i * 3 + n) % PEOPLE.length],
        stars: roll === 0 ? 3 : roll < 6 ? 4 : 5,
        text: n < words.length && n < 4 ? words[(i + n) % words.length] : '',
        at: subDays(now, 2 + n * 5 + (i % 4)).toISOString(),
        sample: true,
      }
    })
  })
}
