import { addDays, format, setHours, setMinutes, startOfDay, subDays, subMinutes } from 'date-fns'
import { buildReviews, buildVouchers, withShopInfo } from './catalog'
import { variantLabel } from '../lib/variants'

/* Sample data for trying the app. Prices, stock, people, and sales are invented; only the photos and model names are real. */

const item = (id, sku, name, brand, category, price, cost, rest) => ({
  id, sku, name, brand, category, price, cost, minStock: 0, specs: [], photo: null, ...rest,
})
const serial = (list) => ({ serials: list, stock: list.length })

export const SAMPLE_PRODUCTS = [
  item('p01', 'EL-STR-SB', 'Stratocaster Sunburst', 'Fender', 'elektrik', 18_900_000, 14_600_000, { photo: 'strat-sunburst', specs: ['Bodi alder', '3 single coil', 'Tremolo'], ...serial(['CTH-24-0117', 'CTH-24-0121', 'CTH-24-0158']) }),
  item('p02', 'EL-TEL-BB', 'Telecaster Butterscotch', 'Fender', 'elektrik', 17_500_000, 13_400_000, { photo: 'tele-butterscotch', specs: ['Bodi ash', '2 single coil', 'Leher maple'], ...serial(['CTH-25-0204', 'CTH-25-0209']) }),
  item('p03', 'EL-LPC-CH', 'Les Paul Classic Cherry', 'Gibson', 'elektrik', 36_500_000, 29_800_000, { photo: 'lp-classic', specs: ['Bodi mahoni', '2 humbucker'], ...serial(['CTH-23-0880']) }),
  item('p04', 'EL-SGS-HC', 'SG Standard Heritage Cherry', 'Gibson', 'elektrik', 29_900_000, 24_100_000, { photo: 'sg-standard', specs: ['Bodi mahoni', '2 humbucker'], ...serial(['CTH-24-0402', 'CTH-24-0417']) }),
  item('p05', 'EL-JMZ-TL', 'Jazzmaster Teal', 'Fender', 'elektrik', 21_400_000, 16_900_000, { photo: 'jazzmaster-teal', specs: ['Bodi offset', '2 single coil lebar', 'Tremolo mengambang'], ...serial(['CTH-24-0633', 'CTH-24-0640']) }),
  item('p06', 'EL-PRS-MC', 'McCarty Sunburst', 'PRS', 'elektrik', 52_000_000, 43_500_000, { photo: 'prs-mccarty', specs: ['Top maple motif api', '2 humbucker'], ...serial(['CTH-22-0071']) }),
  item('p07', 'EL-335-SB', 'ES-335 Sunburst', 'Gibson', 'elektrik', 48_700_000, 40_200_000, { photo: 'es-335', specs: ['Semi hollow', '2 humbucker'], ...serial(['CTH-23-0335', 'CTH-23-0351']) }),
  item('p08', 'EL-TEL-BG', 'Telecaster Bigsby Merah', 'Fender', 'elektrik', 24_800_000, 19_700_000, { photo: 'tele-bigsby', specs: ['Tremolo Bigsby', '2 single coil'], ...serial(['CTH-24-0777', 'CTH-24-0781']) }),
  item('p09', 'EL-SSK-MW', 'SE Silver Sky Moon White', 'PRS', 'elektrik', 14_200_000, 11_100_000, { photo: 'silver-sky', specs: ['Bodi poplar', '3 single coil'], ...serial(['CTH-25-1101', 'CTH-25-1102', 'CTH-25-1107']) }),
  item('p10', 'EL-STR-DR', 'Stratocaster Dakota Red Relic', 'Fender', 'elektrik', 31_000_000, 25_400_000, { photo: 'strat-dakota', specs: ['Finish relic', '3 single coil'], ...serial(['CTH-24-0909']) }),
  item('p11', 'EL-LPB-CB', 'Les Paul Standard Bigsby', 'Gibson', 'elektrik', 44_500_000, 36_900_000, { photo: 'lp-bigsby', specs: ['Cherry burst', 'Tremolo Bigsby'], ...serial(['CTH-23-0512', 'CTH-23-0519']) }),
  item('p12', 'EL-JMZ-RD', 'Jazzmaster Candy Red', 'Fender', 'elektrik', 22_300_000, 17_600_000, { photo: 'jazzmaster-red', specs: ['Bodi offset', '2 single coil lebar'], ...serial([]) }),
  item('p13', 'EL-TEL-52', 'Telecaster American Vintage 52', 'Fender', 'elektrik', 38_200_000, 31_500_000, { photo: 'tele-52', specs: ['Reissue 1952', '2 single coil'], ...serial(['CTH-20-1952', 'CTH-20-1958']) }),

  item('p20', 'AK-FTH-ST', 'Saturn Elektro Akustik', 'Faith', 'akustik', 11_800_000, 8_900_000, { photo: 'faith-saturn', specs: ['Top spruce solid', 'Preamp'], ...serial(['CTH-24-2001', 'CTH-24-2006']) }),
  item('p21', 'AK-KLS-01', 'Gitar Klasik Concert', 'Luthier lokal', 'akustik', 6_750_000, 4_600_000, { photo: 'classical', specs: ['Senar nilon', 'Top cedar'], ...serial(['CTH-25-2101', 'CTH-25-2102']) }),
  item('p22', 'AK-TLM-VS', 'Talman TCY20 Violin Sunburst', 'Ibanez', 'akustik', 3_950_000, 2_850_000, { photo: 'talman', specs: ['Bodi tipis', 'Preamp dan tuner'], ...serial(['CTH-25-2204', 'CTH-25-2205', 'CTH-25-2211']) }),
  item('p23', 'AK-UKE-SP', 'Ukulele Sopran Mahoni', 'Tanpa merek', 'akustik', 685_000, 390_000, { photo: 'ukulele', specs: ['Laminasi mahoni', 'Senar nilon'], stock: 9, minStock: 3 }),
  item('p24', 'AK-12S-NT', 'Akustik Dreadnought Natural', 'Tanpa merek', 'akustik', 4_400_000, 3_050_000, { photo: 'twelve-string', specs: ['Top spruce'], ...serial(['CTH-25-2401', 'CTH-25-2402']) }),

  item('p30', 'BS-JZB-SB', 'Jazz Bass Sunburst', 'Fender', 'bass', 23_600_000, 18_800_000, { photo: 'jazz-bass', specs: ['4 senar', '2 single coil'], ...serial(['CTH-24-3003', 'CTH-24-3010']) }),
  item('p31', 'BS-PRB-OW', 'Precision Bass Olympic White', 'Fender', 'bass', 21_900_000, 17_300_000, { photo: 'pbass-white', specs: ['4 senar', 'Split coil'], ...serial(['CTH-24-3104', 'CTH-24-3111']) }),
  item('p32', 'BS-RIC-FG', '4001 Fireglo', 'Rickenbacker', 'bass', 58_000_000, 49_500_000, { photo: 'rick-4001', specs: ['Neck through', 'Stereo'], ...serial(['CTH-21-4001']) }),
  item('p33', 'BS-PRB-51', 'Precision Bass 51', 'Fender', 'bass', 27_400_000, 22_000_000, { photo: 'pbass-51', specs: ['4 senar', '1 single coil'], ...serial(['CTH-23-3301', 'CTH-23-3302']) }),

  item('p40', 'AM-AC30', 'AC30 Custom', 'Vox', 'ampli', 19_800_000, 15_700_000, { photo: 'vox-ac30-front', specs: ['Tabung 30 watt', '2x12 inci'], ...serial(['CTH-24-4004', 'CTH-24-4012']) }),
  item('p41', 'AM-SE50', 'SE50 Head', 'PRS', 'ampli', 15_600_000, 12_200_000, { photo: 'prs-head', specs: ['Tabung 50 watt', '2 kanal'], ...serial(['CTH-22-4101']) }),

  item('p50', 'FX-TS9', 'TS9 Tube Screamer', 'Ibanez', 'efek', 1_850_000, 1_320_000, { photo: 'ts9', specs: ['Overdrive'], stock: 7, minStock: 2 }),
  item('p51', 'FX-BD2', 'BD-2 Blues Driver', 'Boss', 'efek', 1_690_000, 1_210_000, { photo: 'bd2', specs: ['Overdrive'], stock: 5, minStock: 2 }),
  item('p52', 'FX-DS2', 'DS-2 Turbo Distortion', 'Boss', 'efek', 1_560_000, 1_090_000, { photo: 'ds2', specs: ['Distorsi 2 mode'], stock: 2, minStock: 2 }),
  item('p54', 'FX-LBM', 'Little Big Muff', 'Electro-Harmonix', 'efek', 1_480_000, 1_030_000, { photo: 'little-muff', specs: ['Fuzz'], stock: 6, minStock: 2 }),

  item('p60', 'AC-SNR-10', 'Senar elektrik .010 satu set', 'Contoh', 'aksesori', 115_000, 72_000, { stock: 42, minStock: 12 }),
  item('p61', 'AC-SNR-12', 'Senar akustik .012 satu set', 'Contoh', 'aksesori', 145_000, 91_000, { stock: 31, minStock: 12 }),
  item('p62', 'AC-SNR-B4', 'Senar bass 4 senar .045', 'Contoh', 'aksesori', 385_000, 262_000, { stock: 6, minStock: 6 }),
  item('p63', 'AC-PCK-73', 'Pick nilon .73, isi 6', 'Contoh', 'aksesori', 45_000, 22_000, { stock: 88, minStock: 20 }),
  item('p64', 'AC-CPO-01', 'Capo per gitar akustik', 'Contoh', 'aksesori', 165_000, 94_000, { stock: 14, minStock: 5 }),
  item('p65', 'AC-KBL-3M', 'Kabel jack 3 meter', 'Contoh', 'aksesori', 225_000, 128_000, { stock: 19, minStock: 6 }),
  item('p66', 'AC-STR-KL', 'Strap kulit 6 cm', 'Contoh', 'aksesori', 340_000, 205_000, { stock: 11, minStock: 4 }),
  item('p67', 'AC-TNR-CL', 'Tuner jepit', 'Contoh', 'aksesori', 130_000, 74_000, { stock: 3, minStock: 5 }),
]

