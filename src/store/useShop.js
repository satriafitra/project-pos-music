import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { format } from 'date-fns'
import { onOtherTab, shopStorage } from '../lib/storage'
import { buildOnline, buildSample } from '../data/sample'
import { buildReviews, buildVouchers, withShopInfo } from '../data/catalog'
import { buildAccounts } from '../data/accounts'
import { can } from '../lib/access'
import { rupiah } from '../lib/format'
import { hashPassword, passwordFits } from '../lib/hash'
import { buyerCanCancel, codAllowed, freeUnits, isDeferredPay, PICKUP_SHIPPING, qrisAllowed, quoteOrder, staffCanCancel, statusLabel } from '../lib/orders'
import { cartTotals, COD_LIMIT, refundedOf, refundValue, shiftCash } from '../lib/pricing'
import { usesOf } from '../lib/vouchers'
import { makeLine, stockOf, variantOf, variantOfUnit } from '../lib/variants'
import { useSession } from './session'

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
  bank: { name: '', number: '', holder: '' },
  bankInfo: '',
  codLimit: COD_LIMIT,
  payHours: 24,
  shipping: [
    { id: 'reguler', label: 'Reguler', eta: '2 sampai 4 hari', fee: 45_000 },
    { id: 'kilat', label: 'Kilat', eta: '1 hari', fee: 95_000 },
  ],
}
// Anyone signed in may change these; everything else in settings belongs to the shop.
const PERSONAL = ['sound', 'theme', 'sidebar']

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
    if (p.variants) {
      const variants = p.variants.map((v) => ({ ...v, stock: v.stock + sign * mine.filter((l) => variantOf(p, l.variantId).id === v.id).reduce((s, l) => s + l.qty, 0) }))
      return { ...p, variants, stock: variants.reduce((s, v) => s + v.stock, 0) }
    }
    return { ...p, stock: p.stock + sign * mine.reduce((s, l) => s + l.qty, 0) }
  })

const LOG_LIMIT = 300
const me = (s) => s.accounts.find((a) => a.id === useSession.getState().accountId && a.active)
const isStaff = (account) => can(account, 'pesanan')

// Pages already hide what a role cannot use. This stops a call that gets past them.
function need(s, permission) {
  const account = me(s)
  if (!can(account, permission)) throw new Error('Akun ini tidak punya hak untuk tindakan tersebut.')
  return account
}

/* One line for the activity feed. `to` is the page that shows the subject. */
const logged = (s, kind, text, to, actor = me(s)) =>
  [{ id: uid(), at: now(), kind, text, to, who: actor?.name ?? 'Tamu', role: actor?.role ?? null }, ...s.log].slice(0, LOG_LIMIT)

const stepTo = (order, status, by, extra) => ({ ...order, ...extra, status, history: [...order.history, { status, at: now(), by }] })
const swap = (list, next) => list.map((x) => (x.id === next.id ? next : x))

/* An online order enters the books as an ordinary sale. Its delivery fee stays apart from what the goods earned. */
function saleFromOrder(s, order, actor) {
  const at = now()
  const shiftId = isStaff(actor) ? (s.shift?.id ?? null) : null
  const gross = order.gross ?? order.subtotal
  const shipping = order.shipping.fee - (order.voucher?.shipCut ?? 0)
  return {
    id: uid(),
    no: nextNo(s.sales, 'SN'),
    at,
    channel: 'online',
    orderNo: order.no,
    cashier: isStaff(actor) ? actor.name : 'Toko online',
    shiftId,
    customerId: order.customerId,
    customerName: order.address.name,
    lines: order.lines,
    note: order.note,
    subtotal: order.subtotal,
    gross,
    discount: gross - order.subtotal + (order.voucher?.cut ?? 0),
    voucher: order.voucher?.code ?? null,
    tax: order.tax,
    ppn: order.ppn,
    taxIncluded: order.taxIncluded,
    total: order.goods,
    shipping,
    tradeIn: null,
    due: order.total,
    payments: [{ method: order.payment, amount: order.total, tendered: order.total, at, shiftId }],
    change: 0,
    status: 'lunas',
    returns: [],
  }
}

