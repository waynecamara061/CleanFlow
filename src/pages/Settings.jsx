import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, Trash2, Download, LogOut } from 'lucide-react'
import { useBusiness } from '../hooks/useBusiness.js'
import { useStore } from '../context/StoreContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { ConfirmDialog, Field, Modal, PageHeader } from '../components/ui.jsx'
import BusinessForm from '../components/BusinessForm.jsx'
import { PLANS, SERVICE_TYPES } from '../lib/constants.js'
import { centsToInput, formatUSD, toCents } from '../lib/money.js'
import { passwordStrength } from '../lib/format.js'

const TABS = [
  { value: 'business', label: 'Business' },
  { value: 'pricing', label: 'Pricing' },
  { value: 'account', label: 'Account' },
  { value: 'plan', label: 'Plan & data' },
]

export default function Settings() {
  const [params, setParams] = useSearchParams()
  const tab = TABS.some((t) => t.value === params.get('tab')) ? params.get('tab') : 'business'
  return (
    <>
      <PageHeader title="Settings" />
      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.value} role="tab" aria-selected={tab === t.value} className={tab === t.value ? 'active' : ''}
            onClick={() => setParams({ tab: t.value })}>{t.label}</button>
        ))}
      </div>
      {tab === 'business' && <BusinessTab />}
      {tab === 'pricing' && <PricingTab />}
      {tab === 'account' && <AccountTab />}
      {tab === 'plan' && <PlanTab />}
    </>
  )
}

function BusinessTab() {
  const { data, actions } = useBusiness()
  const toast = useToast()
  return (
    <section className="card settings-card">
      <h2>Business profile</h2>
      <p className="muted">Currency: USD. Dates and times use your business timezone.</p>
      <BusinessForm key={data.business?.updatedAt} initial={data.business} submitLabel="Save changes"
        onSubmit={(b) => { actions.setBusiness(b); toast('Business profile saved') }} />
    </section>
  )
}

