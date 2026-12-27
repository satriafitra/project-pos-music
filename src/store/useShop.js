import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { format } from 'date-fns'
import { shopStorage } from '../lib/storage'
import { buildSample } from '../data/sample'
import { cartTotals, refundedOf, refundValue, shiftCash } from '../lib/pricing'

// getRandomValues also works on plain http over the shop network, where randomUUID does not exist.
const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => b.toString(16).padStart(2, '0')).join('')
const now = () => new Date().toISOString()

const emptyCart = () => ({ lines: [], customerId: null, discount: { type: 'rp', value: 0 }, note: '', tradeIn: null })

export const DEFAULT_SETTINGS = {
  storeName: 'Nama Toko Anda',
  address: 'Alamat toko, kota',
  phone: '',
  footer: 'Barang bernomor seri bisa ditukar dalam 7 hari dengan struk ini.',
  ppn: 11,
  priceIncludesTax: true,
  sound: true,
  theme: 'light',
}

export const JOB_STAGES = [
  { id: 'diterima', label: 'Diterima' },
  { id: 'dikerjakan', label: 'Dikerjakan' },
  { id: 'menunggu', label: 'Menunggu part' },
  { id: 'siap', label: 'Siap diambil' },
]

const nextNo = (list, prefix) => {
  const day = format(new Date(), 'yyMMdd')
  const head = `${prefix}-${day}-`
  const last = list.reduce((m, x) => (x.no.startsWith(head) ? Math.max(m, Number(x.no.slice(head.length))) : m), 0)
  return `${head}${String(last + 1).padStart(3, '0')}`
}

// Moves stock for sold or returned lines; sign is -1 for a sale and +1 for a return.
const moveStock = (products, lines, sign) =>
  products.map((p) => {
    const mine = lines.filter((l) => l.productId === p.id)
    if (!mine.length) return p
    if (p.serials) {
      const sns = mine.map((l) => l.serial)
      const serials = sign < 0 ? p.serials.filter((s) => !sns.includes(s)) : [...new Set([...p.serials, ...sns])]
      return { ...p, serials, stock: serials.length }
    }
    return { ...p, stock: p.stock + sign * mine.reduce((s, l) => s + l.qty, 0) }
  })

let markLoaded
/* Resolves once saved data has been read. Rendering earlier could save sample data over the real shop. */
export const shopLoaded = new Promise((resolve) => {
  markLoaded = resolve
})

