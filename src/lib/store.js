// Alle Daten liegen ausschließlich im localStorage dieses Geräts.
import { STEP_IDS } from './steps.js'
import { dateKey, fromKey, addDays } from './dates.js'

const KEY = 'morgenroutine.v1'

export const DEFAULT_SETTINGS = {
  // Sekunden je Schritt
  durations: {
    silence: 10 * 60,
    affirmations: 5 * 60,
    visualization: 5 * 60,
    exercise: 15 * 60,
    reading: 15 * 60,
    scribing: 5 * 60,
  },
  signal: 'sound', // 'sound' | 'vibrate' | 'silent'
  streakMode: 'strict', // 'strict' (alle 6) | 'loose' (mind. 1)
  streakStart: null, // 'YYYY-MM-DD' – Beginn der aktuellen Serie, manuell setzbar
  routinesOffset: 0, // Routinen vor App-Nutzung, wird zur gezählten Summe addiert
}

export function emptyData() {
  return {
    version: 1,
    settings: { ...DEFAULT_SETTINGS, durations: { ...DEFAULT_SETTINGS.durations } },
    // days[key] = { steps: { silence: Sekunden, ... } }
    days: {},
    // journal[key] = Text des Tages
    journal: {},
    affirmations: [],
  }
}

export function loadData() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return emptyData()
    return normalize(JSON.parse(raw))
  } catch {
    return emptyData()
  }
}

export function saveData(data) {
  localStorage.setItem(KEY, JSON.stringify(data))
}

// Bringt beliebige (auch importierte) Daten in eine gültige Form.
export function normalize(input) {
  const base = emptyData()
  if (!input || typeof input !== 'object') return base
  const out = base

  const s = input.settings
  if (s && typeof s === 'object') {
    if (s.durations && typeof s.durations === 'object') {
      for (const id of STEP_IDS) {
        const v = Number(s.durations[id])
        if (Number.isFinite(v) && v >= 0) out.settings.durations[id] = Math.round(v)
      }
    }
    if (['sound', 'vibrate', 'silent'].includes(s.signal)) out.settings.signal = s.signal
    if (['strict', 'loose'].includes(s.streakMode)) out.settings.streakMode = s.streakMode
    if (typeof s.streakStart === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s.streakStart)) out.settings.streakStart = s.streakStart
    const off = Number(s.routinesOffset)
    if (Number.isFinite(off) && off >= 0) out.settings.routinesOffset = Math.round(off)
  }

  if (input.days && typeof input.days === 'object') {
    for (const [k, v] of Object.entries(input.days)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !v || typeof v !== 'object') continue
      const steps = {}
      for (const id of STEP_IDS) {
        const sec = Number(v.steps?.[id])
        if (Number.isFinite(sec) && sec > 0) steps[id] = Math.round(sec)
      }
      if (Object.keys(steps).length) out.days[k] = { steps }
    }
  }

  if (input.journal && typeof input.journal === 'object') {
    for (const [k, v] of Object.entries(input.journal)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(k) && typeof v === 'string' && v.trim()) out.journal[k] = v
    }
  }

  if (Array.isArray(input.affirmations)) {
    out.affirmations = input.affirmations.filter((a) => typeof a === 'string' && a.trim()).map((a) => a.trim())
  }

  return out
}

// ---- Abgeleitete Werte ----

export function dayDone(day, streakMode) {
  if (!day) return false
  const done = STEP_IDS.filter((id) => (day.steps?.[id] ?? 0) > 0)
  return streakMode === 'strict' ? done.length === STEP_IDS.length : done.length >= 1
}

export function dayPartial(day) {
  if (!day) return false
  return STEP_IDS.some((id) => (day.steps?.[id] ?? 0) > 0)
}

export function dayTotalSeconds(day) {
  if (!day) return 0
  return STEP_IDS.reduce((sum, id) => sum + (day.steps?.[id] ?? 0), 0)
}

// Gesamtzahl der Routinen: gezählte erledigte Tage + manueller Sockel.
export function totalRoutines(data) {
  const counted = Object.values(data.days).filter((d) => dayDone(d, data.settings.streakMode)).length
  return data.settings.routinesOffset + counted
}

// Aktuelle Serie: rückwärts ab heute. Der heutige Tag bricht die Serie nicht,
// solange er noch nicht erledigt ist. Nicht protokollierte Tage ab dem manuell
// gesetzten Serienbeginn zählen als erledigt (Zeit vor der App-Nutzung).
export function currentStreak(data) {
  const { streakMode, streakStart } = data.settings
  const today = new Date()
  const todayKey = dateKey(today)
  let d = today
  let streak = 0
  if (!dayDone(data.days[todayKey], streakMode)) d = addDays(today, -1)

  for (let i = 0; i < 3660; i++) {
    const k = dateKey(d)
    const entry = data.days[k]
    const covered = dayDone(entry, streakMode) || (streakStart && !entry && k >= streakStart)
    if (!covered) break
    streak++
    d = addDays(d, -1)
  }
  return streak
}

// ---- Export / Import ----

export function exportJson(data) {
  return JSON.stringify({ app: 'morgenroutine', exportedAt: new Date().toISOString(), ...data }, null, 2)
}

export function importJson(text) {
  const parsed = JSON.parse(text) // wirft bei ungültigem JSON
  const normalized = normalize(parsed)
  const hasContent =
    Object.keys(normalized.days).length ||
    Object.keys(normalized.journal).length ||
    normalized.affirmations.length ||
    parsed.settings
  if (!hasContent) throw new Error('Datei enthält keine Morgenroutine-Daten.')
  return normalized
}