function PricingTab() {
  const { data, actions } = useBusiness()
  const toast = useToast()
  const [rates, setRates] = useState(() => {
    const out = {}
    for (const s of SERVICE_TYPES) {
      const r = data.quoteSettings[s.value]
      out[s.value] = { base: centsToInput(r.base), bedroom: centsToInput(r.bedroom), bathroom: centsToInput(r.bathroom), sqft: String(r.sqft) }
    }
    return out
  })
  const [error, setError] = useState('')
  const [addon, setAddon] = useState(null)
  const [addonDelete, setAddonDelete] = useState(null)

  const setRate = (type, key) => (e) => setRates((r) => ({ ...r, [type]: { ...r[type], [key]: e.target.value } }))

  const saveRates = () => {
    const next = {}
    for (const s of SERVICE_TYPES) {
      const r = rates[s.value]
      const parsed = { base: toCents(r.base), bedroom: toCents(r.bedroom), bathroom: toCents(r.bathroom), sqft: /^\d+$/.test(r.sqft) ? Number(r.sqft) : null }
      if (Object.values(parsed).some((v) => v == null)) return setError(`Check the ${s.label} prices — use amounts like 120 or 120.00, and whole cents per sq ft.`)
      next[s.value] = parsed
    }
    setError('')
    actions.setQuoteSettings(next)
    toast('Pricing saved')
  }

  return (
    <>
      <section className="card settings-card">
        <h2>Service rates</h2>
        <p className="muted">Quote = base price + (bedrooms × rate) + (bathrooms × rate) + (sq ft × rate) + add-ons.</p>
        {error && <div className="alert alert-error">{error}</div>}
        <div className="rates-table-wrap">
          <table className="table rates-table">
            <thead><tr><th>Service</th><th>Base ($)</th><th>Per bedroom ($)</th><th>Per bathroom ($)</th><th>Per sq ft (¢)</th></tr></thead>
            <tbody>
              {SERVICE_TYPES.map((s) => (
                <tr key={s.value}>
                  <td><strong>{s.label}</strong></td>
                  {['base', 'bedroom', 'bathroom', 'sqft'].map((k) => (
                    <td key={k}><input inputMode="decimal" value={rates[s.value][k]} onChange={setRate(s.value, k)} aria-label={`${s.label} ${k}`} /></td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button className="btn btn-primary" onClick={saveRates}>Save rates</button>
      </section>

      <section className="card settings-card">
        <div className="card-head">
          <h2>Add-on services</h2>
          <button className="btn btn-ghost btn-sm" onClick={() => setAddon({})}><Plus size={16} /> Add-on</button>
        </div>
        <ul className="list">
          {data.addons.map((a) => (
            <li key={a.id} className="list-row">
              <label className="switch" title={a.active ? 'Active' : 'Inactive'}>
                <input type="checkbox" checked={a.active} onChange={() => actions.update('addons', a.id, { active: !a.active })} aria-label={`${a.name} active`} />
                <span />
              </label>
              <div className="list-main"><strong className={a.active ? '' : 'muted'}>{a.name}</strong></div>
              <span className="money">{formatUSD(a.price)}</span>
              <button className="btn btn-ghost btn-sm" onClick={() => setAddon(a)}>Edit</button>
              <button className="icon-btn" aria-label={`Delete ${a.name}`} onClick={() => setAddonDelete(a)}><Trash2 size={17} /></button>
            </li>
          ))}
        </ul>
      </section>

      {addon && <AddonForm addon={addon} onClose={() => setAddon(null)} />}
      <ConfirmDialog open={Boolean(addonDelete)} title="Delete add-on?" message="Saved quotes keep their prices. You can also just turn it off."
        onCancel={() => setAddonDelete(null)} onConfirm={() => { actions.remove('addons', addonDelete.id); setAddonDelete(null); toast('Add-on deleted') }} />
    </>
  )
}

function AddonForm({ addon, onClose }) {
  const { actions } = useBusiness()
  const toast = useToast()
  const [name, setName] = useState(addon.name ?? '')
  const [price, setPrice] = useState(addon.price != null ? centsToInput(addon.price) : '')
  const [errors, setErrors] = useState({})
  const submit = (e) => {
    e.preventDefault()
    const cents = toCents(price)
    const errs = {}
    if (!name.trim()) errs.name = 'Enter a name.'
    if (cents == null) errs.price = 'Enter a valid price.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    if (addon.id) actions.update('addons', addon.id, { name: name.trim(), price: cents })
    else actions.create('addons', { name: name.trim(), price: cents, active: true })
    toast('Add-on saved')
    onClose()
  }
  return (
    <Modal open onClose={onClose} title={addon.id ? 'Edit add-on' : 'New add-on'} size="sm"
      footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" form="addon-form">Save</button></>}>
      <form id="addon-form" className="stack" onSubmit={submit} noValidate>
        <Field label="Name" error={errors.name}><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Inside cabinets" /></Field>
        <Field label="Price (USD)" error={errors.price}>
          <div className="input-prefix"><span>$</span><input inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} /></div>
        </Field>
      </form>
    </Modal>
  )
}

function AccountTab() {
  const { data, session, auth, actions } = useStore()
  const toast = useToast()
  const navigate = useNavigate()
  const [name, setName] = useState(data.profile.fullName)
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' })
  const [pwError, setPwError] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [confirmText, setConfirmText] = useState('')

  const changePassword = async (e) => {
    e.preventDefault()
    if (pw.next.length < 8 || passwordStrength(pw.next).level < 2) return setPwError('Use at least 8 characters with a mix of letters, numbers or symbols.')
    if (pw.next !== pw.confirm) return setPwError('New passwords don’t match.')
    try {
      await auth.changePassword(pw.current, pw.next)
      setPw({ current: '', next: '', confirm: '' })
      setPwError('')
      toast('Password updated')
    } catch (err) {
      setPwError(err.message)
    }
  }

  return (
    <>
      <section className="card settings-card">
        <h2>Profile</h2>
        <form className="form-grid" onSubmit={(e) => { e.preventDefault(); if (name.trim().length < 2) return; actions.setProfile({ fullName: name.trim() }); toast('Profile saved') }}>
          <Field label="Your name"><input value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label="Login email" hint="Email changes will be available once the backend is connected."><input value={session.email} disabled /></Field>
          <div className="field-full"><button className="btn btn-primary">Save profile</button></div>
        </form>
      </section>

      <section className="card settings-card">
        <h2>Change password</h2>
        <form className="form-grid" onSubmit={changePassword} noValidate>
          {pwError && <div className="alert alert-error field-full">{pwError}</div>}
          <Field label="Current password" full><input type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></Field>
          <Field label="New password"><input type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></Field>
          <Field label="Confirm new password"><input type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} /></Field>
          <div className="field-full"><button className="btn btn-primary">Update password</button></div>
        </form>
      </section>

      <section className="card settings-card">
        <h2>Session</h2>
        <button className="btn btn-ghost" onClick={() => { auth.logOut(); navigate('/login') }}><LogOut size={16} /> Log out</button>
      </section>

      <section className="card settings-card danger-zone">
        <h2>Delete account</h2>
        <p className="muted">Permanently deletes your account and all business data stored in this browser. Export your data first if you want a copy.</p>
        <button className="btn btn-danger" onClick={() => setDeleting(true)}>Delete my account</button>
      </section>

      <Modal open={deleting} onClose={() => setDeleting(false)} title="Delete account?" size="sm"
        footer={<>
          <button className="btn btn-ghost" onClick={() => setDeleting(false)}>Cancel</button>
          <button className="btn btn-danger" disabled={confirmText !== 'DELETE'} onClick={() => { auth.deleteAccount(); navigate('/') }}>Delete forever</button>
        </>}>
        <p className="muted">This can’t be undone. Type <strong>DELETE</strong> to confirm.</p>
        <input value={confirmText} onChange={(e) => setConfirmText(e.target.value)} aria-label="Type DELETE to confirm" />
      </Modal>
    </>
  )
}

function PlanTab() {
  const { data, actions } = useBusiness()
  const toast = useToast()
  const [clearing, setClearing] = useState(false)

  const exportData = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `cleanflow-export-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <>
      <section className="card settings-card">
        <h2>Your plan</h2>
        <p className="muted">You’re on the free preview. Billing will be enabled when payments are connected — you won’t be charged in this preview.</p>
        <div className="plan-grid">
          {PLANS.map((p) => (
            <div key={p.id} className={`plan ${p.id === 'starter' ? 'plan-featured' : ''}`}>
              <div className="row-between"><h3>{p.name}</h3>{p.soon && <span className="tag">Coming soon</span>}</div>
              <div className="plan-price">${p.price}<span>/month</span></div>
              <ul>{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
              <button className="btn btn-ghost btn-block" disabled>Billing not yet available</button>
            </div>
          ))}
        </div>
      </section>
      <section className="card settings-card">
        <h2>Your data</h2>
        <p className="muted">Download everything as a JSON file, or start over with an empty workspace.</p>
        <div className="btn-row">
          <button className="btn btn-ghost" onClick={exportData}><Download size={16} /> Export data</button>
          <button className="btn btn-ghost" onClick={() => { actions.loadSampleData(); toast('Sample data loaded') }}>Load sample data</button>
          <button className="btn btn-danger" onClick={() => setClearing(true)}>Clear all records</button>
        </div>
      </section>
      <ConfirmDialog open={clearing} title="Clear all records?" confirmLabel="Clear everything"
        message="Removes all clients, appointments, quotes and expenses, and resets pricing. Your business profile and login stay."
        onCancel={() => setClearing(false)} onConfirm={() => { actions.clearBusinessData(); setClearing(false); toast('All records cleared') }} />
    </>
  )
}
