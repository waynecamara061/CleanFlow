import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useBusiness } from '../hooks/useBusiness.js'
import { PageHeader, Segmented, EmptyState } from '../components/ui.jsx'
import { AppointmentForm } from '../components/forms.jsx'
import AppointmentDetails from '../components/AppointmentDetails.jsx'
import {
  addDays, addMonths, addMinutesToTime, formatDateLong, formatTime, monthGrid, monthLabel, startOfWeek,
} from '../lib/dates.js'
import { formatUSD } from '../lib/money.js'
import { CalendarDays } from 'lucide-react'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function Calendar() {
  const { data, clientsById, today } = useBusiness()
  const [view, setView] = useState(() => (window.innerWidth < 720 ? 'day' : 'month'))
  const [cursor, setCursor] = useState(today)
  const [newDate, setNewDate] = useState(null)
  const [selected, setSelected] = useState(null)

  const byDate = useMemo(() => {
    const map = {}
    for (const a of data.appointments) (map[a.date] ??= []).push(a)
    for (const k in map) map[k].sort((a, b) => a.time.localeCompare(b.time))
    return map
  }, [data.appointments])

  const move = (dir) => {
    if (view === 'month') setCursor(addMonths(cursor, dir))
    else if (view === 'week') setCursor(addDays(cursor, dir * 7))
    else setCursor(addDays(cursor, dir))
  }

  const title =
    view === 'month' ? monthLabel(cursor)
      : view === 'week' ? `${formatDateLong(startOfWeek(cursor), { month: 'short', day: 'numeric' })} – ${formatDateLong(addDays(startOfWeek(cursor), 6), { month: 'short', day: 'numeric', year: 'numeric' })}`
        : formatDateLong(cursor, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })

  const chip = (a, full = false) => (
    <button key={a.id} className={`cal-event status-${a.status}`} onClick={(e) => { e.stopPropagation(); setSelected(a.id) }}>
      <span className="cal-time">{formatTime(a.time)}</span>
      <span className="cal-name">{clientsById[a.clientId]?.fullName ?? 'Client'}</span>
      {full && <span className="cal-sub">{a.serviceName} · until {formatTime(addMinutesToTime(a.time, a.duration))} · {formatUSD(a.price)}</span>}
    </button>
  )

  const selectedAppt = selected && data.appointments.find((a) => a.id === selected)

  return (
    <>
      <PageHeader title="Calendar"
        actions={<button className="btn btn-primary" onClick={() => setNewDate(cursor)}><Plus size={16} /> New appointment</button>} />

      <div className="cal-toolbar">
        <div className="btn-row">
          <button className="icon-btn" onClick={() => move(-1)} aria-label="Previous"><ChevronLeft size={18} /></button>
          <button className="btn btn-ghost btn-sm" onClick={() => setCursor(today)}>Today</button>
          <button className="icon-btn" onClick={() => move(1)} aria-label="Next"><ChevronRight size={18} /></button>
          <h2 className="cal-title">{title}</h2>
        </div>
        <Segmented label="Calendar view" value={view} onChange={setView}
          options={[{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }]} />
      </div>

      {view === 'month' && (
        <div className="card card-flush cal-month">
          {WEEKDAYS.map((d) => <div key={d} className="cal-weekday">{d}</div>)}
          {monthGrid(cursor).map((d) => {
            const items = byDate[d] ?? []
            const outside = d.slice(0, 7) !== cursor.slice(0, 7)
            return (
              <div key={d} className={`cal-cell ${outside ? 'outside' : ''} ${d === today ? 'today' : ''}`}
                role="button" tabIndex={0} aria-label={`${formatDateLong(d)}: ${items.length} appointments. Press to add.`}
                onClick={() => setNewDate(d)} onKeyDown={(e) => e.key === 'Enter' && setNewDate(d)}>
                <button className="cal-daynum" onClick={(e) => { e.stopPropagation(); setCursor(d); setView('day') }}>{Number(d.slice(8))}</button>
                <div className="cal-events">
                  {items.slice(0, 3).map((a) => chip(a))}
                  {items.length > 3 && (
                    <button className="cal-more" onClick={(e) => { e.stopPropagation(); setCursor(d); setView('day') }}>+{items.length - 3} more</button>
                  )}
                </div>
                {items.length > 0 && <span className="cal-dots">{items.slice(0, 4).map((a) => <i key={a.id} className={`dot status-${a.status}`} />)}</span>}
              </div>
            )
          })}
        </div>
      )}

      {view === 'week' && (
        <div className="cal-week">
          {Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(cursor), i)).map((d) => (
            <div key={d} className={`card cal-week-day ${d === today ? 'today' : ''}`}>
              <div className="cal-week-head">
                <button className="link-btn" onClick={() => { setCursor(d); setView('day') }}>
                  <span>{formatDateLong(d, { weekday: 'short' })}</span> <strong>{Number(d.slice(8))}</strong>
                </button>
                <button className="icon-btn" onClick={() => setNewDate(d)} aria-label={`Add appointment on ${formatDateLong(d)}`}><Plus size={16} /></button>
              </div>
              {(byDate[d] ?? []).map((a) => chip(a))}
              {!(byDate[d] ?? []).length && <span className="muted small">Free</span>}
            </div>
          ))}
        </div>
      )}

      {view === 'day' && (
        <div className="card">
          {(byDate[cursor] ?? []).length === 0 ? (
            <EmptyState icon={CalendarDays} title="No appointments this day"
              action={<button className="btn btn-primary btn-sm" onClick={() => setNewDate(cursor)}><Plus size={16} /> Add appointment</button>} />
          ) : (
            <div className="cal-day">{byDate[cursor].map((a) => chip(a, true))}</div>
          )}
        </div>
      )}

      <div className="legend">
        <span><i className="dot status-scheduled" /> Scheduled</span>
        <span><i className="dot status-completed" /> Completed</span>
        <span><i className="dot status-cancelled" /> Cancelled</span>
        <span><i className="dot status-no_show" /> No-show</span>
      </div>

      {newDate && <AppointmentForm open prefill={{ date: newDate }} onClose={() => setNewDate(null)} />}
      {selectedAppt && <AppointmentDetails appointment={selectedAppt} onClose={() => setSelected(null)} />}
    </>
  )
}
