import { create } from 'zustand'
import { pluck, strum } from '../lib/pluck'
import { useShop } from './useShop'

let seq = 0
const soundOn = () => useShop.getState().settings.sound

export const useUi = create((set, get) => ({
  toasts: [],
  flights: [],
  ring: { n: 0, index: 0, strum: false },

  toast: (text, action) => {
    const id = ++seq
    set((s) => ({ toasts: [...s.toasts.slice(-2), { id, text, action }] }))
    setTimeout(() => get().dismiss(id), action ? 7000 : 4000)
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  ringString: (index) => {
    set((s) => ({ ring: { n: s.ring.n + 1, index: index % 6, strum: false } }))
    if (soundOn()) pluck(index)
  },
  ringAll: () => {
    set((s) => ({ ring: { n: s.ring.n + 1, index: 0, strum: true } }))
    if (soundOn()) strum()
  },

  fly: (img) => {
    const target = [...document.querySelectorAll('[data-cart-target]')].find((el) => el.getClientRects().length)
    if (!img || !target || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const from = img.getBoundingClientRect()
    const to = target.getBoundingClientRect()
    set((s) => ({ flights: [...s.flights, { id: ++seq, src: img.currentSrc || img.src, from, to }] }))
  },
  land: (id) => set((s) => ({ flights: s.flights.filter((f) => f.id !== id) })),
}))
