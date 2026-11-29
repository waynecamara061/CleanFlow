import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus, TrendingUp, TrendingDown, PiggyBank, CheckCircle2, Pencil, Trash2, Receipt } from 'lucide-react'
import { useBusiness } from '../hooks/useBusiness.js'
import { useToast } from '../context/ToastContext.jsx'
import { ConfirmDialog, EmptyState, PageHeader, StatCard } from '../components/ui.jsx'
import { ExpenseForm } from '../components/forms.jsx'
import RevenueChart from '../components/RevenueChart.jsx'
import { addMonths, endOfMonth, formatDate, startOfMonth } from '../lib/dates.js'
import { expensesCents, monthlySeries, revenueCents } from '../lib/finance.js'
import { formatUSD } from '../lib/money.js'
import { categoryLabel } from '../lib/constants.js'
import { translate as t } from '../i18n/lang.js'

function rangeFor(preset, today) {
  switch (preset) {
    case 'last_month': { const m = addMonths(today, -1); return [startOfMonth(m), endOfMonth(m)] }
    case 'last_3': return [startOfMonth(addMonths(today, -2)), endOfMonth(today)]
    case 'ytd': return [`${today.slice(0, 4)}-01-01`, today]
    case 'all': return ['', '']
    default: return [startOfMonth(today), endOfMonth(today)]
  }
}