const SAMPLE_CUSTOMERS = [
  ['c1', 'Contoh Ayu', '0800-0000-0001', 'Senar elektrik .010, action rendah'],
  ['c2', 'Contoh Bagas', '0800-0000-0002', 'Main bass, setelan drop D'],
  ['c3', 'Contoh Citra', '0800-0000-0003', ''],
  ['c4', 'Contoh Dimas', '0800-0000-0004', 'Kirim kabar servis lewat telepon'],
  ['c5', 'Studio Contoh', '0800-0000-0005', 'Beli senar per 10 set'],
  ['c6', 'Contoh Eka', '0800-0000-0006', ''],
]

function random(seed) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const HOUR_WEIGHT = [2, 3, 5, 5, 4, 5, 8, 10, 11, 9, 6, 3]
const CATEGORY_WEIGHT = { elektrik: 7, akustik: 9, bass: 3, ampli: 3, efek: 15, aksesori: 63 }

function weighted(rnd, entries) {
  let r = rnd() * entries.reduce((s, [, w]) => s + w, 0)
  for (const [value, w] of entries) if ((r -= w) < 0) return value
  return entries[0][0]
}

/* p12 only hangs on the landing page. In the shop that colour is a variant of p05, also in past sales. */
const SHOP_PRODUCTS = SAMPLE_PRODUCTS.filter((p) => p.id !== 'p12').map(withShopInfo)
function named(sample) {
  const p = SHOP_PRODUCTS.find((x) => x.id === (sample.id === 'p12' ? 'p05' : sample.id))
  const variant = p.variants?.find((v) => v.photo === sample.photo) ?? p.variants?.[0] ?? null
  return { productId: p.id, name: p.name, sku: p.sku, photo: sample.photo, variantId: variant?.id ?? null, variantLabel: variantLabel(variant) }
}

