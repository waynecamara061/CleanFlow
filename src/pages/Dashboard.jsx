import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Users, CalendarClock, CheckCircle2, DollarSign, FileText, Plus, Calculator, Wallet, Check, Sparkles, Clock, Activity,
} from 'lucide-react'
import { useBusiness } from '../hooks/useBusiness.js'
import { useToast } from '../context/ToastContext.jsx'
import { EmptyState, PageHeader, StatCard, StatusBadge } from '../components/ui.jsx'
import { AppointmentForm, ClientForm } from '../components/forms.jsx'
import { formatUSD } from '../lib/money.js'
import { endOfMonth, formatDateLong, formatTime, startOfMonth } from '../lib/dates.js'
import { monthlySeries, revenueCents } from '../lib/finance.js'
import RevenueChart from '../components/RevenueChart.jsx'

const timeAgo = (iso) => {
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  return `${Math.floor(s / 86400)}d ago`
}

export default function Dashboard() {
  const { data, actions, today, clientsById, activeClients } = useBusiness()
  const toast = useToast()
  const navigate = useNavigate()
  const [modal, setModal] = useState(null)

  const stats = useMemo(() => {
    const monthFrom = startOfMonth(today)
    const monthTo = endOfMonth(today)
    const upcoming = data.appointments
      .filter((a) => a.status === 'scheduled' && a.date >= today)
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    const completedMonth = data.appointments.filter((a) => a.status === 'completed' && a.date >= monthFrom && a.date <= monthTo)
    return {
      upcoming,
      completedMonth: completedMonth.length,
      revenueMonth: revenueCents(data.appointments, monthFrom, monthTo),
      pendingQuotes: data.quotes.filter((q) => q.status === 'draft' || q.status === 'sent').length,
      series: monthlySeries(data.appointments, data.expenses, today, 6),
    }
  }, [data.appointments, data.expenses, data.quotes, today])

  const checklist = [
    { label: 'Set up your business', done: Boolean(data.business) },
    { label: 'Add your first client', done: data.clients.length > 0, action: () => setModal('client') },
    { label: 'Book your first appointment', done: data.appointments.length > 0, action: () => setModal('appt') },
    { label: 'Review your cleaning prices', done: Boolean(data.pricingReviewed), action: () => navigate('/app/settings?tab=pricing') },
    { label: 'Create your first quote', done: data.quotes.length > 0, action: () => navigate('/app/quotes') },
  ]
  const doneCount = checklist.filter((c) => c.done).length
  const isNew = data.clients.length === 0 && data.appointments.length === 0

  const firstName = (data.profile.fullName || '').split(' ')[0]

  return (
    <>
      <PageHeader
        title={firstName ? `Hi, ${firstName}` : 'Dashboard'}
        subtitle={formatDateLong(today, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
        actions={
          <>
            <button className="btn btn-ghost" onClick={() => setModal('client')}><Plus size={16} /> Client</button>
            <button className="btn btn-primary" onClick={() => setModal('appt')}><Plus size={16} /> Appointment</button>
          </>
        }
      />

      {doneCount < checklist.length && (
        <section className="card getting-started">
          <div className="gs-head">
            <div>
              <h2><Sparkles size={18} /> Getting started</h2>
              <p className="muted">{doneCount} of {checklist.length} done</p>
            </div>
            {isNew && (
              <button className="btn btn-ghost btn-sm" onClick={() => { actions.loadSampleData(); toast('Sample data loaded — remove it anytime in Settings') }}>
                Load sample data
              </button>
            )}
          </div>
          <div className="progress"><span style={{ width: `${(doneCount / checklist.length) * 100}%` }} /></div>
          <ul className="checklist">
            {checklist.map((c) => (
              <li key={c.label} className={c.done ? 'done' : ''}>
                <span className="check-dot">{c.done && <Check size={14} />}</span>
                {c.done || !c.action ? <span>{c.label}</span> : <button className="link-btn" onClick={c.action}>{c.label}</button>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="stats-grid">
        <StatCard icon={Users} label="Total clients" value={activeClients.length} />
        <StatCard icon={CalendarClock} label="Upcoming" value={stats.upcoming.length} hint="Scheduled from today" accent="purple" />
        <StatCard icon={CheckCircle2} label="Completed" value={stats.completedMonth} hint="This month" />
        <StatCard icon={DollarSign} label="Revenue" value={formatUSD(stats.revenueMonth)} hint="Completed jobs this month" accent="purple" />
        <StatCard icon={FileText} label="Pending quotes" value={stats.pendingQuotes} hint="Draft or sent" />
      </section>

      <div className="grid-2">
        <section className="card">
          <div className="card-head">
            <h2><Clock size={18} /> Upcoming appointments</h2>
            <Link to="/app/calendar" className="link-sm">Open calendar</Link>
          </div>
          {stats.upcoming.length === 0 ? (
            <EmptyState icon={CalendarClock} title="Nothing scheduled" text="Book an appointment and it will show up here."
              action={<button className="btn btn-primary btn-sm" onClick={() => setModal('appt')}>Book appointment</button>} />
          ) : (
            <ul className="list">
              {stats.upcoming.slice(0, 6).map((a) => (
                <li key={a.id} className="list-row">
                  <div className="date-chip">
                    <span>{formatDateLong(a.date, { month: 'short' })}</span>
                    <strong>{a.date.slice(8)}</strong>
                  </div>
                  <div className="list-main">
                    <strong>{clientsById[a.clientId]?.fullName ?? 'Unknown client'}</strong>
                    <span className="muted">{formatDateLong(a.date, { weekday: 'short' })} · {formatTime(a.time)} · {a.serviceName}</span>
                  </div>
                  <span className="money">{formatUSD(a.price)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <h2><DollarSign size={18} /> Revenue overview</h2>
            <Link to="/app/finances" className="link-sm">Finances</Link>
          </div>
          {stats.series.every((m) => m.revenue === 0 && m.expenses === 0) ? (
            <EmptyState icon={Wallet} title="No revenue yet" text="Revenue appears when you mark appointments as completed." />
          ) : (
            <RevenueChart series={stats.series} />
          )}
        </section>
      </div>

      <div className="grid-2">
        <section className="card">
          <div className="card-head"><h2><Activity size={18} /> Recent activity</h2></div>
          {data.activity.length === 0 ? (
            <p className="muted">Your recent actions will appear here.</p>
          ) : (
            <ul className="activity">
              {data.activity.slice(0, 7).map((a) => (
                <li key={a.id}><span className="activity-dot" /> <span>{a.text}</span> <time className="muted">{timeAgo(a.at)}</time></li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <div className="card-head"><h2>Quick actions</h2></div>
          <div className="quick-actions">
            <button onClick={() => setModal('client')}><Users size={20} /><span>Add client</span></button>
            <button onClick={() => setModal('appt')}><CalendarClock size={20} /><span>Book appointment</span></button>
            <button onClick={() => navigate('/app/quotes')}><Calculator size={20} /><span>New quote</span></button>
            <button onClick={() => navigate('/app/finances?new=1')}><Wallet size={20} /><span>Log expense</span></button>
          </div>
        </section>
      </div>

      {modal === 'client' && <ClientForm open onClose={() => setModal(null)} />}
      {modal === 'appt' && <AppointmentForm open onClose={() => setModal(null)} />}
    </>
  )
}
