let ctx
const cache = new Map()

// Karplus-Strong string synthesis: a noise burst fed through a damped delay line.
function stringBuffer(freq) {
  if (cache.has(freq)) return cache.get(freq)
  const rate = ctx.sampleRate
  const buffer = ctx.createBuffer(1, rate * 1.4, rate)
  const out = buffer.getChannelData(0)
  const period = Math.round(rate / freq)
  for (let i = 0; i < period; i++) out[i] = Math.random() * 2 - 1
  for (let i = period; i < out.length; i++) {
    out[i] = 0.497 * (out[i - period] + out[Math.max(0, i - period - 1)])
  }
  cache.set(freq, buffer)
  return buffer
}

const OPEN_STRINGS = [82.41, 110, 146.83, 196, 246.94, 329.63]
const E_MAJOR = [82.41, 123.47, 164.81, 207.65, 246.94, 329.63]

function play(freq, delay, volume) {
  const src = ctx.createBufferSource()
  const gain = ctx.createGain()
  const start = ctx.currentTime + delay
  src.buffer = stringBuffer(freq)
  gain.gain.setValueAtTime(volume, start)
  gain.gain.exponentialRampToValueAtTime(0.001, start + 1.3)
  src.connect(gain).connect(ctx.destination)
  src.start(start)
}

function ready() {
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return false
  ctx ??= new Ctx()
  if (ctx.state === 'suspended') ctx.resume()
  return true
}

// Sound is a garnish: a computer without a working audio device must never block the till.
const quietly = (fn) => {
  try {
    if (ready()) fn()
  } catch {
    // no audio device
  }
}

export const pluck = (index = 0) => quietly(() => play(OPEN_STRINGS[index % 6], 0, 0.16))
export const strum = () => quietly(() => E_MAJOR.forEach((f, i) => play(f, i * 0.045, 0.12)))
