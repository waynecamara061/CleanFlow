import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Calculator, Save, CalendarPlus, Pencil, Trash2, Settings2, X } from 'lucide-react'
import { useBusiness } from '../hooks/useBusiness.js'
import { useToast } from '../context/ToastContext.jsx'
import { ConfirmDialog, EmptyState, Field, PageHeader } from '../components/ui.jsx'
import { AppointmentForm } from '../components/forms.jsx'
import { QUOTE_STATUSES, SERVICE_TYPES, serviceLabel } from '../lib/constants.js'
import { calculateQuote, estimateHours } from '../lib/quote.js'
import { formatUSD } from '../lib/money.js'
import { formatDate } from '../lib/dates.js'

const blank = { id: null, clientId: '', serviceType: 'standard', sqft: '1500', bedrooms: '2', bathrooms: '2', addonIds: [], notes: '' }

export default function Quotes() {
  const { data, actions, activeClients, clientsById } = useBusiness()
  const toast = useToast()
  const [form, setForm] = useState(blank)
  const [errors, setErrors] = useState({})
  const [convert, setConvert] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const [statusFilter, setStatusFilter] = useState('all')
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const activeAddons = data.addons.filter((a) => a.active || form.addonIds.includes(a.id))
  const selectedAddons = data.addons.filter((a) => form.addonIds.includes(a.id))
  const result = calculateQuote({
    settings: data.quoteSettings[form.serviceType], sqft: form.sqft, bedrooms: form.bedrooms, bathrooms: form.bathrooms, addons: selectedAddons,
  })
  const hours = estimateHours({ serviceType: form.serviceType, sqft: form.sqft })

  const toggleAddon = (id) =>
    setForm((f) => ({ ...f, addonIds: f.addonIds.includes(id) ? f.addonIds.filter((x) => x !== id) : [...f.addonIds, id] }))

  const save = () => {
    const errs = {}
    const int = (v, max) => /^\d+$/.test(String(v)) && Number(v) <= max
    if (!int(form.sqft, 20000)) errs.sqft = 'Whole number up to 20,000.'
    if (!int(form.bedrooms, 20)) errs.bedrooms = '0–20'
    if (!int(form.bathrooms, 20)) errs.bathrooms = '0–20'
    setErrors(errs)
    if (Object.keys(errs).length) return
    const payload = {
      clientId: form.clientId || null, serviceType: form.serviceType,
      sqft: Number(form.sqft), bedrooms: Number(form.bedrooms), bathrooms: Number(form.bathrooms),
      addonIds: form.addonIds, addonsSnapshot: selectedAddons.map(({ name, price }) => ({ name, price })),
      estimatedHours: hours, price: result.total, notes: form.notes,
    }
    if (form.id) {
      actions.update('quotes', form.id, payload, 'Quote updated')
      toast('Quote updated')
    } else {
      actions.create('quotes', { ...payload, status: 'draft' }, `Quote saved: ${formatUSD(result.total)}`)
      toast('Quote saved as draft')
    }
    setForm(blank)
  }

  const edit = (q) => {
    setForm({ id: q.id, clientId: q.clientId ?? '', serviceType: q.serviceType, sqft: String(q.sqft), bedrooms: String(q.bedrooms), bathrooms: String(q.bathrooms), addonIds: q.addonIds ?? [], notes: q.notes ?? '' })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const history = useMemo(
    () => data.quotes.filter((q) => statusFilter === 'all' || q.status === statusFilter).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [data.quotes, statusFilter],
  )

  return (
    <>
      <PageHeader title="Quotes" subtitle="Price a cleaning in seconds using your own rates."
        actions={<Link to="/app/settings?tab=pricing" className="btn btn-ghost"><Settings2 size={16} /> Pricing settings</Link>} />

      <div className="quote-layout">
        <section className="card">
          <div className="card-head">
            <h2><Calculator size={18} /> {form.id ? 'Edit quote' : 'New estimate'}</h2>
            {form.id && <button className="btn btn-ghost btn-sm" onClick={() => setForm(blank)}><X size={15} /> Cancel edit</button>}
          </div>
          <div className="service-pills" role="radiogroup" aria-label="Service type">
            {SERVICE_TYPES.map((s) => (
              <button key={s.value} role="radio" aria-checked={form.serviceType === s.value}
                className={form.serviceType === s.value ? 'active' : ''} onClick={() => setForm((f) => ({ ...f, serviceType: s.value }))}>
                {s.label}
              </button>
            ))}
          </div>
          <div className="form-grid form-grid-3">
            <Field label="Square feet" error={errors.sqft}>
              <input type="number" min={0} step={50} value={form.sqft} onChange={set('sqft')} />
            </Field>
            <Field label="Bedrooms" error={errors.bedrooms}>
              <input type="number" min={0} max={20} value={form.bedrooms} onChange={set('bedrooms')} />
            </Field>
            <Field label="Bathrooms" error={errors.bathrooms}>
              <input type="number" min={0} max={20} value={form.bathrooms} onChange={set('bathrooms')} />
            </Field>
          </div>
          <fieldset className="addons">
            <legend>Add-ons</legend>
            {activeAddons.length === 0 && <p className="muted small">No add-ons configured. Add some in pricing settings.</p>}
            {activeAddons.map((a) => (
              <label key={a.id} className={`addon ${form.addonIds.includes(a.id) ? 'on' : ''}`}>
                <input type="checkbox" checked={form.addonIds.includes(a.id)} onChange={() => toggleAddon(a.id)} />
                <span>{a.name}</span>
                <span className="muted">+{formatUSD(a.price)}</span>
              </label>
            ))}
          </fieldset>
          <div className="form-grid">
            <Field label="Client (optional)">
              <select value={form.clientId} onChange={set('clientId')}>
                <option value="">No client yet</option>
                {activeClients.map((c) => <option key={c.id} value={c.id}>{c.fullName}</option>)}
              </select>
            </Field>
            <Field label="Notes">
              <input value={form.notes} onChange={set('notes')} placeholder="Gate code, pets…" />
            </Field>
          </div>
        </section>

        <aside className="card quote-summary">
          <span className="eyebrow">{serviceLabel(form.serviceType)}</span>
          <div className="quote-total">{formatUSD(result.total)}</div>
          <p className="muted small">Estimated time: about {hours} hours</p>
          <ul className="breakdown">
            {result.lines.map((l, i) => (
              <li key={i} className={l.addon ? 'addon-line' : ''}><span>{l.label}</span><span>{formatUSD(l.amount)}</span></li>
            ))}
          </ul>
          <button className="btn btn-primary btn-block" onClick={save}><Save size={16} /> {form.id ? 'Update quote' : 'Save quote'}</button>
          <p className="fine-print">Saving does not send anything to the client.</p>
        </aside>
      </div>

      <section className="card card-flush">
        <div className="card-head card-head-pad">
          <h2>Quote history</h2>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by status">
            <option value="all">All statuses</option>
            {QUOTE_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
        {history.length === 0 ? (
          <EmptyState icon={Calculator} title="No quotes yet" text="Saved estimates will show up here." />
        ) : (
          <table className="table">
            <thead><tr><th>Date</th><th>Client</th><th className="hide-mobile">Service</th><th>Price</th><th>Status</th><th /></tr></thead>
            <tbody>
              {history.map((q) => (
                <tr key={q.id}>
                  <td>{formatDate(q.createdAt.slice(0, 10))}</td>
                  <td>{q.clientId ? clientsById[q.clientId]?.fullName ?? '—' : <span className="muted">No client</span>}</td>
                  <td className="hide-mobile">{serviceLabel(q.serviceType)} · {q.sqft.toLocaleString('en-US')} sq ft</td>
                  <td className="money">{formatUSD(q.price)}</td>
                  <td>
                    <select className={`status-select badge-${q.status}`} value={q.status} aria-label="Quote status"
                      onChange={(e) => { actions.update('quotes', q.id, { status: e.target.value }, `Quote marked ${e.target.value}`); toast('Quote status updated') }}>
                      {QUOTE_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </select>
                  </td>
                  <td>
                    <div className="btn-row nowrap">
                      <button className="icon-btn" title="Book as appointment" aria-label="Convert to appointment" onClick={() => setConvert(q)}><CalendarPlus size={17} /></button>
                      <button className="icon-btn" title="Edit" aria-label="Edit quote" onClick={() => edit(q)}><Pencil size={17} /></button>
                      <button className="icon-btn" title="Delete" aria-label="Delete quote" onClick={() => setToDelete(q)}><Trash2 size={17} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {convert && (
        <AppointmentForm open onClose={() => setConvert(null)}
          prefill={{ clientId: convert.clientId ?? '', serviceType: convert.serviceType, price: convert.price, duration: Math.round(convert.estimatedHours * 60 / 15) * 15, quoteId: convert.id, notes: convert.notes }}
          onSaved={() => actions.update('quotes', convert.id, { status: 'accepted' })} />
      )}
      <ConfirmDialog open={Boolean(toDelete)} title="Delete this quote?" message="This can’t be undone."
        onCancel={() => setToDelete(null)}
        onConfirm={() => { actions.remove('quotes', toDelete.id); toast('Quote deleted'); if (form.id === toDelete.id) setForm(blank); setToDelete(null) }} />
    </>
  )
}
