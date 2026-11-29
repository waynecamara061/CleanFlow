import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Users, CalendarClock, CalendarDays, Calculator, Wallet, Settings, LogOut, Plus, Menu, X,
} from 'lucide-react'
import { useStore } from '../context/StoreContext.jsx'
import { Logo } from './ui.jsx'
import { initials } from '../lib/format.js'

const NAV = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/app/clients', label: 'Clients', icon: Users },
  { to: '/app/appointments', label: 'Appointments', icon: CalendarClock },
  { to: '/app/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/app/quotes', label: 'Quotes', icon: Calculator },
  { to: '/app/finances', label: 'Finances', icon: Wallet },
  { to: '/app/settings', label: 'Settings', icon: Settings },
]
const MOBILE_NAV = [NAV[0], NAV[3], NAV[1], NAV[4]]

export default function AppLayout() {
  const { data, session, auth } = useStore()
  const navigate = useNavigate()
  const [drawer, setDrawer] = useState(false)
  const name = data?.profile?.fullName || session?.email

  const logout = () => {
    auth.logOut()
    navigate('/login')
  }

  const links = (onClick) =>
    NAV.map(({ to, label, icon: Icon, end }) => (
      <NavLink key={to} to={to} end={end} className="nav-link" onClick={onClick}>
        <Icon size={18} />
        <span>{label}</span>
      </NavLink>
    ))

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-top">
          <Logo to="/app" />
        </div>
        <nav className="sidebar-nav" aria-label="Main">{links()}</nav>
        <div className="sidebar-foot">
          <div className="user-chip">
            <span className="avatar">{initials(name)}</span>
            <div className="user-meta">
              <strong>{data?.business?.name}</strong>
              <span>{session?.email}</span>
            </div>
          </div>
          <button className="nav-link" onClick={logout}>
            <LogOut size={18} />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <button className="icon-btn only-mobile" onClick={() => setDrawer(true)} aria-label="Open menu">
            <Menu size={20} />
          </button>
          <div className="only-mobile"><Logo to="/app" /></div>
          <div className="topbar-title hide-mobile">{data?.business?.name}</div>
          <div className="topbar-actions">
            <button className="btn btn-primary btn-sm" onClick={() => navigate('/app/appointments?new=1')}>
              <Plus size={16} /> <span className="hide-mobile">New appointment</span>
            </button>
          </div>
        </header>
        <div className="preview-banner">
          Preview mode — your data is saved only in this browser.
        </div>
        <main className="content">
          <Outlet />
        </main>
      </div>

      <nav className="bottom-nav" aria-label="Quick">
        {MOBILE_NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end}>
            <Icon size={20} />
            <span>{label}</span>
          </NavLink>
        ))}
        <button onClick={() => setDrawer(true)}>
          <Menu size={20} />
          <span>More</span>
        </button>
      </nav>

      {drawer && (
        <div className="drawer-backdrop" onClick={() => setDrawer(false)}>
          <div className="drawer" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Menu">
            <div className="drawer-head">
              <Logo to="/app" />
              <button className="icon-btn" onClick={() => setDrawer(false)} aria-label="Close menu"><X size={20} /></button>
            </div>
            <nav className="sidebar-nav">{links(() => setDrawer(false))}</nav>
            <button className="nav-link" onClick={logout}><LogOut size={18} /><span>Log out</span></button>
          </div>
        </div>
      )}
    </div>
  )
}