function buildSales(customers) {
  const rnd = random(1954)
  const now = new Date()
  const sales = []
  for (let back = 30; back >= 0; back--) {
    const day = startOfDay(subDays(now, back))
    const weekend = [0, 6].includes(day.getDay())
    const count = Math.round((weekend ? 11 : 6) + rnd() * 4)
    const times = Array.from({ length: count }, () =>
      setMinutes(setHours(day, 10 + weighted(rnd, HOUR_WEIGHT.map((w, i) => [i, w]))), Math.floor(rnd() * 60)),
    ).sort((a, b) => a - b)
    times.forEach((at, n) => {
      const lines = []
      const size = rnd() < 0.55 ? 1 : rnd() < 0.7 ? 2 : 3
      while (lines.length < size) {
        const category = weighted(rnd, Object.entries(CATEGORY_WEIGHT))
        const pool = SAMPLE_PRODUCTS.filter((p) => p.category === category)
        const p = pool[Math.floor(rnd() ** 1.4 * pool.length)]
        if (lines.some((l) => l.productId === named(p).productId)) continue
        lines.push({
          key: `${back}-${n}-${lines.length}`,
          ...named(p),
          category,
          price: p.price,
          cost: p.cost,
          serial: p.serials ? `CTH-JUAL-${String(back).padStart(2, '0')}${n}${lines.length}` : null,
          qty: category === 'aksesori' && rnd() < 0.35 ? 2 : 1,
          disc: { type: 'rp', value: 0 },
        })
      }
      const roll = [rnd(), rnd(), rnd()]
      if (at > now) return
      const total = lines.reduce((s, l) => s + l.price * l.qty, 0)
      const method = total > 10_000_000 ? (roll[0] < 0.6 ? 'kartu' : 'transfer') : roll[0] < 0.5 ? 'qris' : roll[0] < 0.8 ? 'tunai' : 'kartu'
      const isDeposit = back === 4 && total > 10_000_000
      const customer = isDeposit || roll[1] < 0.3 || total > 10_000_000 ? customers[Math.floor(roll[2] * customers.length)] : null
      const amount = isDeposit ? Math.round((total * 0.3) / 100_000) * 100_000 : total
      const d = `${String(at.getFullYear()).slice(2)}${String(at.getMonth() + 1).padStart(2, '0')}${String(at.getDate()).padStart(2, '0')}`
      sales.push({
        id: `s${back}-${n}`,
        no: `SN-${d}-${String(n + 1).padStart(3, '0')}`,
        at: at.toISOString(),
        cashier: 'Kasir contoh',
        shiftId: null,
        customerId: customer?.id ?? null,
        customerName: customer?.name ?? null,
        lines,
        note: '',
        gross: total,
        subtotal: total,
        discount: 0,
        tax: Math.round((total * 11) / 111),
        ppn: 11,
        taxIncluded: true,
        total,
        tradeIn: null,
        due: total,
        payments: [{ method, amount, tendered: amount, at: at.toISOString(), shiftId: null }],
        change: 0,
        status: isDeposit ? 'dp' : 'lunas',
        returns: [],
      })
    })
  }
  return sales.reverse()
}

