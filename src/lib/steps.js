// Die sechs S.A.V.E.R.S.-Schritte in fester Reihenfolge.
export const STEPS = [
  { id: 'silence', letter: 'S', name: 'Stille', hint: 'Meditation, Atmen, Gebet', color: 'var(--color-silence)' },
  { id: 'affirmations', letter: 'A', name: 'Affirmationen', hint: 'Deine Sätze, laut oder leise', color: 'var(--color-affirmations)' },
  { id: 'visualization', letter: 'V', name: 'Visualisierung', hint: 'Ziele und Tag vor Augen', color: 'var(--color-visualization)' },
  { id: 'exercise', letter: 'E', name: 'Exercises', hint: 'Bewegung, die wach macht', color: 'var(--color-exercise)' },
  { id: 'reading', letter: 'R', name: 'Reading', hint: 'Ein paar Seiten Wachstum', color: 'var(--color-reading)' },
  { id: 'scribing', letter: 'S', name: 'Schreiben', hint: 'Journal & Reflexion', color: 'var(--color-scribing)' },
]

export const STEP_IDS = STEPS.map((s) => s.id)

export function stepById(id) {
  return STEPS.find((s) => s.id === id)
}
