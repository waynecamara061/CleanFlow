import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation, Link } from 'react-router-dom'
import { useStore } from './context/StoreContext.jsx'
import AppLayout from './components/AppLayout.jsx'
import Landing from './pages/Landing.jsx'
import { ForgotPassword, Login, Signup } from './pages/Auth.jsx'
import Onboarding from './pages/Onboarding.jsx'
import { translate as t } from './i18n/lang.js'

// App pages are code-split so the landing page loads fast.
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'))
const Clients = lazy(() => import('./pages/Clients.jsx').then((m) => ({ default: m.Clients })))
const ClientDetail = lazy(() => import('./pages/Clients.jsx').then((m) => ({ default: m.ClientDetail })))
const Appointments = lazy(() => import('./pages/Appointments.jsx'))
const Calendar = lazy(() => import('./pages/Calendar.jsx'))
const Quotes = lazy(() => import('./pages/Quotes.jsx'))
const Finances = lazy(() => import('./pages/Finances.jsx'))
const Settings = lazy(() => import('./pages/Settings.jsx'))
const Admin = lazy(() => import('./pages/Admin.jsx'))

function RequireAuth({ children, needsBusiness = true }) {
  const { session, data } = useStore()
  const location = useLocation()
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (session.role === 'admin') return <Navigate to="/admin" replace />
  if (needsBusiness && !data?.business) return <Navigate to="/onboarding" replace />
  if (!needsBusiness && data?.business) return <Navigate to="/app" replace />
  return children
}

function GuestOnly({ children }) {
  const { session } = useStore()
  if (!session) return children
  return <Navigate to={session.role === 'admin' ? '/admin' : '/app'} replace />
}

// UI gate only. Real enforcement must live on the backend (Supabase RLS / server checks).
function RequireAdmin({ children }) {
  const { session } = useStore()
  if (!session) return <Navigate to="/login" replace state={{ from: '/admin' }} />
  if (session.role !== 'admin') return <Navigate to="/app" replace />
  return children
}

function NotFound() {
  return (
    <div className="auth-page">
      <div className="auth-card center">
        <h1>{t('notFound.title')}</h1>
        <p className="muted">{t('notFound.text')}</p>
        <Link to="/" className="btn btn-primary">{t('notFound.home')}</Link>
      </div>
    </div>
  )
}

const Loading = () => <div className="page-loading"><span className="spinner" aria-label={t('common.loading')} /></div>

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
      <Route path="/signup" element={<GuestOnly><Signup /></GuestOnly>} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/onboarding" element={<RequireAuth needsBusiness={false}><Onboarding /></RequireAuth>} />
      <Route path="/app" element={<RequireAuth><AppLayout /></RequireAuth>}>
        <Route index element={<Suspense fallback={<Loading />}><Dashboard /></Suspense>} />
        <Route path="clients" element={<Suspense fallback={<Loading />}><Clients /></Suspense>} />
        <Route path="clients/:id" element={<Suspense fallback={<Loading />}><ClientDetail /></Suspense>} />
        <Route path="appointments" element={<Suspense fallback={<Loading />}><Appointments /></Suspense>} />
        <Route path="calendar" element={<Suspense fallback={<Loading />}><Calendar /></Suspense>} />
        <Route path="quotes" element={<Suspense fallback={<Loading />}><Quotes /></Suspense>} />
        <Route path="finances" element={<Suspense fallback={<Loading />}><Finances /></Suspense>} />
        <Route path="settings" element={<Suspense fallback={<Loading />}><Settings /></Suspense>} />
      </Route>
      <Route path="/admin" element={<RequireAdmin><Suspense fallback={<Loading />}><Admin /></Suspense></RequireAdmin>} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
