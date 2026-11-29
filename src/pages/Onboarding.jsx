import { useNavigate } from 'react-router-dom'
import { useStore } from '../context/StoreContext.jsx'
import { Logo } from '../components/ui.jsx'
import BusinessForm from '../components/BusinessForm.jsx'
import { translate as t } from '../i18n/lang.js'
import { LangToggle } from '../i18n/index.jsx'

export default function Onboarding() {
  const { session, actions } = useStore()
  const navigate = useNavigate()

  return (
    <div className="auth-page">
      <div className="auth-glow" aria-hidden="true" />
      <div className="auth-card auth-card-wide">
        <div className="row-between"><Logo /><LangToggle /></div>
        <span className="eyebrow">{t('onb.step')}</span>
        <h1>{t('onb.title')}</h1>
        <p className="muted">{t('onb.text')}</p>
        <BusinessForm
          initial={{ email: session?.email }}
          submitLabel={t('onb.continue')}
          onSubmit={(business) => {
            actions.setBusiness({ ...business, currency: 'USD' })
            navigate('/app', { replace: true })
          }}
        />
      </div>
    </div>
  )
}