/* Data saved by an earlier version: before accounts and orders, or before variants, vouchers, and reviews. */
function upgrade(data) {
  const online = data.orders ? {} : data.isSample ? buildOnline() : { orders: [], sales: [] }
  // The sold-out red Jazzmaster is now a colour of p05, so an untouched copy would show twice.
  const products = data.vouchers || !data.isSample ? data.products : data.products.filter((p) => !(p.id === 'p12' && p.sku === 'EL-JMZ-RD' && p.stock === 0)).map(withShopInfo)
  return {
    ...data,
    products,
    vouchers: data.vouchers ?? (data.isSample ? buildVouchers() : []),
    reviews: data.reviews ?? (data.isSample ? buildReviews(products, data.sales ?? []) : []),
    ...(data.orders ? {} : { orders: online.orders, sales: [...online.sales, ...data.sales].sort((a, b) => (a.at < b.at ? 1 : -1)) }),
    log: data.log ?? [],
    settings: { ...DEFAULT_SETTINGS, ...data.settings, bank: { ...DEFAULT_SETTINGS.bank, ...data.settings?.bank } },
  }
}

let markLoaded
/* Resolves once saved data has been read. Rendering earlier could save sample data over the real shop. */
export const shopLoaded = new Promise((resolve) => {
  markLoaded = resolve
})

