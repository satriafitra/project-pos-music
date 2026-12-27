/* SHA-256 in plain JavaScript, because crypto.subtle is missing on http addresses inside the shop network.
   It keeps passwords out of plain text in backups. It does not replace checking passwords on a server. */
const rot = (x, n) => (x >>> n) | (x << (32 - n))
const K = []
const H0 = []
for (let n = 2; K.length < 64; n++) {
  let prime = true
  for (let i = 2; i * i <= n; i++) if (n % i === 0) prime = false
  if (!prime) continue
  const frac = (v) => ((v - Math.floor(v)) * 2 ** 32) | 0
  if (H0.length < 8) H0.push(frac(Math.sqrt(n)))
  K.push(frac(Math.cbrt(n)))
}

export function sha256(text) {
  const bytes = new TextEncoder().encode(text)
  const size = Math.ceil((bytes.length + 9) / 64) * 64
  const buf = new Uint8Array(size)
  buf.set(bytes)
  buf[bytes.length] = 0x80
  const view = new DataView(buf.buffer)
  view.setUint32(size - 4, bytes.length * 8)
  const h = [...H0]
  const w = new Int32Array(64)
  for (let at = 0; at < size; at += 64) {
    for (let i = 0; i < 64; i++) {
      if (i < 16) w[i] = view.getInt32(at + i * 4)
      else {
        const a = w[i - 15]
        const b = w[i - 2]
        w[i] = w[i - 16] + (rot(a, 7) ^ rot(a, 18) ^ (a >>> 3)) + w[i - 7] + (rot(b, 17) ^ rot(b, 19) ^ (b >>> 10))
      }
    }
    let [a, b, c, d, e, f, g, x] = h
    for (let i = 0; i < 64; i++) {
      const t1 = (x + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0
      const t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0
      ;[x, g, f, e, d, c, b, a] = [g, f, e, (d + t1) | 0, c, b, a, (t1 + t2) | 0]
    }
    ;[a, b, c, d, e, f, g, x].forEach((v, i) => (h[i] = (h[i] + v) | 0))
  }
  return h.map((v) => (v >>> 0).toString(16).padStart(8, '0')).join('')
}

// Spaces are ignored, so a password typed as two words still matches.
export const hashPassword = (password, salt) => sha256(`${salt}:${password.replace(/\s/g, '')}`)
export const passwordFits = (account, password) => account.hash === hashPassword(password, account.salt)
