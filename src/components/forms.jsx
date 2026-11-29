import { useState } from 'react'
import { Modal, Field } from './ui.jsx'
import { useBusiness } from '../hooks/useBusiness.js'
import { useToast } from '../context/ToastContext.jsx'
import { formatPhone, isValidEmail, isValidPhone } from '../lib/format.js'
import { centsToInput, toCents } from '../lib/money.js'
import { isValidISODate } from '../lib/dates.js'
import { APPOINTMENT_STATUSES, EXPENSE_CATEGORIES, SERVICE_TYPES, categoryLabel, serviceLabel } from '../lib/constants.js'
import { translate as t } from '../i18n/lang.js'

/* ---------------- Client ---------------- */

export function ClientForm({ open, onClose, client, onSaved }) {
  const { actions } = useBusiness()
  const toast = useToast()
  const [form, setForm] = useState(() => ({
    fullName: client?.fullName ?? '',
    phone: client?.phone ?? '',
    email: client?.email ?? '',
    address: client?.address ?? '',
    notes: client?.notes ?? '',
  }))
  const [errors, setErrors] = useState({})
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: k === 'phone' ? formatPhone(e.target.value) : e.target.value }))

  const submit = (e) => {
    e.preventDefault()
    const errs = {}
    if (form.fullName.trim().length < 2) errs.fullName = t('client.err.name')
    if (form.phone && !isValidPhone(form.phone)) errs.phone = t('err.phone')
    if (form.email && !isValidEmail(form.email)) errs.email = t('err.email')
    setErrors(errs)
    if (Object.keys(errs).length) return
    const payload = { ...form, fullName: form.fullName.trim(), email: form.email.trim() }
    let saved
    if (client) {
      actions.update('clients', client.id, payload, ['activity.clientUpdated', { name: payload.fullName }])
      saved = { ...client, ...payload }
      toast(t('client.toast.updated'))
    } else {
      saved = actions.create('clients', payload, ['activity.clientAdded', { name: payload.fullName }])
      toast(t('client.toast.added'))
    }
    onSaved?.(saved)
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={client ? t('client.edit') : t('client.new')}
      footer={<><button className="btn btn-ghost" onClick={onClose}>{t('common.cancel')}</button><button className="btn btn-primary" form="client-form">{t('client.save')}</button></>}>
      <form id="client-form" className="form-grid" onSubmit={submit} noValidate>
        <Field label={t('field.fullName')} error={errors.fullName} full>
          <input value={form.fullName} onChange={set('fullName')} autoComplete="off" placeholder="Jane Smith" />
        </Field>
        <Field label={t('field.phone')} error={errors.phone}>
          <input value={form.phone} onChange={set('phone')} inputMode="tel" placeholder="(555) 123-4567" />
        </Field>
        <Field label={t('field.email')} error={errors.email}>
          <input value={form.email} onChange={set('email')} type="email" placeholder="jane@email.com" />
        </Field>
        <Field label={t('field.address')} full>
          <input value={form.address} onChange={set('address')} placeholder="123 Main St, Austin, TX 78701" />
        </Field>
        <Field label={t('field.notes')} hint={t('client.notesHint')} full>
          <textarea rows={3} value={form.notes} onChange={set('notes')} />
        </Field>
      </form>
    </Modal>
  )
}

/* ---------------- Appointment ---------------- */

