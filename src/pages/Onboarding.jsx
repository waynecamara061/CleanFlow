import { useNavigate } from 'react-router-dom'
import { useStore } from '../context/StoreContext.jsx'
import { Logo } from '../components/ui.jsx'
import BusinessForm from '../components/BusinessForm.jsx'

export default function Onboarding() {
  const { session, actions } = useStore()
  const navigate = useNavigate()

  return (
    <div className="auth-page">
      <div className="auth-glow" aria-hidden="true" />
      <div className="auth-card auth-card-wide">
        <Logo />
        <span className="eyebrow">Step 1 of 1</span>
        <h1>Set up your business</h1>
        <p className="muted">This shows up on your quotes and keeps your schedule in the right timezone. You can change it anytime.</p>
        <BusinessForm
          initial={{ email: session?.email }}
          submitLabel="Continue to dashboard"
          onSubmit={(business) => {
            actions.setBusiness({ ...business, currency: 'USD' })
            navigate('/app', { replace: true })
          }}
        />
      </div>
    </div>
  )
}
