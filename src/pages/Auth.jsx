import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, ArrowLeft, MailCheck } from 'lucide-react'
import { ADMIN_USERNAME, useStore } from '../context/StoreContext.jsx'
import { Field, Logo } from '../components/ui.jsx'
import { isValidEmail, passwordStrength } from '../lib/format.js'
import { translate as t } from '../i18n/lang.js'
import { LangToggle } from '../i18n/index.jsx'

function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="auth-page">
      <div className="auth-glow" aria-hidden="true" />
      <div className="auth-card">
        <div className="row-between"><Logo /><LangToggle /></div>
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
        {children}
        {footer && <div className="auth-footer">{footer}</div>}
      </div>
    </div>
  )
}

function PasswordInput({ value, onChange, autoComplete, placeholder }) {
  const [show, setShow] = useState(false)
  return (
    <div className="input-suffix">
      <input type={show ? 'text' : 'password'} value={value} onChange={onChange} autoComplete={autoComplete} placeholder={placeholder} />
      <button type="button" className="icon-btn" onClick={() => setShow((s) => !s)} aria-label={show ? t('auth.hidePw') : t('auth.showPw')}>
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  )
}

export function Login() {
  const { auth } = useStore()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '', remember: true })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    const isAdminLogin = form.email.trim().toLowerCase() === ADMIN_USERNAME
    if ((!isValidEmail(form.email) && !isAdminLogin) || !form.password) return setError(t('auth.err.missing'))
    setBusy(true)
    try {
      const role = await auth.logIn(form)
      if (role === 'admin') navigate('/admin', { replace: true })
      else navigate(location.state?.from || '/app', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell title={t('auth.welcome')} subtitle={t('auth.loginSubtitle')}
      footer={<>{t('auth.newHere')} <Link to="/signup">{t('auth.createAccount')}</Link></>}>
      <form className="stack" onSubmit={submit} noValidate>
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        <Field label={t('field.email')}>
          <input type="text" inputMode="email" autoCapitalize="none" autoComplete="username" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </Field>
        <Field label={t('auth.password')}>
          <PasswordInput autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </Field>
        <div className="row-between">
          <label className="check">
            <input type="checkbox" checked={form.remember} onChange={(e) => setForm({ ...form, remember: e.target.checked })} />
            {t('auth.remember')}
          </label>
          <Link to="/forgot-password" className="link-sm">{t('auth.forgot')}</Link>
        </div>
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? t('auth.loggingIn') : t('auth.login')}</button>
      </form>
    </AuthShell>
  )
}

export function Signup() {
  const { auth } = useStore()
  const navigate = useNavigate()
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const strength = passwordStrength(form.password)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (form.fullName.trim().length < 2) errs.fullName = t('auth.err.name')
    if (!isValidEmail(form.email)) errs.email = t('err.email')
    if (form.password.length < 8) errs.password = t('auth.err.short')
    else if (strength.level < 2) errs.password = t('auth.err.stronger')
    if (form.confirm !== form.password) errs.confirm = t('auth.err.mismatch')
    setErrors(errs)
    if (Object.keys(errs).length) return
    setBusy(true)
    try {
      await auth.signUp({ email: form.email.trim(), password: form.password, fullName: form.fullName.trim() })
      navigate('/onboarding', { replace: true })
    } catch (err) {
      setErrors({ form: err.message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell title={t('auth.createTitle')} subtitle={t('auth.createSubtitle')}
      footer={<>{t('auth.haveAccount')} <Link to="/login">{t('auth.login')}</Link></>}>
      <form className="stack" onSubmit={submit} noValidate>
        {errors.form && <div className="alert alert-error" role="alert">{errors.form}</div>}
        <Field label={t('auth.yourName')} error={errors.fullName}>
          <input autoComplete="name" value={form.fullName} onChange={set('fullName')} />
        </Field>
        <Field label={t('field.email')} error={errors.email}>
          <input type="email" autoComplete="email" value={form.email} onChange={set('email')} />
        </Field>
        <Field label={t('auth.password')} error={errors.password}>
          <PasswordInput autoComplete="new-password" value={form.password} onChange={set('password')} />
        </Field>
        {form.password && (
          <div className="strength" data-level={strength.level}>
            <div className="strength-bar"><span /><span /><span /><span /></div>
            <small>{t(`auth.strength.${strength.level}`)}</small>
          </div>
        )}
        <Field label={t('auth.confirmPw')} error={errors.confirm}>
          <PasswordInput autoComplete="new-password" value={form.confirm} onChange={set('confirm')} />
        </Field>
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? t('auth.creating') : t('auth.create')}</button>
        <p className="fine-print">{t('auth.terms')}</p>
      </form>
    </AuthShell>
  )
}

export function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  const submit = (e) => {
    e.preventDefault()
    if (!isValidEmail(email)) return setError(t('err.email'))
    setSent(true)
  }

  return (
    <AuthShell title={t('auth.resetTitle')} subtitle={t('auth.resetSubtitle')}
      footer={<Link to="/login" className="inline-icon"><ArrowLeft size={16} /> {t('auth.backToLogin')}</Link>}>
      {sent ? (
        <div className="alert alert-info">
          <MailCheck size={18} />
          <span>
            {t('auth.resetPreview')}
          </span>
        </div>
      ) : (
        <form className="stack" onSubmit={submit} noValidate>
          {error && <div className="alert alert-error" role="alert">{error}</div>}
          <Field label={t('field.email')}>
            <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <button className="btn btn-primary btn-block">{t('auth.sendReset')}</button>
        </form>
      )}
    </AuthShell>
  )
}