export function AppointmentForm({ open, onClose, appointment, prefill = {}, onSaved }) {
  const { actions, activeClients, clientsById, today } = useBusiness()
  const toast = useToast()
  const base = appointment ?? prefill
  const [form, setForm] = useState(() => ({
    clientId: base.clientId ?? '',
    serviceName: base.serviceName ?? '',
    serviceType: base.serviceType ?? 'standard',
    date: base.date ?? today,
    time: base.time ?? '09:00',
    duration: String(base.duration ?? 180),
    price: base.price != null ? centsToInput(base.price) : '',
    status: base.status ?? 'scheduled',
    notes: base.notes ?? '',
  }))
  const [errors, setErrors] = useState({})
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  // Include a soft-deleted client if this appointment already references one.
  const clientOptions = [...activeClients]
  if (form.clientId && clientsById[form.clientId]?.deletedAt) clientOptions.push(clientsById[form.clientId])

  const submit = (e) => {
    e.preventDefault()
    const errs = {}
    const price = toCents(form.price)
    const duration = Number(form.duration)
    if (!form.clientId) errs.clientId = t('appt.err.client')
    if (!isValidISODate(form.date)) errs.date = t('err.date')
    if (!/^\d{2}:\d{2}$/.test(form.time)) errs.time = t('appt.err.time')
    if (!Number.isInteger(duration) || duration < 15 || duration > 720) errs.duration = t('appt.err.duration')
    if (price == null) errs.price = t('err.amount')
    setErrors(errs)
    if (Object.keys(errs).length) return

    const payload = {
      clientId: form.clientId,
      serviceName: form.serviceName.trim() || serviceLabel(form.serviceType),
      serviceType: form.serviceType,
      date: form.date,
      time: form.time,
      duration,
      price,
      status: form.status,
      notes: form.notes,
      ...(prefill.quoteId && !appointment ? { quoteId: prefill.quoteId } : {}),
    }
    const name = clientsById[form.clientId]?.fullName ?? '—'
    let saved
    if (appointment) {
      actions.update('appointments', appointment.id, payload, ['activity.apptUpdated', { name }])
      saved = { ...appointment, ...payload }
      toast(t('appt.toast.updated'))
    } else {
      saved = actions.create('appointments', payload, ['activity.apptBooked', { name }])
      toast(t('appt.toast.booked'))
    }
    onSaved?.(saved)
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={appointment ? t('appt.edit') : t('appt.new')} size="lg"
      footer={<><button className="btn btn-ghost" onClick={onClose}>{t('common.cancel')}</button><button className="btn btn-primary" form="appt-form">{t('appt.save')}</button></>}>
      {activeClients.length === 0 && !appointment ? (
        <p className="muted">{t('appt.needClient')}</p>
      ) : (
        <form id="appt-form" className="form-grid" onSubmit={submit} noValidate>
          <Field label={t('field.client')} error={errors.clientId} full>
            <select value={form.clientId} onChange={set('clientId')}>
              <option value="">{t('appt.selectClient')}</option>
              {clientOptions.map((c) => (
                <option key={c.id} value={c.id}>{c.fullName}{c.deletedAt ? ` (${t('client.archivedTag')})` : ''}</option>
              ))}
            </select>
          </Field>
          <Field label={t('field.serviceType')}>
            <select value={form.serviceType} onChange={set('serviceType')}>
              {SERVICE_TYPES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </Field>
          <Field label={t('field.serviceName')} hint={t('appt.serviceNameHint')}>
            <input value={form.serviceName} onChange={set('serviceName')} placeholder={serviceLabel(form.serviceType)} />
          </Field>
          <Field label={t('field.date')} error={errors.date}>
            <input type="date" value={form.date} onChange={set('date')} />
          </Field>
          <Field label={t('field.startTime')} error={errors.time}>
            <input type="time" value={form.time} onChange={set('time')} step={900} />
          </Field>
          <Field label={t('field.duration')} error={errors.duration}>
            <input type="number" min={15} max={720} step={15} value={form.duration} onChange={set('duration')} />
          </Field>
          <Field label={t('field.price')} error={errors.price}>
            <div className="input-prefix"><span>$</span><input inputMode="decimal" value={form.price} onChange={set('price')} placeholder="150.00" /></div>
          </Field>
          {appointment && (
            <Field label={t('field.status')}>
              <select value={form.status} onChange={set('status')}>
                {APPOINTMENT_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </Field>
          )}
          <Field label={t('field.notes')} full>
            <textarea rows={3} value={form.notes} onChange={set('notes')} />
          </Field>
        </form>
      )}
    </Modal>
  )
}

/* ---------------- Expense ---------------- */

export function ExpenseForm({ open, onClose, expense }) {
  const { actions, today } = useBusiness()
  const toast = useToast()
  const [form, setForm] = useState(() => ({
    description: expense?.description ?? '',
    category: expense?.category ?? EXPENSE_CATEGORIES[0],
    amount: expense ? centsToInput(expense.amount) : '',
    date: expense?.date ?? today,
    notes: expense?.notes ?? '',
  }))
  const [errors, setErrors] = useState({})
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = (e) => {
    e.preventDefault()
    const errs = {}
    const amount = toCents(form.amount)
    if (!form.description.trim()) errs.description = t('expense.err.description')
    if (amount == null || amount <= 0) errs.amount = t('expense.err.amount')
    if (!isValidISODate(form.date)) errs.date = t('err.date')
    setErrors(errs)
    if (Object.keys(errs).length) return
    const payload = { ...form, description: form.description.trim(), amount }
    if (expense) {
      actions.update('expenses', expense.id, payload)
      toast(t('expense.toast.updated'))
    } else {
      actions.create('expenses', payload, ['activity.expenseAdded', { name: payload.description }])
      toast(t('expense.toast.added'))
    }
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={expense ? t('expense.edit') : t('expense.new')}
      footer={<><button className="btn btn-ghost" onClick={onClose}>{t('common.cancel')}</button><button className="btn btn-primary" form="expense-form">{t('expense.save')}</button></>}>
      <form id="expense-form" className="form-grid" onSubmit={submit} noValidate>
        <Field label={t('field.description')} error={errors.description} full>
          <input value={form.description} onChange={set('description')} placeholder={t('expense.descPlaceholder')} />
        </Field>
        <Field label={t('field.category')}>
          <select value={form.category} onChange={set('category')}>
            {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{categoryLabel(c)}</option>)}
          </select>
        </Field>
        <Field label={t('field.amount')} error={errors.amount}>
          <div className="input-prefix"><span>$</span><input inputMode="decimal" value={form.amount} onChange={set('amount')} placeholder="0.00" /></div>
        </Field>
        <Field label={t('field.date')} error={errors.date}>
          <input type="date" value={form.date} onChange={set('date')} />
        </Field>
        <Field label={t('field.notes')} full>
          <textarea rows={2} value={form.notes} onChange={set('notes')} />
        </Field>
      </form>
    </Modal>
  )
}
