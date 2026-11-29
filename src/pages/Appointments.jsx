import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CalendarClock, Plus, Search } from 'lucide-react'
import { useBusiness } from '../hooks/useBusiness.js'
import { EmptyState, PageHeader, StatusBadge } from '../components/ui.jsx'
import { AppointmentForm } from '../components/forms.jsx'
import AppointmentDetails, { StatusActions } from '../components/AppointmentDetails.jsx'
import { APPOINTMENT_STATUSES } from '../lib/constants.js'
import { formatDate, formatDateLong, formatTime } from '../lib/dates.js'
import { formatUSD } from '../lib/money.js'

const PAGE_SIZE = 25

export default function Appointments() {
  const { data, clientsById, activeClients, today } = useBusiness()
  const [params, setParams] = useSearchParams()
  const [filters, setFilters] = useState({ q: '', status: 'all', client: 'all', range: 'upcoming', from: '', to: '' })
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState(null)
  const creating = params.get('new') === '1'
  const set = (k) => (e) => { setFilters((f) => ({ ...f, [k]: e.target.value })); setPage(1) }

  const rows = useMemo(() => {
    const q = filters.q.trim().toLowerCase()
    const list = data.appointments.filter((a) => {
      if (filters.status !== 'all' && a.status !== filters.status) return false
      if (filters.client !== 'all' && a.clientId !== filters.client) return false
      if (filters.range === 'upcoming' && a.date < today) return false
      if (filters.range === 'past' && a.date >= today) return false
      if (filters.range === 'custom') {
        if (filters.from && a.date < filters.from) return false
        if (filters.to && a.date > filters.to) return false
      }
      if (q) {
        const hay = `${clientsById[a.clientId]?.fullName ?? ''} ${a.serviceName} ${a.notes}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
    const dir = filters.range === 'upcoming' ? 1 : -1
    return list.sort((a, b) => dir * (a.date + a.time).localeCompare(b.date + b.time))
  }, [data.appointments, filters, today, clientsById])

  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const visible = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const selectedAppt = selected && data.appointments.find((a) => a.id === selected)

  return (
    <>
      <PageHeader title="Appointments" subtitle="Book, track and update your cleanings."
        actions={<button className="btn btn-primary" onClick={() => setParams({ new: '1' })}><Plus size={16} /> New appointment</button>} />

      <div className="toolbar toolbar-wrap">
        <div className="search">
          <Search size={16} />
          <input placeholder="Search client, service or notes" value={filters.q} onChange={set('q')} aria-label="Search appointments" />
        </div>
        <select value={filters.range} onChange={set('range')} aria-label="Date range">
          <option value="upcoming">Upcoming</option>
          <option value="past">Past</option>
          <option value="all">All dates</option>
          <option value="custom">Custom range</option>
        </select>
        {filters.range === 'custom' && (
          <>
            <input type="date" value={filters.from} onChange={set('from')} aria-label="From date" />
            <input type="date" value={filters.to} onChange={set('to')} aria-label="To date" />
          </>
        )}
        <select value={filters.status} onChange={set('status')} aria-label="Status">
          <option value="all">All statuses</option>
          {APPOINTMENT_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <select value={filters.client} onChange={set('client')} aria-label="Client">
          <option value="all">All clients</option>
          {activeClients.map((c) => <option key={c.id} value={c.id}>{c.fullName}</option>)}
        </select>
      </div>

      {rows.length === 0 ? (
        <div className="card">
          <EmptyState icon={CalendarClock}
            title={data.appointments.length ? 'No appointments match these filters' : 'No appointments yet'}
            text={data.appointments.length ? 'Try changing the date range or status.' : 'Book your first cleaning to get started.'}
            action={!data.appointments.length && <button className="btn btn-primary" onClick={() => setParams({ new: '1' })}><Plus size={16} /> Book appointment</button>} />
        </div>
      ) : (
        <div className="card card-flush">
          <ul className="appt-list">
            {visible.map((a) => (
              <li key={a.id} className={`appt-row status-${a.status}`}>
                <button className="appt-main" onClick={() => setSelected(a.id)}>
                  <div className="date-chip">
                    <span>{formatDateLong(a.date, { month: 'short' })}</span>
                    <strong>{a.date.slice(8)}</strong>
                  </div>
                  <div className="list-main">
                    <strong>{clientsById[a.clientId]?.fullName ?? 'Unknown client'}</strong>
                    <span className="muted">{formatDate(a.date)} · {formatTime(a.time)} · {a.serviceName}</span>
                  </div>
                </button>
                <StatusBadge status={a.status} />
                <span className="money">{formatUSD(a.price)}</span>
                <div className="btn-row appt-actions"><StatusActions appointment={a} /></div>
              </li>
            ))}
          </ul>
          {pages > 1 && (
            <div className="pager">
              <button className="btn btn-ghost btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
              <span className="muted">Page {page} of {pages}</span>
              <button className="btn btn-ghost btn-sm" disabled={page === pages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          )}
        </div>
      )}

      {creating && <AppointmentForm open onClose={() => setParams({})} />}
      {selectedAppt && <AppointmentDetails appointment={selectedAppt} onClose={() => setSelected(null)} />}
    </>
  )
}