export const useShop = create(
  persist(
    (set, get) => ({
      ...buildSample(),
      settings: DEFAULT_SETTINGS,
      shift: null,
      shifts: [],
      cart: emptyCart(),
      held: [],

      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),

      openShift: (cashier, openingCash) =>
        set({ shift: { id: uid(), cashier, openingCash, openedAt: now(), moves: [] } }),
      addCashMove: (type, amount, reason) =>
        set((s) => ({ shift: { ...s.shift, moves: [...s.shift.moves, { id: uid(), at: now(), type, amount, reason }] } })),
      closeShift: (counted, note) =>
        set((s) => {
          const cash = shiftCash(s.shift, s.sales)
          const mine = s.sales.filter((x) => x.shiftId === s.shift.id)
          const closed = {
            ...s.shift,
            closedAt: now(),
            counted,
            note,
            expected: cash.expected,
            salesCount: mine.length,
            salesTotal: mine.reduce((t, x) => t + x.total - refundedOf(x), 0),
          }
          return { shift: null, shifts: [closed, ...s.shifts] }
        }),

      addProductToCart: (product, serial) => {
        const { cart } = get()
        if (product.serials) {
          if (cart.lines.some((l) => l.productId === product.id && l.serial === serial)) return false
        } else {
          const line = cart.lines.find((l) => l.productId === product.id)
          if (line) {
            if (line.qty >= product.stock) return false
            get().updateLine(line.key, { qty: line.qty + 1 })
            return true
          }
          if (product.stock < 1) return false
        }
        const line = {
          key: uid(),
          productId: product.id,
          category: product.category,
          name: product.name,
          sku: product.sku,
          photo: product.photo,
          price: product.price,
          cost: product.cost,
          serial: serial ?? null,
          qty: 1,
          disc: { type: 'rp', value: 0 },
        }
        set({ cart: { ...cart, lines: [...cart.lines, line] } })
        return true
      },
      addJobToCart: (job) => {
        const { cart } = get()
        if (cart.lines.some((l) => l.jobId === job.id)) return
        const line = {
          key: uid(),
          jobId: job.id,
          category: 'servis',
          name: `Servis ${job.instrument}`,
          sku: job.no,
          price: job.cost,
          cost: 0,
          serial: null,
          qty: 1,
          disc: { type: 'rp', value: 0 },
        }
        set({ cart: { ...cart, lines: [...cart.lines, line], customerId: cart.customerId ?? job.customerId } })
      },
      updateLine: (key, patch) =>
        set((s) => ({ cart: { ...s.cart, lines: s.cart.lines.map((l) => (l.key === key ? { ...l, ...patch } : l)) } })),
      removeLine: (key) => set((s) => ({ cart: { ...s.cart, lines: s.cart.lines.filter((l) => l.key !== key) } })),
      patchCart: (patch) => set((s) => ({ cart: { ...s.cart, ...patch } })),
      clearCart: () => set({ cart: emptyCart() }),
      holdCart: (label) =>
        set((s) => ({ held: [{ id: uid(), at: now(), label, cart: s.cart }, ...s.held], cart: emptyCart() })),
      resumeHeld: (id) =>
        set((s) => {
          const target = s.held.find((h) => h.id === id)
          const rest = s.held.filter((h) => h.id !== id)
          const parked = s.cart.lines.length ? [{ id: uid(), at: now(), label: 'Nota sebelumnya', cart: s.cart }] : []
          return { cart: target.cart, held: [...parked, ...rest] }
        }),
      dropHeld: (id) => set((s) => ({ held: s.held.filter((h) => h.id !== id) })),

      checkout: (payments, change) => {
        const s = get()
        const t = cartTotals(s.cart, s.settings)
        const customer = s.customers.find((c) => c.id === s.cart.customerId)
        const paid = payments.reduce((x, p) => x + p.amount, 0)
        const at = now()
        const sale = {
          id: uid(),
          no: nextNo(s.sales, 'SN'),
          at,
          cashier: s.shift.cashier,
          shiftId: s.shift.id,
          customerId: customer?.id ?? null,
          customerName: customer?.name ?? null,
          lines: s.cart.lines,
          note: s.cart.note,
          subtotal: t.subtotal,
          gross: t.gross,
          discount: t.discount,
          tax: t.tax,
          ppn: s.settings.ppn,
          taxIncluded: s.settings.priceIncludesTax,
          total: t.total,
          tradeIn: t.tradeIn ? { ...s.cart.tradeIn, value: t.tradeIn } : null,
          due: t.due,
          payments: payments.map((p) => ({ ...p, at, shiftId: s.shift.id })),
          change,
          status: paid >= t.due ? 'lunas' : 'dp',
          returns: [],
        }
        let products = moveStock(s.products, s.cart.lines, -1)
        if (sale.tradeIn) {
          const used = {
            id: uid(),
            sku: `BKS-${sale.no.slice(3)}`,
            name: `${sale.tradeIn.name} (bekas)`,
            brand: 'Bekas',
            category: sale.tradeIn.category,
            condition: sale.tradeIn.condition,
            price: 0,
            cost: sale.tradeIn.value,
            minStock: 0,
            serials: [sale.tradeIn.serial || `TT-${uid()}`],
            stock: 1,
            photo: null,
            specs: [],
          }
          products = [used, ...products]
        }
        const jobIds = s.cart.lines.map((l) => l.jobId).filter(Boolean)
        const jobs = s.jobs.map((j) => (jobIds.includes(j.id) ? { ...j, stage: 'selesai', saleId: sale.id } : j))
        set({ sales: [sale, ...s.sales], products, jobs, cart: emptyCart() })
        return sale
      },
      settleSale: (id, payments) =>
        set((s) => ({
          sales: s.sales.map((x) => {
            if (x.id !== id) return x
            const all = [...x.payments, ...payments.map((p) => ({ ...p, at: now(), shiftId: s.shift.id }))]
            const paid = all.reduce((t, p) => t + p.amount, 0)
            return { ...x, payments: all, status: paid >= x.due ? 'lunas' : 'dp' }
          }),
        })),
      returnLines: (id, keys, method, restock) =>
        set((s) => {
          const sale = s.sales.find((x) => x.id === id)
          const amount = refundValue(sale, keys)
          const entry = { at: now(), shiftId: s.shift.id, keys, method, amount, restock }
          const returns = [...(sale.returns ?? []), entry]
          const gone = new Set(returns.flatMap((r) => r.keys))
          const full = sale.lines.every((l) => gone.has(l.key))
          const lines = sale.lines.filter((l) => keys.includes(l.key))
          return {
            sales: s.sales.map((x) => (x.id === id ? { ...x, returns, status: full ? 'retur' : x.status } : x)),
            products: restock ? moveStock(s.products, lines, 1) : s.products,
          }
        }),

      saveProduct: (product) =>
        set((s) => {
          const clean = { ...product, stock: product.serials ? product.serials.length : product.stock }
          return s.products.some((p) => p.id === clean.id)
            ? { products: s.products.map((p) => (p.id === clean.id ? { ...p, ...clean } : p)) }
            : { products: [{ specs: [], photo: null, ...clean, id: uid() }, ...s.products] }
        }),
      removeProduct: (id) => set((s) => ({ products: s.products.filter((p) => p.id !== id) })),

      saveCustomer: (customer) => {
        if (customer.id) {
          set((s) => ({ customers: s.customers.map((c) => (c.id === customer.id ? { ...c, ...customer } : c)) }))
          return customer.id
        }
        const id = uid()
        set((s) => ({ customers: [{ ...customer, id, since: now() }, ...s.customers] }))
        return id
      },

      saveJob: (job) =>
        set((s) =>
          job.id
            ? { jobs: s.jobs.map((j) => (j.id === job.id ? { ...j, ...job } : j)) }
            : { jobs: [{ ...job, id: uid(), no: nextNo(s.jobs, 'SV'), stage: 'diterima', receivedAt: now() }, ...s.jobs] },
        ),
      moveJob: (id, stage) => set((s) => ({ jobs: s.jobs.map((j) => (j.id === id ? { ...j, stage } : j)) })),

      loadSample: () => set({ ...buildSample(), cart: emptyCart(), held: [], shift: null, shifts: [] }),
      clearData: () =>
        set({
          products: [],
          customers: [],
          sales: [],
          jobs: [],
          shifts: [],
          held: [],
          shift: null,
          cart: emptyCart(),
          isSample: false,
        }),
      importData: (data) => set({ ...data, cart: emptyCart() }),
    }),
    {
      name: 'senar-pos',
      version: 1,
      storage: createJSONStorage(() => shopStorage),
      onRehydrateStorage: () => () => markLoaded(),
    },
  ),
)

const DATA_KEYS = ['products', 'customers', 'sales', 'jobs', 'shifts', 'shift', 'held', 'settings', 'isSample']
export const exportData = () => Object.fromEntries(DATA_KEYS.map((k) => [k, useShop.getState()[k]]))
export function readBackup(text) {
  const data = JSON.parse(text)
  const lists = ['products', 'customers', 'sales', 'jobs', 'shifts', 'held']
  if (!data || !lists.every((k) => Array.isArray(data[k])) || typeof data.settings !== 'object') {
    throw new Error('Berkas ini bukan cadangan Senar.')
  }
  return Object.fromEntries(DATA_KEYS.filter((k) => k in data).map((k) => [k, data[k]]))
}

