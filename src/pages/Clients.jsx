import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Users, Plus, Search, Phone, Mail, MapPin, Pencil, Archive, RotateCcw, ArrowLeft, CalendarClock } from 'lucide-react'
import { useBusiness } from '../hooks/useBusiness.js'
import { useToast } from '../context/ToastContext.jsx'
import { ConfirmDialog, EmptyState, PageHeader, Segmented, StatusBadge } from '../components/ui.jsx'
import { AppointmentForm, ClientForm } from '../components/forms.jsx'
import { formatDate, formatTime } from '../lib/dates.js'
import { formatUSD } from '../lib/money.js'
import { initials } from '../lib/format.js'
import { translate as t } from '../i18n/lang.js'

const PAGE_SIZE = 20

export function Clients() {
  const { data } = useBusiness()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [view, setView] = useState('active')
  const [page, setPage] = useState(1)
  const [modal, setModal] = useState(false)

  const rows = useMemo(() => {
    const stats = {}
    for (const a of data.appointments) {
      const s = (stats[a.clientId] ??= { count: 0, last: null })
      s.count++
      if (a.status === 'completed' && (!s.last || a.date > s.last)) s.last = a.date
    }
    const q = query.trim().toLowerCase()
    return data.clients
      .filter((c) => (view === 'active' ? !c.deletedAt : c.deletedAt))
      .filter((c) => !q || [c.fullName, c.email, c.phone, c.address].some((v) => v?.toLowerCase().includes(q)))
      .map((c) => ({ ...c, ...(stats[c.id] ?? { count: 0, last: null }) }))
      .sort((a, b) => a.fullName.localeCompare(b.fullName))
  }, [data.clients, data.appointments, query, view])

  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const visible = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  return (
    <>
      <PageHeader title={t('nav.clients')} subtitle={t('client.activeCount', { n: data.clients.filter((c) => !c.deletedAt).length })}
        actions={<button className="btn btn-primary" onClick={() => setModal(true)}><Plus size={16} /> {t('client.new')}</button>} />

      <div className="toolbar">
        <div className="search">
          <Search size={16} />
          <input placeholder={t('client.search')} value={query} onChange={(e) => { setQuery(e.target.value); setPage(1) }} aria-label={t('client.search')} />
        </div>
        <Segmented label={t('client.view')} value={view} onChange={(v) => { setView(v); setPage(1) }}
          options={[{ value: 'active', label: t('client.active') }, { value: 'archived', label: t('client.archived') }]} />
      </div>

      {rows.length === 0 ? (
        <div className="card">
          {query || view === 'archived' ? (
            <EmptyState icon={Search} title={t('client.noneFound')} text={view === 'archived' ? t('client.archivedEmpty') : t('common.tryAnotherSearch')} />
          ) : (
            <EmptyState icon={Users} title={t('client.emptyTitle')} text={t('client.emptyText')}
              action={<button className="btn btn-primary" onClick={() => setModal(true)}><Plus size={16} /> {t('dash.qa.client')}</button>} />
          )}
        </div>
      ) : (
        <div className="card card-flush">
          <table className="table">
            <thead>
              <tr><th>{t('field.client')}</th><th className="hide-mobile">{t('field.phone')}</th><th className="hide-tablet">{t('field.address')}</th><th>{t('nav.appointments')}</th><th className="hide-mobile">{t('client.lastService')}</th></tr>
            </thead>
            <tbody>
              {visible.map((c) => (
                <tr key={c.id} className="row-link" onClick={() => navigate(`/app/clients/${c.id}`)}>
                  <td>
                    <Link to={`/app/clients/${c.id}`} className="client-cell" onClick={(e) => e.stopPropagation()}>
                      <span className="avatar">{initials(c.fullName)}</span>
                      <span><strong>{c.fullName}</strong><small className="muted">{c.email}</small></span>
                    </Link>
                  </td>
                  <td className="hide-mobile">{c.phone || '—'}</td>
                  <td className="hide-tablet truncate">{c.address || '—'}</td>
                  <td>{c.count}</td>
                  <td className="hide-mobile">{c.last ? formatDate(c.last) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {pages > 1 && (
            <div className="pager">
              <button className="btn btn-ghost btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>{t('common.previous')}</button>
              <span className="muted">{t('common.pageOf', { page, pages })}</span>
              <button className="btn btn-ghost btn-sm" disabled={page === pages} onClick={() => setPage(page + 1)}>{t('common.next')}</button>
            </div>
          )}
        </div>
      )}

      {modal && <ClientForm open onClose={() => setModal(false)} onSaved={(c) => navigate(`/app/clients/${c.id}`)} />}
    </>
  )
}

export function ClientDetail() {
  const { id } = useParams()
  const { data, actions } = useBusiness()
  const toast = useToast()
  const [modal, setModal] = useState(null)
  const client = data.clients.find((c) => c.id === id)

  const history = useMemo(
    () => data.appointments.filter((a) => a.clientId === id).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)),
    [data.appointments, id],
  )

  if (!client) {
    return <EmptyState icon={Users} title={t('client.notFound')} text={t('client.notFoundText')}
      action={<Link className="btn btn-ghost" to="/app/clients">{t('client.back')}</Link>} />
  }

  const completed = history.filter((a) => a.status === 'completed')
  const revenue = completed.reduce((acc, a) => acc + a.price, 0)

  return (
    <>
      <Link to="/app/clients" className="back-link"><ArrowLeft size={16} /> {t('nav.clients')}</Link>
      <PageHeader
        title={client.fullName}
        subtitle={client.deletedAt ? t('client.archivedClient') : t('client.since', { date: formatDate(client.createdAt.slice(0, 10)) })}
        actions={client.deletedAt ? (
          <button className="btn btn-primary" onClick={() => { actions.update('clients', id, { deletedAt: null }, ['activity.clientRestored', { name: client.fullName }]); toast(t('client.toast.restored')) }}>
            <RotateCcw size={16} /> {t('client.restore')}
          </button>
        ) : (
          <>
            <button className="btn btn-ghost" onClick={() => setModal('archive')}><Archive size={16} /> {t('client.archive')}</button>
            <button className="btn btn-ghost" onClick={() => setModal('edit')}><Pencil size={16} /> {t('common.edit')}</button>
            <button className="btn btn-primary" onClick={() => setModal('appt')}><Plus size={16} /> {t('client.book')}</button>
          </>
        )}
      />

      <div className="grid-detail">
        <section className="card">
          <h2>{t('client.contact')}</h2>
          <ul className="info-list">
            <li><Phone size={16} /> {client.phone ? <a href={`tel:${client.phone.replace(/\D/g, '')}`}>{client.phone}</a> : <span className="muted">{t('client.noPhone')}</span>}</li>
            <li><Mail size={16} /> {client.email ? <a href={`mailto:${client.email}`}>{client.email}</a> : <span className="muted">{t('client.noEmail')}</span>}</li>
            <li><MapPin size={16} /> {client.address || <span className="muted">{t('client.noAddress')}</span>}</li>
          </ul>
          <h3>{t('field.notes')}</h3>
          <p className={client.notes ? 'pre-wrap' : 'muted'}>{client.notes || t('client.noNotes')}</p>
          <div className="mini-stats">
            <div><span className="muted">{t('nav.appointments')}</span><strong>{history.length}</strong></div>
            <div><span className="muted">{t('status.completed')}</span><strong>{completed.length}</strong></div>
            <div><span className="muted">{t('fin.revenue')}</span><strong>{formatUSD(revenue)}</strong></div>
          </div>
        </section>

        <section className="card">
          <h2>{t('client.history')}</h2>
          {history.length === 0 ? (
            <EmptyState icon={CalendarClock} title={t('appt.emptyTitle')} text={t('client.historyEmpty')} />
          ) : (
            <ul className="list">
              {history.map((a) => (
                <li key={a.id} className="list-row">
                  <div className="list-main">
                    <strong>{a.serviceName}</strong>
                    <span className="muted">{formatDate(a.date)} · {formatTime(a.time)}</span>
                  </div>
                  <StatusBadge status={a.status} />
                  <span className="money">{formatUSD(a.price)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {modal === 'edit' && <ClientForm open client={client} onClose={() => setModal(null)} />}
      {modal === 'appt' && <AppointmentForm open prefill={{ clientId: id }} onClose={() => setModal(null)} />}
      <ConfirmDialog open={modal === 'archive'} title={t('client.archiveTitle')} confirmLabel={t('client.archive')}
        message={t('client.archiveMsg')}
        onCancel={() => setModal(null)}
        onConfirm={() => { actions.update('clients', id, { deletedAt: new Date().toISOString() }, ['activity.clientArchived', { name: client.fullName }]); toast(t('client.toast.archived')); setModal(null) }} />
    </>
  )
}