function buildJobs() {
  const today = startOfDay(new Date())
  const job = (id, n, stage, received, due, customerId, instrument, serialNo, issue, cost, tech = '') => ({
    id, no: `SV-CONTOH-${n}`, stage, customerId, instrument, serial: serialNo, issue, cost, tech,
    receivedAt: addDays(today, -received).toISOString(), due: addDays(today, due).toISOString(),
  })
  return [
    job('j1', '01', 'diterima', 1, 4, 'c1', 'Stratocaster', 'CTH-24-0088', 'Fret 7 sampai 12 berdengung, minta setup senar .010', 350_000),
    job('j2', '02', 'diterima', 0, 6, 'c3', 'Gitar klasik', '', 'Bridge mulai terangkat', 600_000),
    job('j3', '03', 'dikerjakan', 5, -1, 'c2', 'Jazz Bass', 'CTH-22-0310', 'Potensio volume kresek, solder ulang jack', 275_000),
    job('j4', '04', 'dikerjakan', 3, 2, 'c5', 'Vox AC30', 'CTH-19-0030', 'Ganti tabung EL84 dan bias', 1_450_000),
    job('j5', '05', 'menunggu', 9, 5, 'c4', 'Les Paul', 'CTH-20-0591', 'Tuner patah, menunggu kiriman satu set', 900_000),
    job('j6', '06', 'siap', 6, 0, 'c6', 'Telecaster', 'CTH-21-0112', 'Refret penuh dan ganti nut', 2_100_000),
  ]
}

