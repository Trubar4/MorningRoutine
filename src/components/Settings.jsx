import { useEffect, useRef, useState } from 'react'
import { STEPS } from '../lib/steps.js'
import { exportJson, importJson, totalRoutines, emptyData } from '../lib/store.js'
import { canVibrate } from '../lib/signal.js'
import { dateKey } from '../lib/dates.js'
import { StepGlyph } from './Dashboard.jsx'

// Zahlenfeld mit Entwurfs-Zustand: Beim Leeren bleibt das Feld leer,
// erst beim Verlassen wird ein leerer Wert zu 0.
function NumberField({ value, onCommit, max, label, min = 0 }) {
  const [draft, setDraft] = useState(String(value))
  const focused = useRef(false)

  useEffect(() => {
    if (!focused.current) setDraft(String(value))
  }, [value])

  function clamp(raw) {
    return Math.max(min, Math.min(max, Math.round(Number(raw) || 0)))
  }

  return (
    <input
      type="number"
      inputMode="numeric"
      min={min}
      max={max}
      value={draft}
      aria-label={label}
      onFocus={() => {
        focused.current = true
      }}
      onChange={(e) => {
        setDraft(e.target.value)
        if (e.target.value !== '') onCommit(clamp(e.target.value))
      }}
      onBlur={(e) => {
        focused.current = false
        const v = e.target.value === '' ? 0 : clamp(e.target.value)
        onCommit(v)
        setDraft(String(v))
      }}
      className="tabular w-12 rounded-lg border border-line bg-bg px-1.5 py-1.5 text-center text-sm outline-none focus:border-ink-faint"
    />
  )
}

function StepperButton({ children, onClick, label }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className="flex h-7 w-7 flex-none items-center justify-center rounded-full border border-line bg-surface text-sm text-ink-soft active:bg-surface-2"
    >
      {children}
    </button>
  )
}

function Section({ title, children }) {
  return (
    <section className="rounded-2xl border border-line bg-surface px-4 py-3.5">
      <h2 className="mb-2.5 text-xs uppercase tracking-widest text-ink-faint">{title}</h2>
      {children}
    </section>
  )
}

