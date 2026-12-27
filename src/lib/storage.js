import { create } from 'zustand'

/* Shop data lives in IndexedDB. localStorage holds about 5 MB and is shared by everything on the same address,
   so on localhost another project can fill it and leave no room for the shop. */

export const useStorageHealth = create(() => ({ failed: false }))
const report = (failed) => {
  if (useStorageHealth.getState().failed !== failed) useStorageHealth.setState({ failed })
}

let opening
function open() {
  opening ??= new Promise((resolve, reject) => {
    const req = indexedDB.open('senar', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('kv')
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  }).catch((error) => {
    opening = undefined
    throw error
  })
  return opening
}

async function run(mode, action) {
  const db = await open()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('kv', mode)
    const req = action(tx.objectStore('kv'))
    tx.oncomplete = () => resolve(req.result)
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

function readOld(name) {
  try {
    return localStorage.getItem(name)
  } catch {
    return null
  }
}

/* Every tab keeps the shop in memory, so a save in one tab tells the others to read it again. */
const channel = 'BroadcastChannel' in globalThis ? new BroadcastChannel('senar') : null
let writes = 0
let latest = 0
export function onOtherTab(reload) {
  let busy = false
  let again = false
  const pull = async () => {
    if (busy) return (again = true)
    busy = true
    do {
      again = false
      const before = writes
      await reload()
      // A save made here while reading is newer than what was read.
      if (writes !== before) again = true
    } while (again)
    busy = false
  }
  channel?.addEventListener('message', pull)
  // The browser may freeze a hidden tab and drop its messages.
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && pull())
}

export const shopStorage = {
  async getItem(name) {
    try {
      const saved = await run('readonly', (s) => s.get(name))
      if (saved != null) return saved
      // Data from the version that used localStorage moves over once, and leaves only after it is safely copied.
      const old = readOld(name)
      if (old != null) {
        await run('readwrite', (s) => s.put(old, name))
        localStorage.removeItem(name)
      }
      return old
    } catch (error) {
      console.error('Data toko tidak bisa dibaca', error)
      report(true)
      return readOld(name)
    }
  },
  // Never throws: a failed save must not stop a sale halfway. The warning bar tells the cashier instead.
  async setItem(name, value) {
    const mine = ++writes
    try {
      await run('readwrite', (s) => s.put(value, name))
      latest = Math.max(latest, mine)
      if (latest === writes) channel?.postMessage('saved')
      report(false)
    } catch (error) {
      console.error('Data toko tidak tersimpan', error)
      report(true)
    }
  },
  async removeItem(name) {
    await run('readwrite', (s) => s.delete(name))
  },
}