/* Online orders at every stage, so the queue, the tracking page, and the dashboard have something to show. */
export function buildOnline() {
  const now = new Date()
  const ago = (hours) => subMinutes(now, hours * 60)
  const fees = { reguler: ['Reguler', '2 sampai 4 hari', 45_000], kilat: ['Kilat', '1 hari', 95_000] }
  const buyers = {
    me: ['u-pengguna', null, 'Pembeli Contoh', '0800-0000-0007'],
    ayu: [null, 'c1', 'Contoh Ayu', '0800-0000-0001'],
    bagas: [null, 'c2', 'Contoh Bagas', '0800-0000-0002'],
    citra: [null, 'c3', 'Contoh Citra', '0800-0000-0003'],
    eka: [null, 'c6', 'Contoh Eka', '0800-0000-0006'],
  }
  // Hours since each stage, in stage order. The last number belongs to the current status.
  const rows = [
    ['ayu', 'baru', [0.4], 'transfer', 'reguler', [['p50', 1], ['p65', 1]], { claimed: true }],
    ['bagas', 'baru', [1.6], 'cod', 'kilat', [['p62', 1]]],
    ['eka', 'dikemas', [7, 3], 'transfer', 'reguler', [['p24', 1], ['p64', 1]]],
    ['me', 'dikirim', [52, 49, 27], 'qris', 'reguler', [['p23', 1], ['p61', 2]], { resi: 'CONTOH-0021' }],
    ['citra', 'dikirim', [30, 28, 5], 'cod', 'kilat', [['p51', 1]], { resi: 'CONTOH-0024' }],
    ['me', 'diterima', [190, 188, 165, 100], 'transfer', 'reguler', [['p22', 1]], { resi: 'CONTOH-0009' }],
    ['ayu', 'dibatalkan', [75, 71], 'transfer', 'reguler', [['p54', 1]], { cancel: { by: 'pembeli', reason: 'Salah pilih barang' } }],
  ]
  const order = ['baru', 'dikemas', 'dikirim', 'diterima']
  const sales = []
  const orders = rows.map(([who, status, hours, payment, ship, items, extra = {}], i) => {
    const [accountId, customerId, name, phone] = buyers[who]
    const at = ago(hours[0])
    const lines = items.map(([id, qty], n) => {
      const p = SAMPLE_PRODUCTS.find((x) => x.id === id)
      return { key: `o${i}-${n}`, ...named(p), category: p.category, price: p.price, cost: p.cost, serial: p.serials ? `CTH-ON-${i}${n}` : null, qty, disc: { type: 'rp', value: 0 } }
    })
    const goods = lines.reduce((t, l) => t + l.price * l.qty, 0)
    const [label, eta, fee] = fees[ship]
    const steps = status === 'dibatalkan' ? ['baru', 'dibatalkan'] : order.slice(0, hours.length)
    const history = steps.map((s, n) => ({ status: s, at: ago(hours[n]).toISOString(), by: s === 'baru' || s === 'dibatalkan' || s === 'diterima' ? name : 'Kasir contoh' }))
    const o = {
      id: `o${i}`,
      no: `ON-${format(at, 'yyMMdd')}-04${i + 1}`,
      at: at.toISOString(),
      accountId, customerId,
      address: { name, phone, street: 'Jalan Contoh No. 7', city: 'Kota Contoh' },
      note: '', lines, payment, claimed: false, status, history, resi: '', cancel: null, saleNo: null,
      shipping: { id: ship, label, eta, fee },
      subtotal: goods, goods, tax: Math.round((goods * 11) / 111), ppn: 11, taxIncluded: true, total: goods + fee,
      ...extra,
    }
    if (o.cancel) o.cancel.at = history[1].at
    const paid = history.find((h) => h.status === (payment === 'cod' ? 'diterima' : 'dikemas'))
    if (paid) {
      o.saleNo = `SN-${format(new Date(paid.at), 'yyMMdd')}-04${i + 1}`
      sales.push({
        id: `so${i}`, no: o.saleNo, at: paid.at, channel: 'online', orderNo: o.no, cashier: 'Kasir contoh', shiftId: null, customerId, customerName: name,
        lines, note: '', gross: goods, subtotal: goods, discount: 0, tax: o.tax, ppn: 11, taxIncluded: true, total: goods, shipping: fee, tradeIn: null, due: o.total,
        payments: [{ method: payment, amount: o.total, tendered: o.total, at: paid.at, shiftId: null }], change: 0, status: 'lunas', returns: [],
      })
    }
    return o
  })
  return { orders, sales }
}

export function buildSample() {
  const customers = SAMPLE_CUSTOMERS.map(([id, name, phone, note], i) => ({
    id, name, phone, note, since: subDays(new Date(), 40 + i * 12).toISOString(),
  }))
  const online = buildOnline()
  const sales = [...online.sales, ...buildSales(customers)].sort((a, b) => (a.at < b.at ? 1 : -1))
  const products = SHOP_PRODUCTS.map((p) => ({ ...p }))
  return { products, customers, sales, orders: online.orders, vouchers: buildVouchers(), reviews: buildReviews(products, sales), jobs: buildJobs(), isSample: true }
}
