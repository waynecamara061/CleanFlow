import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Users, Building2, Contact, CalendarClock, DollarSign, FileText, Search, Eye, Trash2, LogOut, ShieldCheck, Languages, KeyRound,
} from 'lucide-react'
import { useStore } from '../context/StoreContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { ConfirmDialog, EmptyState, Field, Logo, Modal, StatCard } from '../components/ui.jsx'
import { passwordStrength } from '../lib/format.js'

/* ---------------- i18n (admin panel only) ---------------- */

const STRINGS = {
  en: {
    title: 'Platform admin',
    subtitle: 'Every CleanFlow account and business in one place.',
    preview: 'Preview mode — this panel only sees accounts created in this browser.',
    accounts: 'Accounts', businesses: 'Businesses set up', clients: 'Clients', appointments: 'Appointments',
    revenue: 'Revenue (completed)', quotes: 'Quotes',
    search: 'Search by email, name or business',
    colAccount: 'Account', colBusiness: 'Business', colCreated: 'Created', colClients: 'Clients', colAppts: 'Appts', colRevenue: 'Revenue',
    noBusiness: 'Onboarding not finished',
    emptyTitle: 'No accounts yet', emptyText: 'Accounts appear here as soon as someone signs up.',
    noResults: 'No accounts match your search.',
    view: 'View', delete: 'Delete', logout: 'Log out', settings: 'Admin settings',
    details: 'Account details', owner: 'Owner', email: 'Email', phone: 'Phone', address: 'Address', timezone: 'Timezone',
    completed: 'Completed', scheduled: 'Scheduled', expenses: 'Expenses', recent: 'Recent activity', noActivity: 'No activity yet.',
    deleteTitle: 'Delete this account?',
    deleteMsg: (e) => `This permanently removes ${e} and all of its business data. This can’t be undone.`,
    deleted: 'Account deleted',
    changePw: 'Change admin password', currentPw: 'Current password', newPw: 'New password', confirmPw: 'Confirm new password',
    savePw: 'Update password', pwSaved: 'Password updated', pwWeak: 'Use at least 8 characters with letters and numbers.',
    pwMismatch: 'New passwords don’t match.', defaultPwWarn: 'Still using the default password (admin1234)? Change it here.', pwWrong: 'Current password is incorrect.',
    close: 'Close', cancel: 'Cancel', language: 'Language',
  },
  pt: {
    title: 'Admin da plataforma',
    subtitle: 'Todas as contas e negócios do CleanFlow em um só lugar.',
    preview: 'Modo de pré-visualização — este painel só enxerga contas criadas neste navegador.',
    accounts: 'Contas', businesses: 'Negócios configurados', clients: 'Clientes', appointments: 'Agendamentos',
    revenue: 'Receita (concluídos)', quotes: 'Orçamentos',
    search: 'Buscar por e-mail, nome ou negócio',
    colAccount: 'Conta', colBusiness: 'Negócio', colCreated: 'Criada em', colClients: 'Clientes', colAppts: 'Agend.', colRevenue: 'Receita',
    noBusiness: 'Onboarding não concluído',
    emptyTitle: 'Nenhuma conta ainda', emptyText: 'As contas aparecem aqui assim que alguém se cadastra.',
    noResults: 'Nenhuma conta encontrada.',
    view: 'Ver', delete: 'Excluir', logout: 'Sair', settings: 'Configurações do admin',
    details: 'Detalhes da conta', owner: 'Responsável', email: 'E-mail', phone: 'Telefone', address: 'Endereço', timezone: 'Fuso horário',
    completed: 'Concluídos', scheduled: 'Agendados', expenses: 'Despesas', recent: 'Atividade recente', noActivity: 'Nenhuma atividade ainda.',
    deleteTitle: 'Excluir esta conta?',
    deleteMsg: (e) => `Isso remove ${e} e todos os dados do negócio permanentemente. Não é possível desfazer.`,
    deleted: 'Conta excluída',
    changePw: 'Alterar senha do admin', currentPw: 'Senha atual', newPw: 'Nova senha', confirmPw: 'Confirmar nova senha',
    savePw: 'Atualizar senha', pwSaved: 'Senha atualizada', pwWeak: 'Use pelo menos 8 caracteres com letras e números.',
    pwMismatch: 'As senhas não coincidem.', defaultPwWarn: 'Ainda usando a senha padrão (admin1234)? Altere aqui.', pwWrong: 'Senha atual incorreta.',
    close: 'Fechar', cancel: 'Cancelar', language: 'Idioma',
  },
}

const LANG_KEY = 'cleanflow:admin-lang'
const LOCALES = { en: 'en-US', pt: 'pt-BR' }

function useAdminLang() {
  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY)
      if (saved === 'en' || saved === 'pt') return saved
    } catch { /* ignore */ }
    return navigator.language?.toLowerCase().startsWith('pt') ? 'pt' : 'en'
  })
  const setLang = (l) => {
    setLangState(l)
    try { localStorage.setItem(LANG_KEY, l) } catch { /* ignore */ }
  }
  return [lang, setLang]
}

