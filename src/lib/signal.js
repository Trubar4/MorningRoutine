// Timerende-Signal: leiser Zweiklang über Web Audio, Vibration wo verfügbar.
let ctx = null

function audioContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return null
    ctx = new AC()
  }
  return ctx
}

// Muss aus einer Nutzergeste heraus aufgerufen werden (iOS), z. B. beim Start des Timers.
export function unlockAudio() {
  const c = audioContext()
  if (c && c.state === 'suspended') c.resume()
}

function tone(c, freq, start, duration, peak) {
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'sine'
  osc.frequency.value = freq
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(peak, start + 0.03)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  osc.connect(gain).connect(c.destination)
  osc.start(start)
  osc.stop(start + duration + 0.05)
}

export function playChime() {
  const c = audioContext()
  if (!c) return
  const t = c.currentTime
  tone(c, 660, t, 0.6, 0.08)
  tone(c, 880, t + 0.35, 0.9, 0.06)
}

export const canVibrate = typeof navigator !== 'undefined' && 'vibrate' in navigator

export function vibrate() {
  if (canVibrate) navigator.vibrate([180, 90, 180])
}

export function fireSignal(kind) {
  if (kind === 'sound') playChime()
  else if (kind === 'vibrate') vibrate()
}
