import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, Users, CalendarDays, Calculator, Wallet, LayoutDashboard, Smartphone, Check, ChevronDown, NotebookPen, MessageSquare, Sheet,
} from 'lucide-react'
import { Logo } from '../components/ui.jsx'
import { useStore } from '../context/StoreContext.jsx'
import { PLANS } from '../lib/constants.js'
import { translate as t } from '../i18n/lang.js'
import { LangToggle } from '../i18n/index.jsx'

const FEATURES = [
  { icon: Users, key: 'clients' },
  { icon: CalendarDays, key: 'schedule' },
  { icon: Calculator, key: 'quotes' },
  { icon: Wallet, key: 'money' },
  { icon: LayoutDashboard, key: 'dashboard' },
  { icon: Smartphone, key: 'mobile' },
]
const FAQ = ['who', 'install', 'quotes', 'cancelled', 'export', 'team']

export default function Landing() {
  const { session } = useStore()
  const [open, setOpen] = useState(0)

  return (
    <div className="landing">
      <header className="lp-nav">
        <div className="lp-container lp-nav-inner">
          <Logo />
          <nav className="lp-links hide-mobile">
            <a href="#features">{t('lp.nav.features')}</a>
            <a href="#pricing">{t('lp.nav.pricing')}</a>
            <a href="#faq">{t('lp.nav.faq')}</a>
          </nav>
          <div className="btn-row nowrap">
            <LangToggle />
            {session ? (
              <Link to="/app" className="btn btn-primary btn-sm">{t('lp.openApp')}</Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm hide-mobile">{t('auth.login')}</Link>
                <Link to="/signup" className="btn btn-primary btn-sm">{t('lp.getStarted')}</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="lp-hero">
        <div className="lp-orb lp-orb-lime" aria-hidden="true" />
        <div className="lp-orb lp-orb-purple" aria-hidden="true" />
        <div className="lp-container lp-hero-inner">
          <span className="pill"><span className="pill-dot" /> {t('lp.pill')}</span>
          <h1>{t('lp.h1a')} <span className="grad-text">{t('lp.h1b')}</span></h1>
          <p className="lp-lead">{t('lp.lead')}</p>
          <div className="btn-row lp-cta">
            <Link to="/signup" className="btn btn-primary btn-lg">{t('lp.startFree')} <ArrowRight size={18} /></Link>
            <a href="#features" className="btn btn-ghost btn-lg">{t('lp.seeFeatures')}</a>
          </div>
          <p className="fine-print">{t('lp.noCard')}</p>

          <div className="lp-preview" aria-label={t('lp.previewAria')}>
            <div className="lp-preview-bar"><i /><i /><i /></div>
            <div className="lp-preview-body">
              <div className="lpp-side">
                {['nav.dashboard', 'nav.clients', 'nav.calendar', 'nav.quotes', 'nav.finances'].map((l, i) => <span key={l} className={i === 0 ? 'on' : ''}>{t(l)}</span>)}
              </div>
              <div className="lpp-main">
                <div className="lpp-stats">
                  <div><small>{t('dash.stat.upcoming')}</small><b>{t('lp.pv.thisWeek')}</b></div>
                  <div><small>{t('fin.revenue')}</small><b>{t('lp.pv.completedJobs')}</b></div>
                  <div><small>{t('nav.quotes')}</small><b>{t('lp.pv.pending')}</b></div>
                </div>
                <div className="lpp-list">
                  {[['lp.pv.tue', '09:00', 'lp.pv.biweekly'], ['lp.pv.wed', '13:30', 'service.deep'], ['lp.pv.fri', '10:00', 'service.move_out']].map(([d, time, s]) => (
                    <div key={d} className="lpp-row"><span className="lpp-day">{t(d)}</span><span>{time}</span><span className="muted">{t(s)}</span><span className="lpp-badge">{t('status.scheduled')}</span></div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="lp-section">
        <div className="lp-container">
          <h2 className="lp-h2">{t('lp.pain.title')}</h2>
          <div className="lp-pain">
            <div><NotebookPen /><p>{t('lp.pain.notebook')}</p></div>
            <div><Sheet /><p>{t('lp.pain.sheets')}</p></div>
            <div><MessageSquare /><p>{t('lp.pain.texts')}</p></div>
          </div>
        </div>
      </section>

      <section className="lp-section" id="features">
        <div className="lp-container">
          <span className="eyebrow">{t('lp.nav.features')}</span>
          <h2 className="lp-h2">{t('lp.features.title')}</h2>
          <div className="lp-features">
            {FEATURES.map(({ icon: Icon, key }) => (
              <div key={key} className="lp-feature">
                <span className="lp-feature-icon"><Icon size={20} /></span>
                <h3>{t(`lp.f.${key}.title`)}</h3>
                <p className="muted">{t(`lp.f.${key}.text`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-section">
        <div className="lp-container">
          <span className="eyebrow">{t('lp.how.eyebrow')}</span>
          <h2 className="lp-h2">{t('lp.how.title')}</h2>
          <ol className="lp-steps">
            {[1, 2, 3].map((n) => (
              <li key={n}><b>{n}</b><h3>{t(`lp.how.${n}.title`)}</h3><p className="muted">{t(`lp.how.${n}.text`)}</p></li>
            ))}
          </ol>
        </div>
      </section>

      <section className="lp-section" id="pricing">
        <div className="lp-container">
          <span className="eyebrow">{t('lp.nav.pricing')}</span>
          <h2 className="lp-h2">{t('lp.pricing.title')}</h2>
          <p className="muted lp-sub">{t('lp.pricing.note')}</p>
          <div className="plan-grid lp-plans">
            {PLANS.map((p) => (
              <div key={p.id} className={`plan ${p.id === 'starter' ? 'plan-featured' : ''}`}>
                <div className="row-between">
                  <h3>{t(`plan.${p.id}.name`)}</h3>
                  {p.soon ? <span className="tag">{t('plan.soon')}</span> : <span className="tag tag-lime">{t('plan.solo')}</span>}
                </div>
                <div className="plan-price">${p.price}<span>{t('plan.perMonth')}</span></div>
                <p className="muted">{t(`plan.${p.id}.blurb`)}</p>
                <ul>{p.features.map((f) => <li key={f}><Check size={16} /> {t(f)}</li>)}</ul>
                <Link to="/signup" className={`btn btn-block ${p.soon ? 'btn-ghost' : 'btn-primary'}`}>{p.soon ? t('lp.joinPreview') : t('lp.startFree')}</Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-section" id="faq">
        <div className="lp-container lp-narrow">
          <span className="eyebrow">{t('lp.nav.faq')}</span>
          <h2 className="lp-h2">{t('lp.faq.title')}</h2>
          <div className="faq">
            {FAQ.map((k, i) => (
              <div key={k} className={`faq-item ${open === i ? 'open' : ''}`}>
                <button onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
                  {t(`lp.faq.${k}.q`)} <ChevronDown size={18} />
                </button>
                {open === i && <p className="muted">{t(`lp.faq.${k}.a`)}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-section">
        <div className="lp-container">
          <div className="lp-final">
            <h2>{t('lp.final.title')}</h2>
            <p>{t('lp.final.text')}</p>
            <Link to="/signup" className="btn btn-primary btn-lg">{t('lp.final.cta')} <ArrowRight size={18} /></Link>
          </div>
        </div>
      </section>

      <footer className="lp-footer">
        <div className="lp-container row-between">
          <Logo />
          <span className="muted small">© {new Date().getFullYear()} CleanFlow · support@cleanflow.example</span>
        </div>
      </footer>
    </div>
  )
}