export const useShop = create(
  persist(
    (set, get) => ({
      ...buildSample(),
      accounts: buildAccounts(),
      baskets: {},
      log: [],
      settings: DEFAULT_SETTINGS,
      shift: null,
      shifts: [],
      cart: emptyCart(),
      held: [],

      updateSettings: (patch) => {
        if (!Object.keys(patch).every((k) => PERSONAL.includes(k))) need(get(), 'atur')
        set((s) => ({ settings: { ...s.settings, ...patch } }))
      },

      signIn: (username, password) => {
        const s = get()
        const name = username.trim().toLowerCase()
        const account = s.accounts.find((a) => a.username === name)
        if (!account || !passwordFits(account, password)) return { error: 'Username atau password tidak cocok.' }
        if (!account.active) return { error: 'Akun ini dinonaktifkan. Hubungi penjual.' }
        useSession.getState().setAccount(account.id)
        set({ log: logged(s, 'akun', 'masuk', '/akun', account) })
        return { account }
      },
      signOut: () => {
        const s = get()
        if (me(s)) set({ log: logged(s, 'akun', 'keluar', '/akun') })
        useSession.getState().setAccount(null)
      },
      signUp: ({ name, username, password, phone }) => {
        const s = get()
        const login = username.trim().toLowerCase()
        if (s.accounts.some((a) => a.username === login)) return { error: 'Username ini sudah dipakai.' }
        const salt = uid()
        // A visitor can only ever create a buyer. Other roles come from the Akun page.
        const account = { id: uid(), username: login, name: name.trim(), role: 'pengguna', phone, address: null, active: true, salt, hash: hashPassword(password, salt), createdAt: now() }
        set({ accounts: [...s.accounts, account], log: logged(s, 'akun', 'mendaftar sebagai pembeli', '/akun', account) })
        useSession.getState().setAccount(account.id)
        return { account }
      },
      saveAccount: ({ password, ...input }) => {
        const s = get()
        const actor = need(s, 'akun')
        const login = input.username.trim().toLowerCase()
        if (s.accounts.some((a) => a.username === login && a.id !== input.id)) return { error: 'Username ini sudah dipakai.' }
        const old = s.accounts.find((a) => a.id === input.id)
        if (old?.id === actor.id && (input.role !== 'admin' || !input.active)) return { error: 'Akun yang sedang dipakai harus tetap penjual dan aktif.' }
        const next = { phone: '', address: null, createdAt: now(), ...old, ...input, username: login, id: old?.id ?? uid() }
        if (password) {
          next.salt = uid()
          next.hash = hashPassword(password, next.salt)
        }
        set({
          accounts: old ? swap(s.accounts, next) : [...s.accounts, next],
          log: logged(s, 'akun', `${old ? 'mengubah' : 'membuat'} akun ${next.username}`, '/akun'),
        })
        return { account: next }
      },
      saveProfile: ({ oldPassword, password, name, phone, address }) => {
        const s = get()
        const mine = me(s)
        if (!mine) return { error: 'Sesi sudah berakhir.' }
        const next = { ...mine, name: name ?? mine.name, phone: phone ?? mine.phone, address: address ?? mine.address }
        if (password) {
          if (!passwordFits(mine, oldPassword)) return { error: 'Password lama tidak cocok.' }
          next.salt = uid()
          next.hash = hashPassword(password, next.salt)
        }
        set({ accounts: swap(s.accounts, next) })
        return { account: next }
      },

      setBasket: (productId, variantId, qty) =>
        set((s) => {
          const { id } = need(s, 'belanja')
          const product = s.products.find((p) => p.id === productId)
          const same = (i) => i.productId === productId && (variantOf(product, i.variantId)?.id ?? null) === (variantId ?? null)
          const mine = s.baskets[id] ?? []
          const next = qty < 1 ? mine.filter((i) => !same(i)) : mine.some(same) ? mine.map((i) => (same(i) ? { ...i, qty } : i)) : [...mine, { productId, variantId: variantId ?? null, qty }]
          return { baskets: { ...s.baskets, [id]: next } }
        }),
      /* Checkout opens a draft in "Pesanan saya". Checking out the same items twice returns to the same draft. */
      startOrder: (items) => {
        const s = get()
        const account = need(s, 'belanja')
        const sign = (list) => list.map((i) => `${i.productId}/${i.variantId ?? ''}/${i.qty}`).sort().join()
        const open = s.orders.find((o) => o.status === 'draf' && o.accountId === account.id && sign(o.items) === sign(items))
        if (open) return open
        const draft = {
          items: items.map(({ productId, variantId, qty }) => ({ productId, variantId: variantId ?? null, qty })),
          accountId: account.id,
          shippingId: s.settings.shipping[0].id,
          voucherId: null,
        }
        const { lines, totals, shipping } = quoteOrder(s, draft)
        const order = {
          ...draft,
          id: uid(),
          no: nextNo(s.orders, 'ON'),
          at: now(),
          customerId: null,
          address: {
            name: account.name,
            phone: account.phone ?? '',
            street: account.address?.street ?? '',
            city: account.address?.city ?? '',
            lat: account.address?.lat ?? null,
            lng: account.address?.lng ?? null,
          },
          note: '',
          lines,
          shipping,
          payment: 'transfer',
          claimed: false,
          ppn: s.settings.ppn,
          taxIncluded: s.settings.priceIncludesTax,
          ...totals,
          status: 'draf',
          history: [{ status: 'draf', at: now(), by: account.name }],
          resi: '',
          cancel: null,
          voucher: null,
          saleNo: null,
        }
        set({ orders: [order, ...s.orders] })
        return order
      },
      patchDraft: (id, patch) =>
        set((s) => {
          const order = s.orders.find((o) => o.id === id)
          if (order?.status !== 'draf' || order.accountId !== me(s)?.id) return s
          return { orders: swap(s.orders, { ...order, ...patch }) }
        }),
      /* "Pesan sekarang". `seen` is the total on the buyer's screen; a different one means a price or voucher changed meanwhile. */
      placeOrder: (id, seen) => {
        const s = get()
        const account = need(s, 'belanja')
        const draft = s.orders.find((o) => o.id === id)
        if (draft?.status !== 'draf' || draft.accountId !== account.id) return { error: 'Pesanan ini sudah diproses di tab lain.' }
        const { lines: quoted, problems, shipping, voucher, totals } = quoteOrder(s, draft)
        if (problems.length) return { error: problems.join(' ') }
        if (totals.total !== seen) return { error: 'Harga atau voucher baru saja berubah. Cek lagi totalnya, lalu pesan.' }
        const codLimit = s.settings.codLimit ?? COD_LIMIT
        if (draft.payment === 'qris' && !qrisAllowed(totals.total)) return { error: 'Total melewati batas QRIS. Pilih cara bayar lain.' }
        if (draft.payment === 'cod' && shipping.id === PICKUP_SHIPPING.id) return { error: 'COD hanya untuk pengiriman lewat kurir.' }
        if (draft.payment === 'cod' && !codAllowed(totals.total, codLimit)) {
          return { error: codLimit ? `Total melewati batas COD ${rupiah(codLimit)}. Pilih cara bayar lain.` : 'Pembayaran COD sedang dinonaktifkan toko.' }
        }
        if (draft.payment === 'toko' && shipping.id !== PICKUP_SHIPPING.id) return { error: 'Bayar di toko hanya tersedia untuk pengiriman Ambil di toko.' }
        const lines = quoted.flatMap((l) => {
          const p = s.products.find((x) => x.id === l.productId)
          if (!p?.serials) return [{ ...l, key: uid() }]
          return freeUnits(s, p, variantOf(p, l.variantId)).slice(0, l.qty).map((serial) => ({ ...l, key: uid(), serial, qty: 1 }))
        })
        const { address } = draft
        const known = s.customers.find((c) => c.accountId === account.id)
        const customer = known ?? { id: uid(), accountId: account.id, name: address.name, phone: address.phone, note: 'Pembeli online', since: now() }
        const order = {
          ...stepTo(draft, 'baru', account.name),
          at: now(),
          customerId: customer.id,
          lines,
          shipping,
          voucher,
          payHours: s.settings.payHours ?? 24,
          paymentProof: null,
          ppn: s.settings.ppn,
          taxIncluded: s.settings.priceIncludesTax,
          ...totals,
        }
        const bought = (i) => lines.some((l) => l.productId === i.productId && l.variantId === (variantOf(s.products.find((p) => p.id === i.productId), i.variantId)?.id ?? null))
        set({
          orders: [order, ...s.orders.filter((o) => o.id !== id)],
          products: moveStock(s.products, lines, -1),
          customers: known ? s.customers : [customer, ...s.customers],
          baskets: { ...s.baskets, [account.id]: (s.baskets[account.id] ?? []).filter((i) => !bought(i)) },
          accounts: swap(s.accounts, {
            ...account,
            phone: account.phone || address.phone,
            address:
              address.street || address.city
                ? { street: address.street, city: address.city, lat: address.lat ?? null, lng: address.lng ?? null }
                : account.address,
          }),
          log: logged(s, 'pesanan', `membuat pesanan ${order.no}${voucher ? ` dengan voucher ${voucher.code}` : ''}`, `/pesanan?no=${order.no}`),
        })
        return { order }
      },
      /* Only someone whose parcel arrived can rate what was in it, once per product and order. */
      rateProduct: (orderId, productId, stars, text) => {
        const s = get()
        const account = me(s)
        const order = s.orders.find((o) => o.id === orderId)
        const line = order?.lines.find((l) => l.productId === productId)
        if (!line || order.status !== 'diterima' || order.accountId !== account?.id) return false
        const old = s.reviews.find((r) => r.orderNo === order.no && r.productId === productId)
        const review = { id: old?.id ?? uid(), productId, variantLabel: line.variantLabel ?? '', orderNo: order.no, accountId: account.id, name: account.name, stars, text, at: now() }
        set({ reviews: [review, ...s.reviews.filter((r) => r.id !== old?.id)], log: logged(s, 'ulasan', `memberi ${stars} bintang untuk ${line.name}`, `/toko/barang/${productId}`) })
        return true
      },
      claimPaid: (id, proof) =>
        set((s) => {
          const order = s.orders.find((o) => o.id === id)
          if (!order || order.accountId !== me(s)?.id || order.status !== 'baru') return s
          const sender = proof?.sender?.trim() ?? ''
          const ref = proof?.ref?.trim() ?? ''
          const paymentProof = sender || ref ? { sender, ref, at: now() } : (order.paymentProof ?? null)
          return {
            orders: swap(s.orders, { ...order, claimed: true, paymentProof }),
            log: logged(s, 'pesanan', `mengabarkan sudah membayar ${order.no}`, `/pesanan?no=${order.no}`),
          }
        }),
      /* Moves an order one stage on. Paid orders reach the books when packing starts, COD when the buyer has paid the courier. */
      advanceOrder: (id, status, extra) => {
        const s = get()
        const actor = me(s)
        const order = s.orders.find((o) => o.id === id)
        const from = { dikemas: 'baru', dikirim: 'dikemas', diterima: 'dikirim' }[status]
        const allowed = isStaff(actor) || (status === 'diterima' && order?.accountId === actor?.id)
        if (!order || order.status !== from || !allowed) return false
        const next = stepTo(order, status, actor.name, extra)
        let sales = s.sales
        if (status === (isDeferredPay(order.payment) ? 'diterima' : 'dikemas')) {
          const sale = saleFromOrder(s, order, actor)
          next.saleNo = sale.no
          sales = [sale, ...sales]
        }
        set({ sales, orders: swap(s.orders, next), log: logged(s, 'pesanan', `mengubah ${order.no} jadi ${statusLabel(status).toLowerCase()}`, `/pesanan?no=${order.no}`) })
        return true
      },
      cancelOrder: (id, reason) => {
        const s = get()
        const actor = me(s)
        const order = s.orders.find((o) => o.id === id)
        const allowed = order && ((isStaff(actor) && staffCanCancel(order)) || (order.accountId === actor?.id && buyerCanCancel(order)))
        if (!allowed) return false
        const by = actor.id === order.accountId ? 'pembeli' : 'toko'
        const refund = (x) => ({
          ...x,
          status: 'retur',
          returns: [{ at: now(), shiftId: s.shift?.id ?? null, keys: x.lines.map((l) => l.key), method: order.payment, amount: x.total, shipping: x.shipping, restock: true }],
        })
        set({
          orders: swap(s.orders, stepTo(order, 'dibatalkan', actor.name, { cancel: { by, reason, at: now() } })),
          // A draft never took anything off the shelf.
          products: order.status === 'draf' ? s.products : moveStock(s.products, order.lines, 1),
          sales: order.saleNo ? s.sales.map((x) => (x.no === order.saleNo ? refund(x) : x)) : s.sales,
          log: logged(s, 'pesanan', order.status === 'draf' ? `tidak jadi memesan ${order.no}` : `membatalkan ${order.no}`, `/pesanan?no=${order.no}`),
        })
        return true
      },

      openShift: (cashier, openingCash) =>
        set((s) => {
          need(s, 'jual')
          return { shift: { id: uid(), cashier, openingCash, openedAt: now(), moves: [] }, log: logged(s, 'shift', `membuka shift atas nama ${cashier}`, '/shift') }
        }),
      addCashMove: (type, amount, reason) =>
        set((s) => {
          need(s, 'jual')
          return { shift: { ...s.shift, moves: [...s.shift.moves, { id: uid(), at: now(), type, amount, reason }] } }
        }),
      closeShift: (counted, note) =>
        set((s) => {
          need(s, 'jual')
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
          return { shift: null, shifts: [closed, ...s.shifts], log: logged(s, 'shift', `menutup shift ${s.shift.cashier}`, '/shift') }
        }),

      addProductToCart: (product, serial, variantId) => {
        need(get(), 'jual')
        const { cart } = get()
        const variant = product.serials ? variantOfUnit(product, serial) : variantOf(product, variantId)
        if (product.serials) {
          if (cart.lines.some((l) => l.productId === product.id && l.serial === serial)) return false
        } else {
          const line = cart.lines.find((l) => l.productId === product.id && (l.variantId ?? null) === (variant?.id ?? null))
          if (line) {
            if (line.qty >= stockOf(product, variant)) return false
            get().updateLine(line.key, { qty: line.qty + 1 })
            return true
          }
          if (stockOf(product, variant) < 1) return false
        }
        const line = { ...makeLine(product, variant), key: uid(), serial: serial ?? null, qty: 1 }
        set({ cart: { ...cart, lines: [...cart.lines, line] } })
        return true
      },
      addJobToCart: (job) => {
        need(get(), 'jual')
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
        const actor = need(s, 'jual')
        if (!s.shift) return { error: 'Buka shift kasir dulu sebelum menyelesaikan transaksi.' }
        // An online order in another tab may have taken the last unit while this ticket was open.
        const gone = s.cart.lines.find((l) => {
          const p = l.productId && s.products.find((x) => x.id === l.productId)
          return l.productId && (!p || (p.serials ? !p.serials.includes(l.serial) : stockOf(p, variantOf(p, l.variantId)) < l.qty))
        })
        if (gone) return { error: `${gone.name} sudah tidak tersedia. Keluarkan dari nota dulu.` }
        const t = cartTotals(s.cart, s.settings)
        const customer = s.customers.find((c) => c.id === s.cart.customerId)
        const paid = payments.reduce((x, p) => x + p.amount, 0)
        const at = now()
        const sale = {
          id: uid(),
          no: nextNo(s.sales, 'SN'),
          at,
          channel: 'toko',
          cashier: actor.role === 'admin' ? actor.name : s.shift.cashier,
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
        set({ sales: [sale, ...s.sales], products, jobs, cart: emptyCart(), log: logged(s, 'transaksi', `menjual lewat nota ${sale.no}`, `/transaksi?nota=${sale.no}`) })
        return { sale }
      },
      settleSale: (id, payments) =>
        set((s) => {
          need(s, 'transaksi')
          const sale = s.sales.find((x) => x.id === id)
          if (!sale) return s
          const shiftId = s.shift?.id ?? null
          const all = [...sale.payments, ...payments.map((p) => ({ ...p, at: now(), shiftId }))]
          const paid = all.reduce((t, p) => t + p.amount, 0)
          return {
            sales: swap(s.sales, { ...sale, payments: all, status: paid >= sale.due ? 'lunas' : 'dp' }),
            log: logged(s, 'transaksi', `mencatat pelunasan ${sale.no}`, `/transaksi?nota=${sale.no}`),
          }
        }),
      returnLines: (id, keys, method, restock) =>
        set((s) => {
          const sale = s.sales.find((x) => x.id === id)
          need(s, 'transaksi')
          if (!sale) return s
          const amount = refundValue(sale, keys)
          const entry = { at: now(), shiftId: s.shift?.id ?? null, keys, method, amount, restock }
          const returns = [...(sale.returns ?? []), entry]
          const gone = new Set(returns.flatMap((r) => r.keys))
          const full = sale.lines.every((l) => gone.has(l.key))
          const lines = sale.lines.filter((l) => keys.includes(l.key))
          return {
            sales: s.sales.map((x) => (x.id === id ? { ...x, returns, status: full ? 'retur' : x.status } : x)),
            products: restock ? moveStock(s.products, lines, 1) : s.products,
            log: logged(s, 'transaksi', `mencatat retur ${sale.no}`, `/transaksi?nota=${sale.no}`),
          }
        }),

      saveProduct: (product) =>
        set((s) => {
          need(s, 'produk.ubah')
          const log = logged(s, 'produk', `${product.id ? 'mengubah' : 'menambah'} ${product.name}`, `/produk?cari=${encodeURIComponent(product.sku)}`)
          const clean = { ...product, stock: product.serials ? product.serials.length : product.variants ? product.variants.reduce((t, v) => t + (v.stock || 0), 0) : product.stock }
          return s.products.some((p) => p.id === clean.id)
            ? { products: s.products.map((p) => (p.id === clean.id ? { ...p, ...clean } : p)), log }
            : { products: [{ specs: [], photo: null, ...clean, id: uid() }, ...s.products], log }
        }),
      setDiscount: (ids, discount) =>
        set((s) => {
          need(s, 'promo')
          const pick = new Set(ids)
          const one = ids.length === 1 && s.products.find((p) => p.id === ids[0])
          return {
            products: s.products.map((p) => (pick.has(p.id) ? { ...p, discount } : p)),
            log: logged(s, 'promo', `${discount ? `memasang diskon ${discount}%` : 'menghapus diskon'} ${one ? one.name : `${ids.length} barang`}`, '/promo?bagian=diskon'),
          }
        }),
      saveVoucher: (input) => {
        const s = get()
        need(s, 'promo')
        const code = input.code.trim().toUpperCase()
        if (s.vouchers.some((v) => v.code === code && v.id !== input.id)) return { error: 'Kode ini sudah dipakai voucher lain.' }
        const old = s.vouchers.find((v) => v.id === input.id)
        const voucher = { createdAt: now(), ...old, ...input, code, id: old?.id ?? uid() }
        set({ vouchers: old ? swap(s.vouchers, voucher) : [voucher, ...s.vouchers], log: logged(s, 'promo', `${old ? 'mengubah' : 'membuat'} voucher ${code}`, '/promo') })
        return { voucher }
      },
      removeVoucher: (id) => {
        const s = get()
        need(s, 'promo')
        const voucher = s.vouchers.find((v) => v.id === id)
        // Past orders point at it, so a used voucher can only be switched off.
        if (!voucher || usesOf(voucher, s.orders)) return false
        set({ vouchers: s.vouchers.filter((v) => v.id !== id), log: logged(s, 'promo', `menghapus voucher ${voucher.code}`, '/promo') })
        return true
      },
      removeProduct: (id) =>
        set((s) => {
          need(s, 'produk.ubah')
          return { products: s.products.filter((p) => p.id !== id), log: logged(s, 'produk', `menghapus ${s.products.find((p) => p.id === id)?.name}`, '/produk') }
        }),

      saveCustomer: (customer) => {
        need(get(), 'pelanggan')
        if (customer.id) {
          set((s) => ({ customers: s.customers.map((c) => (c.id === customer.id ? { ...c, ...customer } : c)) }))
          return customer.id
        }
        const id = uid()
        set((s) => ({ customers: [{ ...customer, id, since: now() }, ...s.customers] }))
        return id
      },

      saveJob: (job) =>
        set((s) => {
          need(s, 'servis')
          return job.id
            ? { jobs: s.jobs.map((j) => (j.id === job.id ? { ...j, ...job } : j)) }
            : { jobs: [{ ...job, id: uid(), no: nextNo(s.jobs, 'SV'), stage: 'diterima', receivedAt: now() }, ...s.jobs] }
        }),
      moveJob: (id, stage) =>
        set((s) => {
          need(s, 'servis')
          const job = s.jobs.find((j) => j.id === id)
          const label = JOB_STAGES.find((x) => x.id === stage)?.label.toLowerCase() ?? stage
          return { jobs: swap(s.jobs, { ...job, stage }), log: logged(s, 'servis', `memindahkan ${job.no} ke ${label}`, '/servis') }
        }),

      loadSample: () => {
        need(get(), 'atur')
        set({ ...buildSample(), cart: emptyCart(), held: [], shift: null, shifts: [], baskets: {}, log: [] })
      },
      clearData: () => {
        need(get(), 'atur')
        set({
          orders: [],
          vouchers: [],
          reviews: [],
          baskets: {},
          log: [],
          products: [],
          customers: [],
          sales: [],
          jobs: [],
          shifts: [],
          held: [],
          shift: null,
          cart: emptyCart(),
          isSample: false,
        })
      },
      importData: (data) => {
        need(get(), 'atur')
        set({ ...upgrade({ ...data, orders: data.orders ?? [] }), cart: emptyCart(), baskets: {} })
      },
    }),
    {
      name: 'senar-pos',
      version: 3,
      migrate: upgrade,
      storage: createJSONStorage(() => shopStorage),
      onRehydrateStorage: () => () => markLoaded(),
    },
  ),
)

onOtherTab(() => useShop.persist.rehydrate())

const DATA_KEYS = ['accounts', 'orders', 'vouchers', 'reviews', 'log', 'products', 'customers', 'sales', 'jobs', 'shifts', 'shift', 'held', 'settings', 'isSample']
export const exportData = () => Object.fromEntries(DATA_KEYS.map((k) => [k, useShop.getState()[k]]))
export function readBackup(text) {
  const data = JSON.parse(text)
  const lists = ['products', 'customers', 'sales', 'jobs', 'shifts', 'held']
  if (!data || !lists.every((k) => Array.isArray(data[k])) || typeof data.settings !== 'object') {
    throw new Error('Berkas ini bukan cadangan Senar.')
  }
  return Object.fromEntries(DATA_KEYS.filter((k) => k in data).map((k) => [k, data[k]]))
}

