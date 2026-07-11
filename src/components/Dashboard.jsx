import { STEPS } from '../lib/steps.js'
import { currentStreak, totalRoutines, dayDone } from '../lib/store.js'
import { dateKey, startOfWeek, addDays, formatLongDate, formatDuration, formatMinutes, WEEKDAYS_SHORT } from '../lib/dates.js'
import { unlockAudio } from '../lib/signal.js'
import MonthCalendar from './MonthCalendar.jsx'

function StepGlyph({ step, size = 'h-9 w-9 text-lg' }) {
  return (
    <div
      className={`${size} flex flex-none items-center justify-center rounded-[10px] font-serif italic text-white`}
      style={{ background: step.color }}
    >
      {step.letter}
    </div>
  )
}

export { StepGlyph }

export default function Dashboard({ api }) {
  const { data, go } = api
  const today = new Date()
  const todayKey = dateKey(today)
  const day = data.days[todayKey]
  const streak = currentStreak(data)
  const total = totalRoutines(data)
  const nextStep = STEPS.find((s) => !(day?.steps?.[s.id] > 0))
  const allDone = !nextStep

  const weekStart = startOfWeek(today)
  const weekDays = WEEKDAYS_SHORT.map((label, i) => {
    const d = addDays(weekStart, i)
    const k = dateKey(d)
    return { label, key: k, date: d, done: dayDone(data.days[k], data.settings.streakMode), isToday: k === todayKey }
  })

  return (
    <div className="md:grid md:grid-cols-2 md:gap-10">
      <div className="flex flex-col gap-4">
        <header className="flex items-start justify-between">
          <div>
            <p className="text-xs uppercase tracking-widest text-ink-faint">{formatLongDate(today)}</p>
            <h1 className="mt-0.5 font-serif text-2xl">Guten Morgen</h1>
          </div>
          <button
            onClick={() => go({ name: 'settings' })}
            aria-label="Einstellungen"
            className="mt-1 flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-ink-soft"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.03-1.56 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1.03-1.56V3a2 2 0 1 1 4 0v.09c0 .68.4 1.3 1.03 1.56.62.26 1.34.13 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9c.26.62.88 1.03 1.56 1.03H21a2 2 0 1 1 0 4h-.09c-.68 0-1.3.4-1.51.97Z" />
            </svg>
          </button>
        </header>

        <div className="flex gap-2.5">
          <div className="flex-1 rounded-xl border border-line bg-surface px-3.5 py-2.5">
            <span className="tabular block text-xl font-semibold">{streak}</span>
            <span className="text-[11px] text-ink-faint">Tage Serie</span>
          </div>
          <div className="flex-1 rounded-xl border border-line bg-surface px-3.5 py-2.5">
            <span className="tabular block text-xl font-semibold">{total}</span>
            <span className="text-[11px] text-ink-faint">Routinen gesamt</span>
          </div>
        </div>

        <div className="flex justify-between rounded-xl border border-line bg-surface px-3.5 py-2.5">
          {weekDays.map((wd) => (
            <div key={wd.key} className="w-8 text-center text-[10px] text-ink-faint">
              {wd.label}
              <div
                className={
                  'mx-auto mt-1 flex h-6 w-6 items-center justify-center rounded-full text-[11px] ' +
                  (wd.done
                    ? 'bg-accent font-semibold text-white'
                    : wd.isToday
                      ? 'border-[1.5px] border-accent font-semibold text-accent'
                      : 'border-[1.5px] border-dashed border-line text-ink-faint')
                }
              >
                {wd.done ? '✓' : wd.date.getDate()}
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-2">
          {STEPS.map((step) => {
            const seconds = day?.steps?.[step.id] ?? 0
            const done = seconds > 0
            return (
              <button
                key={step.id}
                onClick={() => {
                  unlockAudio()
                  go({ name: 'timer', stepId: step.id, flow: false })
                }}
                className="flex items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2.5 text-left active:bg-surface-2"
              >
                <StepGlyph step={step} />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{step.name}</span>
                  <span className="block text-[11.5px] text-ink-faint">
                    {step.hint} · {formatMinutes(data.settings.durations[step.id])}
                  </span>
                </span>
                <span className={'tabular text-xs ' + (done ? 'font-semibold text-ok' : 'text-ink-faint')}>
                  {done ? `✓ ${formatDuration(seconds)}` : '–'}
                </span>
              </button>
            )
          })}
        </div>

        {allDone ? (
          <div className="rounded-2xl bg-accent-soft py-3.5 text-center text-[15px] font-semibold text-accent">
            Routine geschafft — schöner Tag ✓
          </div>
        ) : (
          <button
            onClick={() => {
              unlockAudio()
              go({ name: 'timer', stepId: nextStep.id, flow: true })
            }}
            className="rounded-2xl bg-accent py-3.5 text-[15px] font-semibold text-white active:opacity-90"
          >
            {day ? `Weiter mit ${nextStep.name}` : 'Routine starten'}
          </button>
        )}

        <button onClick={() => go({ name: 'calendar' })} className="py-1 text-center text-sm text-ink-soft underline underline-offset-4 md:hidden">
          Monatskalender öffnen
        </button>
      </div>

      <div className="hidden md:block">
        <MonthCalendar api={api} />
      </div>
    </div>
  )
}
