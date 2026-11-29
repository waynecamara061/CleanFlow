import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, ArrowLeft, MailCheck } from 'lucide-react'
import { ADMIN_USERNAME, useStore } from '../context/StoreContext.jsx'
import { Field, Logo } from '../components/ui.jsx'
import { isValidEmail, passwordStrength } from '../lib/format.js'

function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="auth-page">
      <div className="auth-glow" aria-hidden="true" />
      <div className="auth-card">
        <Logo />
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
      <button type="button" className="icon-btn" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>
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
    if ((!isValidEmail(form.email) && !isAdminLogin) || !form.password) return setError('Enter your email and password.')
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
    <AuthShell title="Welcome back" subtitle="Log in to manage your cleaning business."
      footer={<>New to CleanFlow? <Link to="/signup">Create an account</Link></>}>
      <form className="stack" onSubmit={submit} noValidate>
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        <Field label="Email">
          <input type="text" inputMode="email" autoCapitalize="none" autoComplete="username" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </Field>
        <Field label="Password">
          <PasswordInput autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </Field>
        <div className="row-between">
          <label className="check">
            <input type="checkbox" checked={form.remember} onChange={(e) => setForm({ ...form, remember: e.target.checked })} />
            Remember me
          </label>
          <Link to="/forgot-password" className="link-sm">Forgot password?</Link>
        </div>
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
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
    if (form.fullName.trim().length < 2) errs.fullName = 'Enter your name.'
    if (!isValidEmail(form.email)) errs.email = 'Enter a valid email address.'
    if (form.password.length < 8) errs.password = 'Use at least 8 characters.'
    else if (strength.level < 2) errs.password = 'Make it stronger — mix letters, numbers and symbols.'
    if (form.confirm !== form.password) errs.confirm = 'Passwords don’t match.'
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
    <AuthShell title="Create your account" subtitle="Get organized in minutes. No credit card needed."
      footer={<>Already have an account? <Link to="/login">Log in</Link></>}>
      <form className="stack" onSubmit={submit} noValidate>
        {errors.form && <div className="alert alert-error" role="alert">{errors.form}</div>}
        <Field label="Your name" error={errors.fullName}>
          <input autoComplete="name" value={form.fullName} onChange={set('fullName')} />
        </Field>
        <Field label="Email" error={errors.email}>
          <input type="email" autoComplete="email" value={form.email} onChange={set('email')} />
        </Field>
        <Field label="Password" error={errors.password}>
          <PasswordInput autoComplete="new-password" value={form.password} onChange={set('password')} />
        </Field>
        {form.password && (
          <div className="strength" data-level={strength.level}>
            <div className="strength-bar"><span /><span /><span /><span /></div>
            <small>{strength.label}</small>
          </div>
        )}
        <Field label="Confirm password" error={errors.confirm}>
          <PasswordInput autoComplete="new-password" value={form.confirm} onChange={set('confirm')} />
        </Field>
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
        <p className="fine-print">By creating an account you agree to the Terms of Service and Privacy Policy.</p>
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
    if (!isValidEmail(email)) return setError('Enter a valid email address.')
    setSent(true)
  }

  return (
    <AuthShell title="Reset your password" subtitle="We’ll help you get back into your account."
      footer={<Link to="/login" className="inline-icon"><ArrowLeft size={16} /> Back to log in</Link>}>
      {sent ? (
        <div className="alert alert-info">
          <MailCheck size={18} />
          <span>
            Password recovery emails will be available once the CleanFlow backend is connected.
            In this preview, no email was sent.
          </span>
        </div>
      ) : (
        <form className="stack" onSubmit={submit} noValidate>
          {error && <div className="alert alert-error" role="alert">{error}</div>}
          <Field label="Email">
            <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <button className="btn btn-primary btn-block">Send reset link</button>
        </form>
      )}
    </AuthShell>
  )
}
