import { useState } from 'react'
import { Field } from './ui.jsx'
import { US_TIMEZONES } from '../lib/dates.js'
import { US_STATES, formatPhone, isValidEmail, isValidPhone, isValidZip } from '../lib/format.js'
import { translate as t } from '../i18n/lang.js'

const guessTimezone = () => {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
  return US_TIMEZONES.some((z) => z.value === tz) ? tz : 'America/New_York'
}

export default function BusinessForm({ initial = {}, onSubmit, submitLabel = t('common.save') }) {
  const [form, setForm] = useState(() => ({
    name: '', email: '', phone: '', address: '', city: '', state: '', zip: '', timezone: guessTimezone(),
    ...initial,
  }))
  const [errors, setErrors] = useState({})
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: k === 'phone' ? formatPhone(e.target.value) : e.target.value }))

  const submit = (e) => {
    e.preventDefault()
    const errs = {}
    if (form.name.trim().length < 2) errs.name = t('biz.err.name')
    if (!isValidEmail(form.email)) errs.email = t('err.email')
    if (form.phone && !isValidPhone(form.phone)) errs.phone = t('err.phone')
    if (form.zip && !isValidZip(form.zip)) errs.zip = t('biz.err.zip')
    setErrors(errs)
    if (Object.keys(errs).length) return
    onSubmit({ ...form, name: form.name.trim(), email: form.email.trim() })
  }

  return (
    <form className="form-grid" onSubmit={submit} noValidate>
      <Field label={t('biz.name')} error={errors.name} full>
        <input value={form.name} onChange={set('name')} placeholder="Sparkle Home Cleaning" />
      </Field>
      <Field label={t('biz.email')} error={errors.email}>
        <input type="email" value={form.email} onChange={set('email')} />
      </Field>
      <Field label={t('field.phone')} error={errors.phone}>
        <input inputMode="tel" value={form.phone} onChange={set('phone')} placeholder="(555) 123-4567" />
      </Field>
      <Field label={t('biz.street')} full>
        <input value={form.address} onChange={set('address')} autoComplete="street-address" />
      </Field>
      <Field label={t('biz.city')}>
        <input value={form.city} onChange={set('city')} autoComplete="address-level2" />
      </Field>
      <div className="form-pair">
        <Field label={t('biz.state')}>
          <select value={form.state} onChange={set('state')}>
            <option value="">—</option>
            {US_STATES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </Field>
        <Field label={t('biz.zip')} error={errors.zip}>
          <input inputMode="numeric" value={form.zip} onChange={set('zip')} maxLength={10} />
        </Field>
      </div>
      <Field label={t('biz.timezone')} full>
        <select value={form.timezone} onChange={set('timezone')}>
          {US_TIMEZONES.map((z) => <option key={z.value} value={z.value}>{t(`tz.${z.value}`)}</option>)}
        </select>
      </Field>
      <div className="field-full">
        <button className="btn btn-primary">{submitLabel}</button>
      </div>
    </form>
  )
}
