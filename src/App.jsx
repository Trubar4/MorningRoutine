import { useEffect, useMemo, useState } from 'react'
import { loadData, saveData } from './lib/store.js'
import Dashboard from './components/Dashboard.jsx'
import TimerView from './components/TimerView.jsx'
import CalendarView from './components/CalendarView.jsx'
import Settings from './components/Settings.jsx'

export default function App() {
  const [data, setData] = useState(loadData)
  // view: { name: 'dashboard' } | { name: 'timer', stepId, flow } | { name: 'calendar' } | { name: 'settings' }
  const [view, setView] = useState({ name: 'dashboard' })

  useEffect(() => {
    saveData(data)
  }, [data])

  const api = useMemo(
    () => ({
      data,
      setData,
      go: setView,
      // addiert erledigte Sekunden zu einem Schritt des heutigen Tages
      recordStep(dayKey, stepId, seconds) {
        if (seconds <= 0) return
        setData((prev) => {
          const day = prev.days[dayKey] ?? { steps: {} }
          const steps = { ...day.steps, [stepId]: (day.steps[stepId] ?? 0) + Math.round(seconds) }
          return { ...prev, days: { ...prev.days, [dayKey]: { ...day, steps } } }
        })
      },
      setJournal(dayKey, text) {
        setData((prev) => {
          const journal = { ...prev.journal }
          if (text.trim()) journal[dayKey] = text
          else delete journal[dayKey]
          return { ...prev, journal }
        })
      },
      setAffirmations(list) {
        setData((prev) => ({ ...prev, affirmations: list }))
      },
      setSettings(patch) {
        setData((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }))
      },
    }),
    [data],
  )

  return (
    <div className="mx-auto min-h-dvh max-w-md px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] md:max-w-5xl">
      {view.name === 'dashboard' && <Dashboard api={api} />}
      {view.name === 'timer' && <TimerView key={view.stepId} api={api} stepId={view.stepId} flow={view.flow} />}
      {view.name === 'calendar' && <CalendarView api={api} />}
      {view.name === 'settings' && <Settings api={api} />}
    </div>
  )
}
