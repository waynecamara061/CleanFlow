import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, Users, CalendarDays, Calculator, Wallet, LayoutDashboard, Smartphone, Check, ChevronDown, NotebookPen, MessageSquare, Sheet,
} from 'lucide-react'
import { Logo } from '../components/ui.jsx'
import { useStore } from '../context/StoreContext.jsx'
import { PLANS } from '../lib/constants.js'

const FEATURES = [
  { icon: Users, title: 'Client records', text: 'Contacts, addresses, gate codes, pet notes and full service history — in one place.' },
  { icon: CalendarDays, title: 'Schedule & calendar', text: 'Day, week and month views in your own timezone. Book a cleaning in a few taps.' },
  { icon: Calculator, title: 'Instant quotes', text: 'Price by bedrooms, bathrooms, square footage and add-ons — using your own rates.' },
  { icon: Wallet, title: 'Revenue & expenses', text: 'See what you actually earned. Only completed jobs count as revenue.' },
  { icon: LayoutDashboard, title: 'Clear dashboard', text: 'Your week, your money and what needs attention, at a glance.' },
  { icon: Smartphone, title: 'Made for your phone', text: 'Works great on mobile, so you can update a job right from the driveway.' },
]

const FAQ = [
  { q: 'Who is CleanFlow for?', a: 'Independent residential cleaners who run their own business and are tired of juggling notebooks, spreadsheets and text threads.' },
  { q: 'Do I need to install anything?', a: 'No. CleanFlow runs in your web browser on your phone, tablet or computer.' },
  { q: 'How are quotes calculated?', a: 'You set a base price plus rates per bedroom, bathroom and square foot for each service type, and optional add-ons. The calculator shows every line so you know exactly how the price was built.' },
  { q: 'Does CleanFlow count cancelled jobs as income?', a: 'No. Revenue only includes appointments you mark as completed. Cancelled and no-show appointments are tracked but never counted as money earned.' },
  { q: 'Can I export my data?', a: 'Yes. You can download all of your records from Settings at any time.' },
  { q: 'Is there a team plan?', a: 'CleanFlow is built for solo cleaners first. Team features are on our roadmap.' },
]

