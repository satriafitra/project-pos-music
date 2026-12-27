import { useReducedMotion } from 'motion/react'

export const LINKS = [
  ['isi', 'Isi aplikasi'],
  ['hitung', 'Hitung nota'],
  ['jam-ramai', 'Jam ramai'],
  ['catatan', 'Sebelum dipakai'],
]

/* Scrolls to a section and moves keyboard focus there, without adding a history entry for each jump. */
export function useGoTo() {
  const reduce = useReducedMotion()
  return (event, id) => {
    event.preventDefault()
    const el = document.getElementById(id)
    window.history.replaceState(window.history.state, '', id === 'atas' ? window.location.pathname : `#${id}`)
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' })
    el.focus({ preventScroll: true })
  }
}
