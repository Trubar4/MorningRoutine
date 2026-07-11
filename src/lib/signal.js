// Timerende-Signal. iOS Safari unterdrückt Web-Audio bei aktiviertem
// Stummschalter und verlangt eine Nutzergeste — ein <audio>-Element mit
// generiertem WAV umgeht beides: Es zählt als Medienwiedergabe und darf
// nach einmaligem Entsperren (beim Start-Tipp) später programmatisch spielen.

const SAMPLE_RATE = 22050

function buildChimeWav() {
  const dur = 1.4
  const n = Math.floor(SAMPLE_RATE * dur)
  const data = new Float32Array(n)
  const tone = (freq, start, len, peak) => {
    const s0 = Math.floor(start * SAMPLE_RATE)
    const sn = Math.min(n, s0 + Math.floor(len * SAMPLE_RATE))
    for (let i = s0; i < sn; i++) {
      const t = (i - s0) / SAMPLE_RATE
      const env = Math.min(1, t / 0.03) * Math.exp(-3.2 * t)
      data[i] += peak * env * Math.sin(2 * Math.PI * freq * t)
    }
  }
  tone(660, 0, 0.7, 0.35)
  tone(880, 0.35, 1.0, 0.28)

  const buf = new ArrayBuffer(44 + n * 2)
  const v = new DataView(buf)
  const str = (off, s) => {
    for (let i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i))
  }
  str(0, 'RIFF')
  v.setUint32(4, 36 + n * 2, true)
  str(8, 'WAVE')
  str(12, 'fmt ')
  v.setUint32(16, 16, true)
  v.setUint16(20, 1, true)
  v.setUint16(22, 1, true)
  v.setUint32(24, SAMPLE_RATE, true)
  v.setUint32(28, SAMPLE_RATE * 2, true)
  v.setUint16(32, 2, true)
  v.setUint16(34, 16, true)
  str(36, 'data')
  v.setUint32(40, n * 2, true)
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, data[i])) * 32767, true)
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }))
}

let chime = null
let unlocked = false

function getChime() {
  if (!chime && typeof Audio !== 'undefined') {
    chime = new Audio(buildChimeWav())
    chime.preload = 'auto'
    chime.setAttribute('playsinline', '')
  }
  return chime
}

// Muss aus einer Nutzergeste heraus aufgerufen werden (iOS): einmal stumm
// anspielen, damit spätere play()-Aufrufe ohne Geste erlaubt sind.
export function unlockAudio() {
  if (unlocked) return
  const a = getChime()
  if (!a) return
  a.muted = true
  const p = a.play()
  if (p && p.then) {
    p.then(() => {
      a.pause()
      a.currentTime = 0
      a.muted = false
      unlocked = true
    }).catch(() => {
      a.muted = false
    })
  }
}

export function playChime() {
  const a = getChime()
  if (!a) return
  a.muted = false
  a.currentTime = 0
  a.play().catch(() => {})
}

export const canVibrate = typeof navigator !== 'undefined' && 'vibrate' in navigator

export function vibrate() {
  if (canVibrate) navigator.vibrate([180, 90, 180])
}

export function fireSignal(kind) {
  if (kind === 'sound') playChime()
  else if (kind === 'vibrate') vibrate()
}
