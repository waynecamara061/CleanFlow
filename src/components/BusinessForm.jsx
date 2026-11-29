import { useState } from 'react'
import { Field } from './ui.jsx'
import { US_TIMEZONES } from '../lib/dates.js'
import { US_STATES, formatPhone, isValidEmail, isValidPhone, isValidZip } from '../lib/format.js'

const guessTimezone = () => {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
  return US_TIMEZONES.some((t) => t.value === tz) ? tz : 'America/New_York'
}

export default function BusinessForm({ initial = {}, onSubmit, submitLabel = 'Save' }) {
  const [form, setForm] = useState(() => ({
    name: '', email: '', phone: '', address: '', city: '', state: '', zip: '', timezone: guessTimezone(),
    ...initial,
  }))
  const [errors, setErrors] = useState({})
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: k === 'phone' ? formatPhone(e.target.value) : e.target.value }))

  const submit = (e) => {
    e.preventDefault()
    const errs = {}
    if (form.name.trim().length < 2) errs.name = 'Enter your business name.'
    if (!isValidEmail(form.email)) errs.email = 'Enter a valid email address.'
    if (form.phone && !isValidPhone(form.phone)) errs.phone = 'Enter a 10-digit US phone number.'
    if (form.zip && !isValidZip(form.zip)) errs.zip = 'Use a 5-digit ZIP code.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    onSubmit({ ...form, name: form.name.trim(), email: form.email.trim() })
  }

  return (
    <form className="form-grid" onSubmit={submit} noValidate>
      <Field label="Business name" error={errors.name} full>
        <input value={form.name} onChange={set('name')} placeholder="Sparkle Home Cleaning" />
      </Field>
      <Field label="Business email" error={errors.email}>
        <input type="email" value={form.email} onChange={set('email')} />
      </Field>
      <Field label="Phone" error={errors.phone}>
        <input inputMode="tel" value={form.phone} onChange={set('phone')} placeholder="(555) 123-4567" />
      </Field>
      <Field label="Street address" full>
        <input value={form.address} onChange={set('address')} autoComplete="street-address" />
      </Field>
      <Field label="City">
        <input value={form.city} onChange={set('city')} autoComplete="address-level2" />
      </Field>
      <div className="form-pair">
        <Field label="State">
          <select value={form.state} onChange={set('state')}>
            <option value="">—</option>
            {US_STATES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </Field>
        <Field label="ZIP code" error={errors.zip}>
          <input inputMode="numeric" value={form.zip} onChange={set('zip')} maxLength={10} />
        </Field>
      </div>
      <Field label="Timezone" full>
        <select value={form.timezone} onChange={set('timezone')}>
          {US_TIMEZONES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
      </Field>
      <div className="field-full">
        <button className="btn btn-primary">{submitLabel}</button>
      </div>
    </form>
  )
}
