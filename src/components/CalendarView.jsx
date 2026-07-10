import MonthCalendar from './MonthCalendar.jsx'

export default function CalendarView({ api }) {
  return (
    <div className="mx-auto flex max-w-md flex-col gap-4">
      <button onClick={() => api.go({ name: 'dashboard' })} className="self-start text-sm text-ink-soft">
        ‹ Zurück
      </button>
      <MonthCalendar api={api} />
    </div>
  )
}