export default function Finances() {
  const { data, actions, today } = useBusiness()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const [preset, setPreset] = useState('month')
  const [custom, setCustom] = useState({ from: startOfMonth(today), to: today })
  const [editing, setEditing] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const [from, to] = preset === 'custom' ? [custom.from, custom.to] : rangeFor(preset, today)

  const totals = useMemo(() => {
    const revenue = revenueCents(data.appointments, from, to)
    const expenses = expensesCents(data.expenses, from, to)
    const jobs = data.appointments.filter((a) => a.status === 'completed' && (!from || a.date >= from) && (!to || a.date <= to)).length
    const byCategory = {}
    for (const e of data.expenses) if ((!from || e.date >= from) && (!to || e.date <= to)) byCategory[e.category] = (byCategory[e.category] ?? 0) + e.amount
    return { revenue, expenses, profit: revenue - expenses, jobs, byCategory: Object.entries(byCategory).sort((a, b) => b[1] - a[1]) }
  }, [data.appointments, data.expenses, from, to])

  const series = useMemo(() => monthlySeries(data.appointments, data.expenses, today, 6), [data.appointments, data.expenses, today])
  const list = useMemo(
    () => data.expenses.filter((e) => (!from || e.date >= from) && (!to || e.date <= to)).sort((a, b) => b.date.localeCompare(a.date)),
    [data.expenses, from, to],
  )
  const creating = params.get('new') === '1'

  return (
    <>
      <PageHeader title={t('nav.finances')} subtitle={t('fin.subtitle')}
        actions={<button className="btn btn-primary" onClick={() => setParams({ new: '1' })}><Plus size={16} /> {t('expense.new')}</button>} />

      <div className="toolbar toolbar-wrap">
        <select value={preset} onChange={(e) => setPreset(e.target.value)} aria-label={t('common.dateRange')}>
          <option value="month">{t('fin.range.month')}</option>
          <option value="last_month">{t('fin.range.lastMonth')}</option>
          <option value="last_3">{t('fin.range.last3')}</option>
          <option value="ytd">{t('fin.range.ytd')}</option>
          <option value="all">{t('fin.range.all')}</option>
          <option value="custom">{t('common.customRange')}</option>
        </select>
        {preset === 'custom' && (
          <>
            <input type="date" value={custom.from} onChange={(e) => setCustom({ ...custom, from: e.target.value })} aria-label={t('common.from')} />
            <input type="date" value={custom.to} onChange={(e) => setCustom({ ...custom, to: e.target.value })} aria-label={t('common.to')} />
          </>
        )}
        <span className="muted small">{from ? `${formatDate(from)} – ${formatDate(to)}` : t('fin.range.all')}</span>
      </div>

      <section className="stats-grid stats-4">
        <StatCard icon={TrendingUp} label={t('fin.revenue')} value={formatUSD(totals.revenue)} />
        <StatCard icon={TrendingDown} label={t('fin.expenses')} value={formatUSD(totals.expenses)} accent="purple" />
        <StatCard icon={PiggyBank} label={t('fin.profit')} value={formatUSD(totals.profit)} hint={t('fin.beforeTaxes')} />
        <StatCard icon={CheckCircle2} label={t('fin.completedJobs')} value={totals.jobs} accent="purple" />
      </section>

      <div className="grid-2">
        <section className="card">
          <div className="card-head"><h2>{t('fin.last6')}</h2></div>
          {series.every((m) => !m.revenue && !m.expenses)
            ? <p className="muted">{t('fin.notEnough')}</p>
            : (
              <>
                <RevenueChart series={series} />
                <table className="table table-compact">
                  <thead><tr><th>{t('fin.month')}</th><th>{t('fin.revenue')}</th><th>{t('fin.expenses')}</th><th>{t('fin.profitShort')}</th></tr></thead>
                  <tbody>{series.map((m) => (
                    <tr key={m.key}><td>{m.label}</td><td>{formatUSD(m.revenue)}</td><td>{formatUSD(m.expenses)}</td><td className={m.profit < 0 ? 'neg' : ''}>{formatUSD(m.profit)}</td></tr>
                  ))}</tbody>
                </table>
              </>
            )}
        </section>
        <section className="card">
          <div className="card-head"><h2>{t('fin.byCategory')}</h2></div>
          {totals.byCategory.length === 0 ? <p className="muted">{t('fin.noExpensesPeriod')}</p> : (
            <ul className="cat-bars">
              {totals.byCategory.map(([cat, amt]) => (
                <li key={cat}>
                  <div className="row-between"><span>{categoryLabel(cat)}</span><span className="money">{formatUSD(amt)}</span></div>
                  <div className="progress progress-purple"><span style={{ width: `${(amt / totals.expenses) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card card-flush">
        <div className="card-head card-head-pad"><h2>{t('fin.expenses')}</h2></div>
        {list.length === 0 ? (
          <EmptyState icon={Receipt} title={t('fin.noExpensesPeriod')} text={t('fin.noExpensesText')}
            action={<button className="btn btn-primary btn-sm" onClick={() => setParams({ new: '1' })}><Plus size={16} /> {t('dash.qa.expense')}</button>} />
        ) : (
          <table className="table">
            <thead><tr><th>{t('field.date')}</th><th>{t('field.description')}</th><th className="hide-mobile">{t('field.category')}</th><th>{t('fin.amount')}</th><th /></tr></thead>
            <tbody>
              {list.map((e) => (
                <tr key={e.id}>
                  <td>{formatDate(e.date)}</td>
                  <td>{e.description}{e.notes && <small className="muted block">{e.notes}</small>}</td>
                  <td className="hide-mobile"><span className="tag">{categoryLabel(e.category)}</span></td>
                  <td className="money">{formatUSD(e.amount)}</td>
                  <td>
                    <div className="btn-row nowrap">
                      <button className="icon-btn" aria-label={t('expense.edit')} onClick={() => setEditing(e)}><Pencil size={17} /></button>
                      <button className="icon-btn" aria-label={t('common.delete')} onClick={() => setToDelete(e)}><Trash2 size={17} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {(creating || editing) && <ExpenseForm open expense={editing} onClose={() => { setEditing(null); setParams({}) }} />}
      <ConfirmDialog open={Boolean(toDelete)} title={t('expense.deleteTitle')} message={t('common.cantUndo')}
        onCancel={() => setToDelete(null)}
        onConfirm={() => { actions.remove('expenses', toDelete.id, ['activity.expenseDeleted']); toast(t('expense.toast.deleted')); setToDelete(null) }} />
    </>
  )
}
