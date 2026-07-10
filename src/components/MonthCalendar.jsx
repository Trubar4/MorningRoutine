import { useState } from 'react'
import { STEPS } from '../lib/steps.js'
import { dayDone, dayPartial, dayTotalSeconds } from '../lib/store.js'
import { dateKey, monthGrid, formatMonth, formatDuration, formatMinutes, WEEKDAYS_SHORT } from '../lib/dates.js'

export default function MonthCalendar({ api }) {
  const { data } = api
  const today = new Date()
  const todayKey = dateKey(today)
  const [cursor, setCursor] = useState({ year: today.getFullYear(), month: today.getMonth() })
  const [selectedKey, setSelectedKey] = useState(null)

  const cells = monthGrid(cursor.year, cursor.month)
  const maxSeconds = Math.max(...STEPS.map((s) => data.settings.durations[s.id]), 60)

  // „Ausgelassen" gilt erst ab dem ersten protokollierten Tag bzw. dem Serienbeginn.
  let earliestKey = data.settings.streakStart
  for (const k of Object.keys(data.days)) {
    if (!earliestKey || k < earliestKey) earliestKey = k
  }

  function shift(n) {
    setCursor(({ year, month }) => {
      const d = new Date(year, month + n, 1)
      return { year: d.getFullYear(), month: d.getMonth() }
    })
    setSelectedKey(null)
  }

  const selectedDay = selectedKey ? data.days[selectedKey] : null
  const selectedJournal = selectedKey ? data.journal[selectedKey] : null

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-xl">{formatMonth(new Date(cursor.year, cursor.month, 1))}</h2>
        <div className="flex gap-2">
          <button onClick={() => shift(-1)} aria-label="Voriger Monat" className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-surface text-ink-soft">
            ‹
          </button>
          <button onClick={() => shift(1)} aria-label="Nächster Monat" className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-surface text-ink-soft">
            ›
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 rounded-2xl border border-line bg-surface p-3">
        {WEEKDAYS_SHORT.map((wd) => (
          <div key={wd} className="pb-1 text-center text-[10px] uppercase tracking-wider text-ink-faint">
            {wd}
          </div>
        ))}
        {cells.map((d, i) => {
          if (!d) return <div key={`x${i}`} />
          const k = dateKey(d)
          const entry = data.days[k]
          const done = dayDone(entry, data.settings.streakMode)
          const partial = !done && dayPartial(entry)
          const missed = !done && !partial && k < todayKey && earliestKey && k >= earliestKey
          const isToday = k === todayKey
          const selected = k === selectedKey

          let cls = 'text-ink-soft'
          if (missed) cls = 'bg-surface-2 text-ink-faint'
          if (partial) cls = 'bg-accent-soft text-ink font-medium'
          if (done) cls = 'font-semibold text-ink shadow-[inset_0_0_0_1.5px_var(--color-accent)] bg-[color-mix(in_srgb,var(--color-accent)_18%,var(--color-surface))]'
          if (isToday && !done) cls += ' shadow-[inset_0_0_0_1.5px_var(--color-ink-soft)] font-semibold text-ink'
          if (selected) cls = 'bg-accent font-bold text-white'

          return (
            <button
              key={k}
              onClick={() => setSelectedKey(selected ? null : k)}
              className={`tabular flex aspect-square items-center justify-center rounded-full text-xs ${cls}`}
            >
              {d.getDate()}
            </button>
          )
        })}
      </div>

      {selectedKey && (
        <div className="rounded-2xl border border-line bg-surface px-4 py-3.5">
          <h3 className="text-sm font-semibold">
            {new Date(selectedKey + 'T12:00:00').toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </h3>
          {selectedDay ? (
            <>
              <p className="mb-2.5 text-xs text-ink-faint">
                {dayDone(selectedDay, data.settings.streakMode) ? 'Routine abgeschlossen' : 'Teilweise erledigt'} ·{' '}
                {formatMinutes(dayTotalSeconds(selectedDay))} gesamt
              </p>
              {STEPS.map((step) => {
                const sec = selectedDay.steps?.[step.id] ?? 0
                return (
                  <div key={step.id} className="mt-1.5 flex items-center gap-2 text-[11.5px]">
                    <span className="w-24 flex-none text-ink-soft">{step.name}</span>
                    <span className="h-[7px] flex-1 overflow-hidden rounded-full bg-surface-2">
                      <span
                        className="block h-full rounded-full"
                        style={{ width: `${Math.min(100, (sec / maxSeconds) * 100)}%`, background: step.color }}
                      />
                    </span>
                    <span className="tabular w-11 flex-none text-right text-ink-faint">{sec ? formatDuration(sec) : '–'}</span>
                  </div>
                )
              })}
              {selectedJournal && (
                <p className="mt-3 whitespace-pre-wrap border-t border-line pt-2.5 font-serif text-[13px] leading-relaxed text-ink-soft">
                  {selectedJournal}
                </p>
              )}
            </>
          ) : (
            <p className="text-xs text-ink-faint">Keine Aktivität an diesem Tag.</p>
          )}
        </div>
      )}
    </div>
  )
}
