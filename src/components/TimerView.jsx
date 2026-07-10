import { useEffect, useRef, useState } from 'react'
import { STEPS, stepById } from '../lib/steps.js'
import { dateKey, formatDuration } from '../lib/dates.js'
import { fireSignal, unlockAudio, canVibrate } from '../lib/signal.js'
import { StepGlyph } from './Dashboard.jsx'

const RADIUS = 98
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export default function TimerView({ api, stepId, flow }) {
  const { data, go, recordStep, setJournal, setAffirmations } = api
  const step = stepById(stepId)
  const todayKey = dateKey()
  const planned = Math.max(1, data.settings.durations[stepId] || 60)

  const [status, setStatus] = useState('running') // 'running' | 'paused' | 'done'
  const [remaining, setRemaining] = useState(planned * 1000)
  const [newAffirmation, setNewAffirmation] = useState('')

  // Zeitrechnung über Zeitstempel, damit der Timer auch nach Tab-Schlaf stimmt.
  const endAtRef = useRef(Date.now() + planned * 1000)
  const elapsedAccRef = useRef(0)
  const resumedAtRef = useRef(Date.now())
  const statusRef = useRef('running')
  const wakeLockRef = useRef(null)

  statusRef.current = status

  function currentElapsed() {
    return elapsedAccRef.current + (statusRef.current === 'running' ? Date.now() - resumedAtRef.current : 0)
  }

  function finish(recordSeconds, withSignal) {
    if (statusRef.current === 'done') return
    setStatus('done')
    setRemaining(0)
    recordStep(todayKey, stepId, Math.max(1, Math.round(recordSeconds / 1000)))
    if (withSignal) fireSignal(data.settings.signal)
  }

  useEffect(() => {
    const tick = () => {
      if (statusRef.current !== 'running') return
      const left = endAtRef.current - Date.now()
      if (left <= 0) {
        elapsedAccRef.current += Date.now() - resumedAtRef.current
        finish(currentElapsed(), true)
      } else {
        setRemaining(left)
      }
    }
    const id = setInterval(tick, 250)
    const onVisible = () => {
      if (!document.hidden) {
        tick()
        acquireWakeLock()
      }
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepId])

  async function acquireWakeLock() {
    try {
      if ('wakeLock' in navigator && statusRef.current === 'running' && !document.hidden) {
        wakeLockRef.current = await navigator.wakeLock.request('screen')
      }
    } catch {
      /* Wake Lock ist optional */
    }
  }

  useEffect(() => {
    acquireWakeLock()
    return () => wakeLockRef.current?.release?.().catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, stepId])

  function togglePause() {
    unlockAudio()
    if (status === 'running') {
      elapsedAccRef.current += Date.now() - resumedAtRef.current
      setRemaining(Math.max(0, endAtRef.current - Date.now()))
      setStatus('paused')
    } else if (status === 'paused') {
      resumedAtRef.current = Date.now()
      endAtRef.current = Date.now() + remaining
      setStatus('running')
    }
  }

  function adjustMinutes(deltaMin) {
    unlockAudio()
    if (status === 'done') return
    if (status === 'running') {
      endAtRef.current = Math.max(Date.now() + 1000, endAtRef.current + deltaMin * 60000)
      setRemaining(endAtRef.current - Date.now())
    } else {
      setRemaining((r) => Math.max(1000, r + deltaMin * 60000))
    }
  }

  function completeEarly() {
    unlockAudio()
    if (status === 'running') elapsedAccRef.current += Date.now() - resumedAtRef.current
    finish(currentElapsed(), false)
  }

  const flowIndex = STEPS.findIndex((s) => s.id === stepId)
  const nextStep = flow
    ? STEPS.slice(flowIndex + 1).find((s) => !(data.days[todayKey]?.steps?.[s.id] > 0))
    : null

  const progress = status === 'done' ? 1 : 1 - remaining / (planned * 1000)
  const shownSeconds = Math.ceil(remaining / 1000)

  return (
    <div onPointerDown={unlockAudio} className="mx-auto flex min-h-[calc(100dvh-3rem)] max-w-md flex-col gap-4">
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10"
        style={{ background: `linear-gradient(180deg, color-mix(in srgb, ${step.color} 12%, var(--color-bg)), var(--color-bg) 55%)` }}
      />
      <div className="flex items-center justify-between text-sm text-ink-soft">
        <button onClick={() => go({ name: 'dashboard' })}>‹ Zurück</button>
        <span>{flow ? `Schritt ${flowIndex + 1} von ${STEPS.length}` : step.name}</span>
      </div>

      <div className="mt-1 text-center">
        <div className="mx-auto mb-2.5 w-fit">
          <StepGlyph step={step} size="h-11 w-11 text-2xl" />
        </div>
        <h1 className="font-serif text-2xl">{step.name}</h1>
        <p className="mt-0.5 text-xs text-ink-faint">{step.hint}</p>
      </div>

      <div className="relative mx-auto my-1">
        <svg width="220" height="220" viewBox="0 0 220 220" aria-hidden="true">
          <circle cx="110" cy="110" r={RADIUS} fill="none" stroke="var(--color-surface-2)" strokeWidth="10" />
          <circle
            cx="110"
            cy="110"
            r={RADIUS}
            fill="none"
            stroke={step.color}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={CIRCUMFERENCE * (1 - progress)}
            transform="rotate(-90 110 110)"
            style={{ transition: 'stroke-dashoffset 0.25s linear' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          {status === 'done' ? (
            <span className="text-4xl font-light" style={{ color: step.color }}>✓</span>
          ) : (
            <>
              <span className="tabular text-4xl font-light tracking-wide">{formatDuration(shownSeconds)}</span>
              <span className="text-xs text-ink-faint">von {formatDuration(planned)}</span>
            </>
          )}
        </div>
      </div>

      {status === 'done' ? (
        <div className="flex flex-col items-center gap-2.5">
          <p className="text-sm text-ink-soft">{step.name} abgeschlossen.</p>
          {nextStep ? (
            <button
              onClick={() => go({ name: 'timer', stepId: nextStep.id, flow: true })}
              className="w-full rounded-2xl py-3.5 text-[15px] font-semibold text-white active:opacity-90"
              style={{ background: nextStep.color }}
            >
              Weiter mit {nextStep.name}
            </button>
          ) : null}
          <button onClick={() => go({ name: 'dashboard' })} className="w-full rounded-2xl border border-line bg-surface py-3 text-sm text-ink-soft">
            Zum Dashboard
          </button>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-center gap-3.5">
            <button onClick={() => adjustMinutes(-1)} aria-label="Eine Minute weniger" className="card-shadow flex items-center justify-center rounded-full border border-line bg-surface text-sm text-ink-soft" style={{ width: 52, height: 52 }}>
              −1
            </button>
            <button
              onClick={togglePause}
              aria-label={status === 'running' ? 'Pause' : 'Weiter'}
              className="flex items-center justify-center rounded-full text-xl text-white"
              style={{ background: step.color, width: 62, height: 62 }}
            >
              {status === 'running' ? '❚❚' : '▶'}
            </button>
            <button onClick={completeEarly} aria-label="Schritt abschließen" className="card-shadow flex items-center justify-center rounded-full border border-line bg-surface text-lg text-ink-soft" style={{ width: 52, height: 52 }}>
              ✓
            </button>
          </div>
          <button onClick={() => adjustMinutes(1)} className="mx-auto -mt-1 text-xs text-ink-faint">
            +1 Minute
          </button>
        </>
      )}

      <div className="flex justify-center gap-2">
        {[
          { id: 'sound', label: 'Leiser Ton' },
          ...(canVibrate ? [{ id: 'vibrate', label: 'Vibration' }] : []),
          { id: 'silent', label: 'Stumm' },
        ].map((opt) => (
          <button
            key={opt.id}
            onClick={() => api.setSettings({ signal: opt.id })}
            className={
              'rounded-full border px-3.5 py-1.5 text-[11.5px] ' +
              (data.settings.signal === opt.id ? 'font-semibold' : 'border-line bg-surface text-ink-faint')
            }
            style={data.settings.signal === opt.id ? { borderColor: step.color, color: step.color, background: 'var(--color-surface)' } : undefined}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {stepId === 'affirmations' && (
        <div className="rounded-2xl border border-line bg-surface px-4 py-3.5">
          <h2 className="mb-2 text-xs uppercase tracking-widest text-ink-faint">Deine Affirmationen</h2>
          {data.affirmations.length === 0 && (
            <p className="text-sm text-ink-faint">Noch keine gespeichert — füge unten deine erste hinzu.</p>
          )}
          <ul className="flex flex-col gap-2.5">
            {data.affirmations.map((a, i) => (
              <li key={i} className="font-serif text-[16px] leading-relaxed text-ink">
                „{a}“
              </li>
            ))}
          </ul>
          <form
            className="mt-3 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              const t = newAffirmation.trim()
              if (!t) return
              setAffirmations([...data.affirmations, t])
              setNewAffirmation('')
            }}
          >
            <input
              value={newAffirmation}
              onChange={(e) => setNewAffirmation(e.target.value)}
              placeholder="Neue Affirmation …"
              className="min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 py-2 text-sm outline-none focus:border-ink-faint"
            />
            <button type="submit" className="rounded-xl bg-accent px-3.5 text-sm font-semibold text-white">
              +
            </button>
          </form>
        </div>
      )}

      {stepId === 'scribing' && (
        <div className="rounded-2xl border border-line bg-surface px-4 py-3.5">
          <h2 className="mb-2 text-xs uppercase tracking-widest text-ink-faint">Journal · heute</h2>
          <textarea
            value={data.journal[todayKey] ?? ''}
            onChange={(e) => setJournal(todayKey, e.target.value)}
            placeholder="Wofür bist du heute dankbar? Was nimmst du dir vor?"
            rows={6}
            className="w-full resize-y rounded-xl border border-line bg-bg px-3 py-2.5 font-serif text-[15px] leading-relaxed outline-none focus:border-ink-faint"
          />
          <p className="mt-1 text-[11px] text-ink-faint">Wird automatisch gespeichert.</p>
        </div>
      )}
    </div>
  )
}
