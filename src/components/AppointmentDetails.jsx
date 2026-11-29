import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, XCircle, UserX, Pencil, Trash2, RotateCcw } from 'lucide-react'
import { Modal, ConfirmDialog, StatusBadge } from './ui.jsx'
import { AppointmentForm } from './forms.jsx'
import { useBusiness } from '../hooks/useBusiness.js'
import { useToast } from '../context/ToastContext.jsx'
import { addMinutesToTime, formatDateLong, formatDuration, formatTime } from '../lib/dates.js'
import { formatUSD } from '../lib/money.js'
import { serviceLabel, statusLabel } from '../lib/constants.js'

/** Status change helper shared by list and calendar. */
export function useAppointmentActions() {
  const { actions, clientsById } = useBusiness()
  const toast = useToast()
  return {
    setStatus(a, status) {
      const who = clientsById[a.clientId]?.fullName ?? 'client'
      actions.update('appointments', a.id, { status }, `Appointment with ${who} marked ${statusLabel(status).toLowerCase()}`)
      toast(`Marked as ${statusLabel(status).toLowerCase()}`)
    },
    remove(a) {
      actions.remove('appointments', a.id, 'Appointment deleted')
      toast('Appointment deleted')
    },
  }
}

export function StatusActions({ appointment: a, onDone }) {
  const { setStatus } = useAppointmentActions()
  const go = (s) => { setStatus(a, s); onDone?.() }
  if (a.status !== 'scheduled') {
    return <button className="btn btn-ghost btn-sm" onClick={() => go('scheduled')}><RotateCcw size={15} /> Reopen</button>
  }
  return (
    <>
      <button className="btn btn-primary btn-sm" onClick={() => go('completed')}><CheckCircle2 size={15} /> Complete</button>
      <button className="btn btn-ghost btn-sm" onClick={() => go('no_show')}><UserX size={15} /> No-show</button>
      <button className="btn btn-ghost btn-sm" onClick={() => go('cancelled')}><XCircle size={15} /> Cancel</button>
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
              <button className="icon-btn" onClick={() => setMode('delete')} aria-label="Delete appointment"><Trash2 size={18} /></button>
              <button className="btn btn-ghost btn-sm" onClick={() => setMode('edit')}><Pencil size={15} /> Edit</button>
            </div>
            <div className="btn-row"><StatusActions appointment={a} onDone={onClose} /></div>
          </div>
        }>
        <dl className="details">
          <dt>Status</dt><dd><StatusBadge status={a.status} /></dd>
          <dt>Client</dt><dd>{client ? <Link to={`/app/clients/${client.id}`} onClick={onClose}>{client.fullName}</Link> : 'Unknown'}</dd>
          <dt>When</dt><dd>{formatDateLong(a.date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}<br />{formatTime(a.time)} – {formatTime(addMinutesToTime(a.time, a.duration))} ({formatDuration(a.duration)})</dd>
          <dt>Service</dt><dd>{serviceLabel(a.serviceType)}</dd>
          <dt>Price</dt><dd className="money">{formatUSD(a.price)}</dd>
          {client?.address && <><dt>Address</dt><dd>{client.address}</dd></>}
          {a.notes && <><dt>Notes</dt><dd className="pre-wrap">{a.notes}</dd></>}
        </dl>
      </Modal>
      <ConfirmDialog open={mode === 'delete'} title="Delete this appointment?"
        message="This permanently removes the appointment. To keep a record, mark it as cancelled instead."
        onCancel={() => setMode('view')} onConfirm={() => { remove(a); onClose() }} />
    </>
  )
}