/* ---------------- Page ---------------- */

export default function Admin() {
  const { admin, auth } = useStore()
  const navigate = useNavigate()
  const toast = useToast()
  const [lang, setLang] = useAdminLang()
  const t = STRINGS[lang]
  const locale = LOCALES[lang]
  const [query, setQuery] = useState('')
  const [viewing, setViewing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [showSettings, setShowSettings] = useState(false)

  const money = (cents) => new Intl.NumberFormat(locale, { style: 'currency', currency: 'USD' }).format((cents || 0) / 100)
  const date = (iso) => (iso ? new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(iso)) : '—')

  // admin.version changes whenever accounts change, so the list is re-read.
  const accounts = useMemo(() => {
    return admin.listAccounts().map((a) => {
      const d = a.data
      const completed = d.appointments.filter((x) => x.status === 'completed')
      return {
        ...a,
        name: d.profile?.fullName || '',
        business: d.business,
        clients: d.clients.filter((c) => !c.deletedAt).length,
        appointments: d.appointments.length,
        completed: completed.length,
        scheduled: d.appointments.filter((x) => x.status === 'scheduled').length,
        revenue: completed.reduce((s, x) => s + x.price, 0),
        expenses: d.expenses.reduce((s, x) => s + x.amount, 0),
        quotes: d.quotes.length,
      }
    }).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [admin.version, admin])

  const totals = useMemo(() => ({
    accounts: accounts.length,
    businesses: accounts.filter((a) => a.business).length,
    clients: accounts.reduce((s, a) => s + a.clients, 0),
    appointments: accounts.reduce((s, a) => s + a.appointments, 0),
    revenue: accounts.reduce((s, a) => s + a.revenue, 0),
    quotes: accounts.reduce((s, a) => s + a.quotes, 0),
  }), [accounts])

  const q = query.trim().toLowerCase()
  const filtered = accounts.filter((a) => !q || [a.email, a.name, a.business?.name].some((v) => v?.toLowerCase().includes(q)))
  const current = viewing && accounts.find((a) => a.email === viewing)

  return (
    <div className="admin-shell">
      <header className="admin-top">
        <div className="admin-top-inner">
          <div className="btn-row">
            <Logo to="/admin" />
            <span className="tag tag-purple"><ShieldCheck size={13} /> Admin</span>
          </div>
          <div className="btn-row">
            <div className="lang-toggle" role="group" aria-label={t.language}>
              <Languages size={16} />
              <button className={lang === 'pt' ? 'active' : ''} onClick={() => setLang('pt')} aria-pressed={lang === 'pt'}>PT</button>
              <button className={lang === 'en' ? 'active' : ''} onClick={() => setLang('en')} aria-pressed={lang === 'en'}>EN</button>
            </div>
            <button className="icon-btn" onClick={() => setShowSettings(true)} aria-label={t.settings} title={t.settings}><KeyRound size={18} /></button>
            <button className="btn btn-ghost btn-sm" onClick={() => { auth.logOut(); navigate('/login') }}>
              <LogOut size={16} /> <span className="hide-mobile">{t.logout}</span>
            </button>
          </div>
        </div>
      </header>
      <div className="preview-banner admin-banner">{t.preview}</div>

      <main className="content">
        <header className="page-header">
          <div>
            <h1>{t.title}</h1>
            <p className="muted">{t.subtitle}</p>
          </div>
        </header>

        <section className="stats-grid admin-stats">
          <StatCard icon={Users} label={t.accounts} value={totals.accounts} />
          <StatCard icon={Building2} label={t.businesses} value={totals.businesses} accent="purple" />
          <StatCard icon={Contact} label={t.clients} value={totals.clients} />
          <StatCard icon={CalendarClock} label={t.appointments} value={totals.appointments} accent="purple" />
          <StatCard icon={DollarSign} label={t.revenue} value={money(totals.revenue)} />
          <StatCard icon={FileText} label={t.quotes} value={totals.quotes} accent="purple" />
        </section>

        <div className="toolbar">
          <div className="search">
            <Search size={16} />
            <input placeholder={t.search} value={query} onChange={(e) => setQuery(e.target.value)} aria-label={t.search} />
          </div>
        </div>

        <div className="card card-flush">
          {accounts.length === 0 ? (
            <EmptyState icon={Users} title={t.emptyTitle} text={t.emptyText} />
          ) : filtered.length === 0 ? (
            <EmptyState icon={Search} title={t.noResults} />
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>{t.colAccount}</th>
                  <th className="hide-mobile">{t.colBusiness}</th>
                  <th className="hide-tablet">{t.colCreated}</th>
                  <th className="hide-mobile">{t.colClients}</th>
                  <th className="hide-mobile">{t.colAppts}</th>
                  <th>{t.colRevenue}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filtered.map((a) => (
                  <tr key={a.email}>
                    <td>
                      <div className="client-cell">
                        <span className="avatar">{(a.name || a.email)[0].toUpperCase()}</span>
                        <span><strong>{a.name || '—'}</strong><small className="muted">{a.email}</small></span>
                      </div>
                    </td>
                    <td className="hide-mobile">
                      {a.business ? (
                        <span className="stacked"><strong>{a.business.name}</strong><small className="muted">{[a.business.city, a.business.state].filter(Boolean).join(', ')}</small></span>
                      ) : <span className="badge badge-no_show">{t.noBusiness}</span>}
                    </td>
                    <td className="hide-tablet">{date(a.createdAt)}</td>
                    <td className="hide-mobile">{a.clients}</td>
                    <td className="hide-mobile">{a.appointments}</td>
                    <td className="money">{money(a.revenue)}</td>
                    <td>
                      <div className="btn-row nowrap">
                        <button className="icon-btn" onClick={() => setViewing(a.email)} aria-label={`${t.view} ${a.email}`} title={t.view}><Eye size={17} /></button>
                        <button className="icon-btn" onClick={() => setDeleting(a.email)} aria-label={`${t.delete} ${a.email}`} title={t.delete}><Trash2 size={17} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>

      {current && (
        <Modal open onClose={() => setViewing(null)} title={t.details} size="lg"
          footer={<button className="btn btn-ghost" onClick={() => setViewing(null)}>{t.close}</button>}>
          <dl className="details">
            <dt>{t.owner}</dt><dd>{current.name || '—'}</dd>
            <dt>{t.email}</dt><dd>{current.email}</dd>
            <dt>{t.colCreated}</dt><dd>{date(current.createdAt)}</dd>
            <dt>{t.colBusiness}</dt><dd>{current.business?.name || t.noBusiness}</dd>
            {current.business && (
              <>
                <dt>{t.phone}</dt><dd>{current.business.phone || '—'}</dd>
                <dt>{t.address}</dt><dd>{[current.business.address, current.business.city, current.business.state, current.business.zip].filter(Boolean).join(', ') || '—'}</dd>
                <dt>{t.timezone}</dt><dd>{current.business.timezone}</dd>
              </>
            )}
          </dl>
          <div className="mini-stats admin-mini">
            <div><span className="muted">{t.clients}</span><strong>{current.clients}</strong></div>
            <div><span className="muted">{t.scheduled}</span><strong>{current.scheduled}</strong></div>
            <div><span className="muted">{t.completed}</span><strong>{current.completed}</strong></div>
            <div><span className="muted">{t.revenue}</span><strong>{money(current.revenue)}</strong></div>
            <div><span className="muted">{t.expenses}</span><strong>{money(current.expenses)}</strong></div>
            <div><span className="muted">{t.quotes}</span><strong>{current.quotes}</strong></div>
          </div>
          <h3 className="admin-sub">{t.recent}</h3>
          {current.data.activity.length === 0 ? <p className="muted">{t.noActivity}</p> : (
            <ul className="activity">
              {current.data.activity.slice(0, 8).map((x) => (
                <li key={x.id}><span className="activity-dot" /> <span>{x.text}</span> <time className="muted">{date(x.at)}</time></li>
              ))}
            </ul>
          )}
        </Modal>
      )}

      <ConfirmDialog open={Boolean(deleting)} title={t.deleteTitle} confirmLabel={t.delete}
        message={deleting ? t.deleteMsg(deleting) : ''}
        onCancel={() => setDeleting(null)}
        onConfirm={() => { admin.deleteAccount(deleting); setDeleting(null); toast(t.deleted) }} />

      {showSettings && <AdminSettings t={t} onClose={() => setShowSettings(false)} />}
    </div>
  )
}

function AdminSettings({ t, onClose }) {
  const { auth } = useStore()
  const toast = useToast()
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' })
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    if (pw.next.length < 8 || passwordStrength(pw.next).level < 2) return setError(t.pwWeak)
    if (pw.next !== pw.confirm) return setError(t.pwMismatch)
    try {
      await auth.changePassword(pw.current, pw.next)
      toast(t.pwSaved)
      onClose()
    } catch {
      setError(t.pwWrong)
    }
  }

  return (
    <Modal open onClose={onClose} title={t.changePw} size="sm"
      footer={<><button className="btn btn-ghost" onClick={onClose}>{t.cancel}</button><button className="btn btn-primary" form="admin-pw">{t.savePw}</button></>}>
      <form id="admin-pw" className="stack" onSubmit={submit} noValidate>
        <div className="alert alert-info">{t.defaultPwWarn}</div>
        {error && <div className="alert alert-error">{error}</div>}
        <Field label={t.currentPw}><input type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></Field>
        <Field label={t.newPw}><input type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></Field>
        <Field label={t.confirmPw}><input type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} /></Field>
      </form>
    </Modal>
  )
}
