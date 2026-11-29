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
import { translate as t } from '../i18n/lang.js'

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
      <PageHeader title={t('nav.appointments')} subtitle={t('appt.subtitle')}
        actions={<button className="btn btn-primary" onClick={() => setParams({ new: '1' })}><Plus size={16} /> {t('appt.new')}</button>} />

      <div className="toolbar toolbar-wrap">
        <div className="search">
          <Search size={16} />
          <input placeholder={t('appt.search')} value={filters.q} onChange={set('q')} aria-label={t('appt.search')} />
        </div>
        <select value={filters.range} onChange={set('range')} aria-label={t('common.dateRange')}>
          <option value="upcoming">{t('appt.range.upcoming')}</option>
          <option value="past">{t('appt.range.past')}</option>
          <option value="all">{t('appt.range.all')}</option>
          <option value="custom">{t('common.customRange')}</option>
        </select>
        {filters.range === 'custom' && (
          <>
            <input type="date" value={filters.from} onChange={set('from')} aria-label={t('common.from')} />
            <input type="date" value={filters.to} onChange={set('to')} aria-label={t('common.to')} />
          </>
        )}
        <select value={filters.status} onChange={set('status')} aria-label={t('field.status')}>
          <option value="all">{t('common.allStatuses')}</option>
          {APPOINTMENT_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <select value={filters.client} onChange={set('client')} aria-label={t('field.client')}>
          <option value="all">{t('appt.allClients')}</option>
          {activeClients.map((c) => <option key={c.id} value={c.id}>{c.fullName}</option>)}
        </select>
      </div>

      {rows.length === 0 ? (
        <div className="card">
          <EmptyState icon={CalendarClock}
            title={data.appointments.length ? t('appt.noMatch') : t('appt.emptyTitle')}
            text={data.appointments.length ? t('appt.noMatchText') : t('appt.emptyText')}
            action={!data.appointments.length && <button className="btn btn-primary" onClick={() => setParams({ new: '1' })}><Plus size={16} /> {t('dash.bookAppt')}</button>} />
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
                    <strong>{clientsById[a.clientId]?.fullName ?? '—'}</strong>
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
              <button className="btn btn-ghost btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>{t('common.previous')}</button>
              <span className="muted">{t('common.pageOf', { page, pages })}</span>
              <button className="btn btn-ghost btn-sm" disabled={page === pages} onClick={() => setPage(page + 1)}>{t('common.next')}</button>
            </div>
          )}
        </div>
      )}

      {creating && <AppointmentForm open onClose={() => setParams({})} />}
      {selectedAppt && <AppointmentDetails appointment={selectedAppt} onClose={() => setSelected(null)} />}
    </>
  )
}
