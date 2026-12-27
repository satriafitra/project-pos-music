import { create } from 'zustand'

/* The signed-in account belongs to one tab, so a buyer tab and a cashier tab can be open side by side. */
const KEY = 'senar-sesi'
const read = () => {
  try {
    return sessionStorage.getItem(KEY)
  } catch {
    return null
  }
}

export const useSession = create((set) => ({
  accountId: read(),
  setAccount: (accountId) => {
    try {
      if (accountId) sessionStorage.setItem(KEY, accountId)
      else sessionStorage.removeItem(KEY)
    } catch {
      // Without sessionStorage the session simply ends on reload.
    }
    set({ accountId })
  },
}))
