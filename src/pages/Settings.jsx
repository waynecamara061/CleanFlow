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
import { translate as t } from '../i18n/lang.js'
import { LangToggle } from '../i18n/index.jsx'

const TABS = ['business', 'pricing', 'account', 'plan']

export default function Settings() {
  const [params, setParams] = useSearchParams()
  const tab = TABS.includes(params.get('tab')) ? params.get('tab') : 'business'
  return (
    <>
      <PageHeader title={t('nav.settings')} />
      <div className="tabs" role="tablist">
        {TABS.map((v) => (
          <button key={v} role="tab" aria-selected={tab === v} className={tab === v ? 'active' : ''}
            onClick={() => setParams({ tab: v })}>{t(`settings.tab.${v}`)}</button>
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
      <h2>{t('settings.bizProfile')}</h2>
      <p className="muted">{t('settings.bizNote')}</p>
      <BusinessForm key={data.business?.updatedAt} initial={data.business} submitLabel={t('common.saveChanges')}
        onSubmit={(b) => { actions.setBusiness(b); toast(t('settings.toast.bizSaved')) }} />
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
      if (Object.values(parsed).some((v) => v == null)) return setError(t('settings.err.rates', { service: s.label }))
      next[s.value] = parsed
    }
    setError('')
    actions.setQuoteSettings(next)
    toast(t('settings.toast.pricingSaved'))
  }

  return (
    <>
      <section className="card settings-card">
        <h2>{t('settings.rates')}</h2>
        <p className="muted">{t('settings.ratesFormula')}</p>
        {error && <div className="alert alert-error">{error}</div>}
        <div className="rates-table-wrap">
          <table className="table rates-table">
            <thead><tr><th>{t('appt.service')}</th><th>{t('settings.col.base')}</th><th>{t('settings.col.bedroom')}</th><th>{t('settings.col.bathroom')}</th><th>{t('settings.col.sqft')}</th></tr></thead>
            <tbody>
              {SERVICE_TYPES.map((s) => (
                <tr key={s.value}>
                  <td><strong>{s.label}</strong></td>
                  {['base', 'bedroom', 'bathroom', 'sqft'].map((k) => (
                    <td key={k}><input inputMode="decimal" value={rates[s.value][k]} onChange={setRate(s.value, k)} aria-label={`${s.label} ${t(`settings.col.${k}`)}`} /></td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button className="btn btn-primary" onClick={saveRates}>{t('settings.saveRates')}</button>
      </section>

      <section className="card settings-card">
        <div className="card-head">
          <h2>{t('settings.addons')}</h2>
          <button className="btn btn-ghost btn-sm" onClick={() => setAddon({})}><Plus size={16} /> {t('settings.addon')}</button>
        </div>
        <ul className="list">
          {data.addons.map((a) => (
            <li key={a.id} className="list-row">
              <label className="switch" title={a.active ? t('settings.active') : t('settings.inactive')}>
                <input type="checkbox" checked={a.active} onChange={() => actions.update('addons', a.id, { active: !a.active })} aria-label={`${a.name}: ${t('settings.active')}`} />
                <span />
              </label>
              <div className="list-main"><strong className={a.active ? '' : 'muted'}>{a.name}</strong></div>
              <span className="money">{formatUSD(a.price)}</span>
              <button className="btn btn-ghost btn-sm" onClick={() => setAddon(a)}>{t('common.edit')}</button>
              <button className="icon-btn" aria-label={`${t('common.delete')} ${a.name}`} onClick={() => setAddonDelete(a)}><Trash2 size={17} /></button>
            </li>
          ))}
        </ul>
      </section>

      {addon && <AddonForm addon={addon} onClose={() => setAddon(null)} />}
      <ConfirmDialog open={Boolean(addonDelete)} title={t('settings.addonDeleteTitle')} message={t('settings.addonDeleteMsg')}
        onCancel={() => setAddonDelete(null)} onConfirm={() => { actions.remove('addons', addonDelete.id); setAddonDelete(null); toast(t('settings.toast.addonDeleted')) }} />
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
    if (!name.trim()) errs.name = t('settings.err.addonName')
    if (cents == null) errs.price = t('err.amount')
    setErrors(errs)
    if (Object.keys(errs).length) return
    if (addon.id) actions.update('addons', addon.id, { name: name.trim(), price: cents })
    else actions.create('addons', { name: name.trim(), price: cents, active: true })
    toast(t('settings.toast.addonSaved'))
    onClose()
  }
  return (
    <Modal open onClose={onClose} title={addon.id ? t('settings.editAddon') : t('settings.newAddon')} size="sm"
      footer={<><button className="btn btn-ghost" onClick={onClose}>{t('common.cancel')}</button><button className="btn btn-primary" form="addon-form">{t('common.save')}</button></>}>
      <form id="addon-form" className="stack" onSubmit={submit} noValidate>
        <Field label={t('settings.addonName')} error={errors.name}><input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('settings.addonPlaceholder')} /></Field>
        <Field label={t('field.price')} error={errors.price}>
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
    if (pw.next.length < 8 || passwordStrength(pw.next).level < 2) return setPwError(t('auth.err.weak'))
    if (pw.next !== pw.confirm) return setPwError(t('auth.err.mismatch'))
    try {
      await auth.changePassword(pw.current, pw.next)
      setPw({ current: '', next: '', confirm: '' })
      setPwError('')
      toast(t('settings.toast.pwUpdated'))
    } catch (err) {
      setPwError(err.message)
    }
  }

  return (
    <>
      <section className="card settings-card">
        <h2>{t('settings.profile')}</h2>
        <form className="form-grid" onSubmit={(e) => { e.preventDefault(); if (name.trim().length < 2) return; actions.setProfile({ fullName: name.trim() }); toast(t('settings.toast.profileSaved')) }}>
          <Field label={t('auth.yourName')}><input value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label={t('settings.loginEmail')} hint={t('settings.loginEmailHint')}><input value={session.email} disabled /></Field>
          <div className="field-full"><button className="btn btn-primary">{t('settings.saveProfile')}</button></div>
        </form>
      </section>

      <section className="card settings-card">
        <h2>{t('settings.changePw')}</h2>
        <form className="form-grid" onSubmit={changePassword} noValidate>
          {pwError && <div className="alert alert-error field-full">{pwError}</div>}
          <Field label={t('settings.currentPw')} full><input type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></Field>
          <Field label={t('settings.newPw')}><input type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></Field>
          <Field label={t('settings.confirmPw')}><input type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} /></Field>
          <div className="field-full"><button className="btn btn-primary">{t('settings.updatePw')}</button></div>
        </form>
      </section>

      <section className="card settings-card">
        <h2>{t('settings.language')}</h2>
        <p className="muted">{t('settings.languageHint')}</p>
        <LangToggle />
      </section>

      <section className="card settings-card">
        <h2>{t('settings.session')}</h2>
        <button className="btn btn-ghost" onClick={() => { auth.logOut(); navigate('/login') }}><LogOut size={16} /> {t('common.logout')}</button>
      </section>

      <section className="card settings-card danger-zone">
        <h2>{t('settings.deleteAccount')}</h2>
        <p className="muted">{t('settings.deleteAccountText')}</p>
        <button className="btn btn-danger" onClick={() => setDeleting(true)}>{t('settings.deleteMine')}</button>
      </section>

      <Modal open={deleting} onClose={() => setDeleting(false)} title={t('settings.deleteAccountTitle')} size="sm"
        footer={<>
          <button className="btn btn-ghost" onClick={() => setDeleting(false)}>{t('common.cancel')}</button>
          <button className="btn btn-danger" disabled={confirmText !== 'DELETE'} onClick={() => { auth.deleteAccount(); navigate('/') }}>{t('settings.deleteForever')}</button>
        </>}>
        <p className="muted">{t('settings.typeDelete')} <strong>DELETE</strong></p>
        <input value={confirmText} onChange={(e) => setConfirmText(e.target.value)} aria-label={t('settings.typeDelete')} />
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
        <h2>{t('settings.yourPlan')}</h2>
        <p className="muted">{t('settings.planNote')}</p>
        <div className="plan-grid">
          {PLANS.map((p) => (
            <div key={p.id} className={`plan ${p.id === 'starter' ? 'plan-featured' : ''}`}>
              <div className="row-between"><h3>{t(`plan.${p.id}.name`)}</h3>{p.soon && <span className="tag">{t('plan.soon')}</span>}</div>
              <div className="plan-price">${p.price}<span>{t('plan.perMonth')}</span></div>
              <ul>{p.features.map((f) => <li key={f}>{t(f)}</li>)}</ul>
              <button className="btn btn-ghost btn-block" disabled>{t('settings.billingNA')}</button>
            </div>
          ))}
        </div>
      </section>
      <section className="card settings-card">
        <h2>{t('settings.yourData')}</h2>
        <p className="muted">{t('settings.yourDataText')}</p>
        <div className="btn-row">
          <button className="btn btn-ghost" onClick={exportData}><Download size={16} /> {t('settings.export')}</button>
          <button className="btn btn-ghost" onClick={() => { actions.loadSampleData(); toast(t('settings.toast.sampleLoaded')) }}>{t('common.loadSample')}</button>
          <button className="btn btn-danger" onClick={() => setClearing(true)}>{t('settings.clearAll')}</button>
        </div>
      </section>
      <ConfirmDialog open={clearing} title={t('settings.clearTitle')} confirmLabel={t('settings.clearConfirm')}
        message={t('settings.clearMsg')}
        onCancel={() => setClearing(false)} onConfirm={() => { actions.clearBusinessData(); setClearing(false); toast(t('settings.toast.cleared')) }} />
    </>
  )
}
