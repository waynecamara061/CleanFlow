import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, XCircle, UserX, Pencil, Trash2, RotateCcw } from 'lucide-react'
import { Modal, ConfirmDialog, StatusBadge } from './ui.jsx'
import { AppointmentForm } from './forms.jsx'
import { useBusiness } from '../hooks/useBusiness.js'
import { useToast } from '../context/ToastContext.jsx'
import { addMinutesToTime, formatDateLong, formatDuration, formatTime } from '../lib/dates.js'
import { formatUSD } from '../lib/money.js'
import { serviceLabel } from '../lib/constants.js'
import { translate as t } from '../i18n/lang.js'

/** Status change helper shared by list and calendar. */
export function useAppointmentActions() {
  const { actions, clientsById } = useBusiness()
  const toast = useToast()
  return {
    setStatus(a, status) {
      const name = clientsById[a.clientId]?.fullName ?? '—'
      actions.update('appointments', a.id, { status }, ['activity.apptStatus', { name, status }])
      toast(t('appt.toast.marked', { status: t(`status.${status}`).toLowerCase() }))
    },
    remove(a) {
      actions.remove('appointments', a.id, ['activity.apptDeleted'])
      toast(t('appt.toast.deleted'))
    },
  }
}

export function StatusActions({ appointment: a, onDone }) {
  const { setStatus } = useAppointmentActions()
  const go = (s) => { setStatus(a, s); onDone?.() }
  if (a.status !== 'scheduled') {
    return <button className="btn btn-ghost btn-sm" onClick={() => go('scheduled')}><RotateCcw size={15} /> {t('appt.reopen')}</button>
  }
  return (
    <>
      <button className="btn btn-primary btn-sm" onClick={() => go('completed')}><CheckCircle2 size={15} /> {t('appt.complete')}</button>
      <button className="btn btn-ghost btn-sm" onClick={() => go('no_show')}><UserX size={15} /> {t('status.no_show')}</button>
      <button className="btn btn-ghost btn-sm" onClick={() => go('cancelled')}><XCircle size={15} /> {t('appt.cancel')}</button>
    </>
  )
}

export default function AppointmentDetails({ appointment, onClose }) {
  const { clientsById } = useBusiness()
  const { remove } = useAppointmentActions()
  const [mode, setMode] = useState('view')
  if (!appointment) return null
  const a = appointment
  const client = clientsById[a.clientId]

  if (mode === 'edit') return <AppointmentForm open appointment={a} onClose={onClose} />

  return (
    <>
      <Modal open={mode === 'view'} onClose={onClose} title={a.serviceName}
        footer={
          <div className="modal-foot-split">
            <div className="btn-row">
              <button className="icon-btn" onClick={() => setMode('delete')} aria-label={t('appt.delete')}><Trash2 size={18} /></button>
              <button className="btn btn-ghost btn-sm" onClick={() => setMode('edit')}><Pencil size={15} /> {t('common.edit')}</button>
            </div>
            <div className="btn-row"><StatusActions appointment={a} onDone={onClose} /></div>
          </div>
        }>
        <dl className="details">
          <dt>{t('field.status')}</dt><dd><StatusBadge status={a.status} /></dd>
          <dt>{t('field.client')}</dt><dd>{client ? <Link to={`/app/clients/${client.id}`} onClick={onClose}>{client.fullName}</Link> : '—'}</dd>
          <dt>{t('appt.when')}</dt><dd>{formatDateLong(a.date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}<br />{formatTime(a.time)} – {formatTime(addMinutesToTime(a.time, a.duration))} ({formatDuration(a.duration)})</dd>
          <dt>{t('appt.service')}</dt><dd>{serviceLabel(a.serviceType)}</dd>
          <dt>{t('appt.price')}</dt><dd className="money">{formatUSD(a.price)}</dd>
          {client?.address && <><dt>{t('field.address')}</dt><dd>{client.address}</dd></>}
          {a.notes && <><dt>{t('field.notes')}</dt><dd className="pre-wrap">{a.notes}</dd></>}
        </dl>
      </Modal>
      <ConfirmDialog open={mode === 'delete'} title={t('appt.deleteTitle')}
        message={t('appt.deleteMsg')}
        onCancel={() => setMode('view')} onConfirm={() => { remove(a); onClose() }} />
    </>
  )
}