export default function Landing() {
  const { session } = useStore()
  const [open, setOpen] = useState(0)

  return (
    <div className="landing">
      <header className="lp-nav">
        <div className="lp-container lp-nav-inner">
          <Logo />
          <nav className="lp-links hide-mobile">
            <a href="#features">Features</a>
            <a href="#pricing">Pricing</a>
            <a href="#faq">FAQ</a>
          </nav>
          <div className="btn-row">
            {session ? (
              <Link to="/app" className="btn btn-primary btn-sm">Open app</Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm">Log in</Link>
                <Link to="/signup" className="btn btn-primary btn-sm">Get started</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="lp-hero">
        <div className="lp-orb lp-orb-lime" aria-hidden="true" />
        <div className="lp-orb lp-orb-purple" aria-hidden="true" />
        <div className="lp-container lp-hero-inner">
          <span className="pill"><span className="pill-dot" /> Built for independent cleaners</span>
          <h1>Cleaning business management, <span className="grad-text">made simple.</span></h1>
          <p className="lp-lead">
            Clients, appointments, quotes and money — finally in one place.
            Stop running your business out of a notebook and a group chat.
          </p>
          <div className="btn-row lp-cta">
            <Link to="/signup" className="btn btn-primary btn-lg">Start free <ArrowRight size={18} /></Link>
            <a href="#features" className="btn btn-ghost btn-lg">See features</a>
          </div>
          <p className="fine-print">No credit card required.</p>

          <div className="lp-preview" aria-label="Product preview">
            <div className="lp-preview-bar"><i /><i /><i /></div>
            <div className="lp-preview-body">
              <div className="lpp-side">
                {['Dashboard', 'Clients', 'Calendar', 'Quotes', 'Finances'].map((l, i) => <span key={l} className={i === 0 ? 'on' : ''}>{l}</span>)}
              </div>
              <div className="lpp-main">
                <div className="lpp-stats">
                  <div><small>Upcoming</small><b>This week</b></div>
                  <div><small>Revenue</small><b>Completed jobs</b></div>
                  <div><small>Quotes</small><b>Pending</b></div>
                </div>
                <div className="lpp-list">
                  {[['Tue', '9:00 AM', 'Biweekly clean'], ['Wed', '1:30 PM', 'Deep clean'], ['Fri', '10:00 AM', 'Move-out clean']].map(([d, t, s]) => (
                    <div key={d} className="lpp-row"><span className="lpp-day">{d}</span><span>{t}</span><span className="muted">{s}</span><span className="lpp-badge">Scheduled</span></div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="lp-section">
        <div className="lp-container">
          <h2 className="lp-h2">Sound familiar?</h2>
          <div className="lp-pain">
            <div><NotebookPen /><p>Appointments scribbled in a paper notebook</p></div>
            <div><Sheet /><p>Prices and income spread across spreadsheets</p></div>
            <div><MessageSquare /><p>Client details buried in text messages</p></div>
          </div>
        </div>
      </section>

      <section className="lp-section" id="features">
        <div className="lp-container">
          <span className="eyebrow">Features</span>
          <h2 className="lp-h2">Everything you need. Nothing you don’t.</h2>
          <div className="lp-features">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="lp-feature">
                <span className="lp-feature-icon"><Icon size={20} /></span>
                <h3>{title}</h3>
                <p className="muted">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-section">
        <div className="lp-container">
          <span className="eyebrow">How it works</span>
          <h2 className="lp-h2">Up and running in minutes</h2>
          <ol className="lp-steps">
            <li><b>1</b><h3>Set up your business</h3><p className="muted">Name, contact info and timezone.</p></li>
            <li><b>2</b><h3>Add clients & prices</h3><p className="muted">Enter your regulars and your rates.</p></li>
            <li><b>3</b><h3>Book & get paid</h3><p className="muted">Schedule jobs, mark them done, watch your numbers.</p></li>
          </ol>
        </div>
      </section>

      <section className="lp-section" id="pricing">
        <div className="lp-container">
          <span className="eyebrow">Pricing</span>
          <h2 className="lp-h2">Simple, honest pricing</h2>
          <p className="muted lp-sub">Pricing is planned and may change before launch.</p>
          <div className="plan-grid lp-plans">
            {PLANS.map((p) => (
              <div key={p.id} className={`plan ${p.id === 'starter' ? 'plan-featured' : ''}`}>
                <div className="row-between"><h3>{p.name}</h3>{p.soon ? <span className="tag">Coming soon</span> : <span className="tag tag-lime">Solo cleaners</span>}</div>
                <div className="plan-price">${p.price}<span>/month</span></div>
                <p className="muted">{p.blurb}</p>
                <ul>{p.features.map((f) => <li key={f}><Check size={16} /> {f}</li>)}</ul>
                <Link to="/signup" className={`btn btn-block ${p.soon ? 'btn-ghost' : 'btn-primary'}`}>{p.soon ? 'Join the free preview' : 'Start free'}</Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-section" id="faq">
        <div className="lp-container lp-narrow">
          <span className="eyebrow">FAQ</span>
          <h2 className="lp-h2">Questions, answered</h2>
          <div className="faq">
            {FAQ.map((f, i) => (
              <div key={f.q} className={`faq-item ${open === i ? 'open' : ''}`}>
                <button onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
                  {f.q} <ChevronDown size={18} />
                </button>
                {open === i && <p className="muted">{f.a}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-section">
        <div className="lp-container">
          <div className="lp-final">
            <h2>Ready to get organized?</h2>
            <p>Set up your cleaning business in CleanFlow today.</p>
            <Link to="/signup" className="btn btn-primary btn-lg">Create free account <ArrowRight size={18} /></Link>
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