export default function Settings({ api }) {
  const { data, setData, setSettings, setAffirmations, go } = api
  const fileRef = useRef(null)
  const [message, setMessage] = useState(null)
  const [newAffirmation, setNewAffirmation] = useState('')

  const countedDays = totalRoutines(data) - data.settings.routinesOffset
  const total = totalRoutines(data)

  function setDurationSeconds(stepId, totalSeconds) {
    const v = Math.max(1, Math.min(180 * 60, Math.round(totalSeconds)))
    setSettings({ durations: { ...data.settings.durations, [stepId]: v } })
  }

  function download() {
    const blob = new Blob([exportJson(data)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `morgenroutine-${dateKey()}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  async function onImportFile(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const text = await file.text()
      const imported = importJson(text)
      setData(imported)
      setMessage({ ok: true, text: 'Daten erfolgreich importiert.' })
    } catch (err) {
      setMessage({ ok: false, text: `Import fehlgeschlagen: ${err.message}` })
    }
  }

  function wipe() {
    if (window.confirm('Wirklich alle Daten auf diesem Gerät löschen? Das kann nicht rückgängig gemacht werden.')) {
      setData(emptyData())
      setMessage({ ok: true, text: 'Alle Daten wurden gelöscht.' })
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col gap-4">
      <div className="flex items-center justify-between">
        <button onClick={() => go({ name: 'dashboard' })} className="text-sm text-ink-soft">
          ‹ Zurück
        </button>
        <h1 className="font-serif text-xl">Einstellungen</h1>
        <span className="w-14" />
      </div>

      <Section title="Dauer je Schritt">
        <div className="flex flex-col gap-2.5">
          {STEPS.map((step) => {
            const totalSec = data.settings.durations[step.id]
            const m = Math.floor(totalSec / 60)
            const s = totalSec % 60
            return (
              <div key={step.id} className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 border-b border-line pb-2.5 last:border-b-0 last:pb-0">
                <StepGlyph step={step} size="h-8 w-8 text-base" />
                <span className="min-w-[7.5rem] flex-1 text-sm font-medium">{step.name}</span>
                <div className="ml-auto flex items-center gap-1.5">
                  <StepperButton label={`${step.name}: 30 Sekunden mehr`} onClick={() => setDurationSeconds(step.id, totalSec + 30)}>
                    +
                  </StepperButton>
                  <StepperButton label={`${step.name}: 30 Sekunden weniger`} onClick={() => setDurationSeconds(step.id, Math.max(30, totalSec - 30))}>
                    −
                  </StepperButton>
                  <NumberField value={m} max={180} label={`${step.name}: Minuten`} onCommit={(v) => setDurationSeconds(step.id, v * 60 + s)} />
                  <span className="text-[10px] text-ink-faint">min</span>
                  <NumberField value={s} max={59} label={`${step.name}: Sekunden`} onCommit={(v) => setDurationSeconds(step.id, m * 60 + v)} />
                  <span className="text-[10px] text-ink-faint">sek</span>
                </div>
              </div>
            )
          })}
        </div>
      </Section>

      <Section title="Signal am Timerende">
        <div className="flex gap-2">
          {[
            { id: 'sound', label: 'Leiser Ton' },
            { id: 'vibrate', label: 'Vibration' },
            { id: 'silent', label: 'Stumm' },
          ].map((opt) => (
            <button
              key={opt.id}
              onClick={() => setSettings({ signal: opt.id })}
              className={
                'rounded-full border px-3.5 py-1.5 text-xs ' +
                (data.settings.signal === opt.id
                  ? 'border-accent font-semibold text-accent'
                  : 'border-line text-ink-faint')
              }
            >
              {opt.label}
            </button>
          ))}
        </div>
        {!canVibrate && (
          <p className="mt-2 text-[11px] text-ink-faint">Hinweis: iPhone und iPad unterstützen Vibration im Browser nicht — dort ertönt stattdessen der leise Ton.</p>
        )}
      </Section>

      <Section title="Serie & Zählung">
        <label className="flex items-center justify-between gap-3 py-1">
          <span className="text-sm">
            Ein Tag zählt als geschafft mit
            <span className="block text-[11px] text-ink-faint">Streng: alle 6 Schritte · Locker: mindestens 1 Schritt</span>
          </span>
          <span className="flex flex-none overflow-hidden rounded-full border border-line">
            {[
              { id: 'strict', label: 'Alle 6' },
              { id: 'loose', label: 'Mind. 1' },
            ].map((opt) => (
              <button
                key={opt.id}
                onClick={() => setSettings({ streakMode: opt.id })}
                className={
                  'whitespace-nowrap px-3 py-1.5 text-xs ' +
                  (data.settings.streakMode === opt.id ? 'bg-accent font-semibold text-white' : 'bg-surface text-ink-faint')
                }
              >
                {opt.label}
              </button>
            ))}
          </span>
        </label>

        <label className="mt-2 flex items-center justify-between gap-3 py-1">
          <span className="text-sm">
            Beginn der aktuellen Serie
            <span className="block text-[11px] text-ink-faint">Tage ab diesem Datum zählen zur Serie, auch ohne App-Eintrag</span>
          </span>
          <input
            type="date"
            value={data.settings.streakStart ?? ''}
            max={dateKey()}
            onChange={(e) => setSettings({ streakStart: e.target.value || null })}
            className="rounded-lg border border-line bg-bg px-2 py-1.5 text-sm outline-none focus:border-ink-faint"
          />
        </label>

        <label className="mt-2 flex items-center justify-between gap-3 py-1">
          <span className="text-sm">
            Routinen gesamt
            <span className="block text-[11px] text-ink-faint">Setze deinen bisherigen Stand — in der App gezählt: {countedDays}</span>
          </span>
          <NumberField
            value={total}
            min={countedDays}
            max={99999}
            label="Routinen gesamt"
            onCommit={(v) => setSettings({ routinesOffset: v - countedDays })}
          />
        </label>
      </Section>

      <Section title="Affirmationen">
        {data.affirmations.length === 0 && <p className="text-sm text-ink-faint">Noch keine gespeichert.</p>}
        <ul className="flex flex-col gap-2">
          {data.affirmations.map((a, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="flex-1 font-serif text-[15px] leading-relaxed">„{a}“</span>
              <button
                onClick={() => setAffirmations(data.affirmations.filter((_, j) => j !== i))}
                aria-label="Affirmation löschen"
                className="mt-0.5 text-ink-faint"
              >
                ✕
              </button>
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
      </Section>

      <Section title="Daten">
        <p className="mb-3 text-[12px] leading-relaxed text-ink-soft">
          Alle Daten liegen ausschließlich auf diesem Gerät. Sichere sie regelmäßig als Datei — beim Löschen der
          Browser-Daten gehen sie sonst verloren.
        </p>
        <div className="flex flex-wrap gap-2">
          <button onClick={download} className="rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-white">
            Daten exportieren
          </button>
          <button onClick={() => fileRef.current?.click()} className="rounded-xl border border-line bg-surface px-4 py-2 text-sm text-ink-soft">
            Daten importieren
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" onChange={onImportFile} className="hidden" />
        </div>
        {message && (
          <p className={'mt-2.5 text-xs ' + (message.ok ? 'text-ok' : 'text-red-600')}>{message.text}</p>
        )}
        <button onClick={wipe} className="mt-4 text-xs text-red-700 underline underline-offset-2">
          Alle Daten löschen
        </button>
      </Section>

      <p className="pb-2 text-center text-[11px] text-ink-faint">Morgenroutine · S.A.V.E.R.S. · Version 1.0</p>
    </div>
  )
}
