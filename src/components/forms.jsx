import { useState } from 'react'
import { Modal, Field } from './ui.jsx'
import { useBusiness } from '../hooks/useBusiness.js'
import { useToast } from '../context/ToastContext.jsx'
import { formatPhone, isValidEmail, isValidPhone } from '../lib/format.js'
import { centsToInput, toCents } from '../lib/money.js'
import { isValidISODate } from '../lib/dates.js'
import { APPOINTMENT_STATUSES, EXPENSE_CATEGORIES, SERVICE_TYPES, serviceLabel } from '../lib/constants.js'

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
    if (form.fullName.trim().length < 2) errs.fullName = 'Enter the client’s full name.'
    if (form.phone && !isValidPhone(form.phone)) errs.phone = 'Enter a 10-digit US phone number.'
    if (form.email && !isValidEmail(form.email)) errs.email = 'Enter a valid email address.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    const payload = { ...form, fullName: form.fullName.trim(), email: form.email.trim() }
    let saved
    if (client) {
      actions.update('clients', client.id, payload, `Client “${payload.fullName}” updated`)
      saved = { ...client, ...payload }
      toast('Client updated')
    } else {
      saved = actions.create('clients', payload, `New client “${payload.fullName}” added`)
      toast('Client added')
    }
    onSaved?.(saved)
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={client ? 'Edit client' : 'New client'}
      footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" form="client-form">Save client</button></>}>
      <form id="client-form" className="form-grid" onSubmit={submit} noValidate>
        <Field label="Full name" error={errors.fullName} full>
          <input value={form.fullName} onChange={set('fullName')} autoComplete="off" placeholder="Jane Smith" />
        </Field>
        <Field label="Phone" error={errors.phone}>
          <input value={form.phone} onChange={set('phone')} inputMode="tel" placeholder="(555) 123-4567" />
        </Field>
        <Field label="Email" error={errors.email}>
          <input value={form.email} onChange={set('email')} type="email" placeholder="jane@email.com" />
        </Field>
        <Field label="Address" full>
          <input value={form.address} onChange={set('address')} placeholder="123 Main St, Austin, TX 78701" />
        </Field>
        <Field label="Notes" hint="Pets, access codes, preferences…" full>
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
    if (!form.clientId) errs.clientId = 'Choose a client.'
    if (!isValidISODate(form.date)) errs.date = 'Enter a valid date.'
    if (!/^\d{2}:\d{2}$/.test(form.time)) errs.time = 'Enter a valid start time.'
    if (!Number.isInteger(duration) || duration < 15 || duration > 720) errs.duration = 'Between 15 and 720 minutes.'
    if (price == null) errs.price = 'Enter a valid amount, like 150 or 150.00.'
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
    const who = clientsById[form.clientId]?.fullName ?? 'client'
    let saved
    if (appointment) {
      actions.update('appointments', appointment.id, payload, `Appointment with ${who} updated`)
      saved = { ...appointment, ...payload }
      toast('Appointment updated')
    } else {
      saved = actions.create('appointments', payload, `Appointment booked with ${who}`)
      toast('Appointment booked')
    }
    onSaved?.(saved)
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={appointment ? 'Edit appointment' : 'New appointment'} size="lg"
      footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" form="appt-form">Save appointment</button></>}>
      {activeClients.length === 0 && !appointment ? (
        <p className="muted">Add a client first — every appointment belongs to a client.</p>
      ) : (
        <form id="appt-form" className="form-grid" onSubmit={submit} noValidate>
          <Field label="Client" error={errors.clientId} full>
            <select value={form.clientId} onChange={set('clientId')}>
              <option value="">Select a client…</option>
              {clientOptions.map((c) => (
                <option key={c.id} value={c.id}>{c.fullName}{c.deletedAt ? ' (archived)' : ''}</option>
              ))}
            </select>
          </Field>
          <Field label="Service type">
            <select value={form.serviceType} onChange={set('serviceType')}>
              {SERVICE_TYPES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </Field>
          <Field label="Service name" hint="Optional — e.g. “Biweekly clean”">
            <input value={form.serviceName} onChange={set('serviceName')} placeholder={serviceLabel(form.serviceType)} />
          </Field>
          <Field label="Date" error={errors.date}>
            <input type="date" value={form.date} onChange={set('date')} />
          </Field>
          <Field label="Start time" error={errors.time}>
            <input type="time" value={form.time} onChange={set('time')} step={900} />
          </Field>
          <Field label="Duration (minutes)" error={errors.duration}>
            <input type="number" min={15} max={720} step={15} value={form.duration} onChange={set('duration')} />
          </Field>
          <Field label="Price (USD)" error={errors.price}>
            <div className="input-prefix"><span>$</span><input inputMode="decimal" value={form.price} onChange={set('price')} placeholder="150.00" /></div>
          </Field>
          {appointment && (
            <Field label="Status">
              <select value={form.status} onChange={set('status')}>
                {APPOINTMENT_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </Field>
          )}
          <Field label="Notes" full>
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
    if (!form.description.trim()) errs.description = 'Add a short description.'
    if (amount == null || amount <= 0) errs.amount = 'Enter an amount greater than $0.'
    if (!isValidISODate(form.date)) errs.date = 'Enter a valid date.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    const payload = { ...form, description: form.description.trim(), amount }
    if (expense) {
      actions.update('expenses', expense.id, payload)
      toast('Expense updated')
    } else {
      actions.create('expenses', payload, `Expense recorded: ${payload.description}`)
      toast('Expense recorded')
    }
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={expense ? 'Edit expense' : 'New expense'}
      footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" form="expense-form">Save expense</button></>}>
      <form id="expense-form" className="form-grid" onSubmit={submit} noValidate>
        <Field label="Description" error={errors.description} full>
          <input value={form.description} onChange={set('description')} placeholder="Supplies at Costco" />
        </Field>
        <Field label="Category">
          <select value={form.category} onChange={set('category')}>
            {EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Amount (USD)" error={errors.amount}>
          <div className="input-prefix"><span>$</span><input inputMode="decimal" value={form.amount} onChange={set('amount')} placeholder="0.00" /></div>
        </Field>
        <Field label="Date" error={errors.date}>
          <input type="date" value={form.date} onChange={set('date')} />
        </Field>
        <Field label="Notes" full>
          <textarea rows={2} value={form.notes} onChange={set('notes')} />
        </Field>
      </form>
    </Modal>
  )
}
