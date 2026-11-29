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
      <PageHeader title="Finances" subtitle="Revenue counts completed appointments only. Profit = revenue − expenses."
        actions={<button className="btn btn-primary" onClick={() => setParams({ new: '1' })}><Plus size={16} /> New expense</button>} />

      <div className="toolbar toolbar-wrap">
        <select value={preset} onChange={(e) => setPreset(e.target.value)} aria-label="Date range">
          <option value="month">This month</option>
          <option value="last_month">Last month</option>
          <option value="last_3">Last 3 months</option>
          <option value="ytd">Year to date</option>
          <option value="all">All time</option>
          <option value="custom">Custom range</option>
        </select>
        {preset === 'custom' && (
          <>
            <input type="date" value={custom.from} onChange={(e) => setCustom({ ...custom, from: e.target.value })} aria-label="From" />
            <input type="date" value={custom.to} onChange={(e) => setCustom({ ...custom, to: e.target.value })} aria-label="To" />
          </>
        )}
        <span className="muted small">{from ? `${formatDate(from)} – ${formatDate(to)}` : 'All time'}</span>
      </div>

      <section className="stats-grid stats-4">
        <StatCard icon={TrendingUp} label="Revenue" value={formatUSD(totals.revenue)} />
        <StatCard icon={TrendingDown} label="Expenses" value={formatUSD(totals.expenses)} accent="purple" />
        <StatCard icon={PiggyBank} label="Estimated profit" value={formatUSD(totals.profit)} hint="Before taxes" />
        <StatCard icon={CheckCircle2} label="Completed jobs" value={totals.jobs} accent="purple" />
      </section>

      <div className="grid-2">
        <section className="card">
          <div className="card-head"><h2>Last 6 months</h2></div>
          {series.every((m) => !m.revenue && !m.expenses)
            ? <p className="muted">Not enough data yet. Complete appointments and log expenses to see trends.</p>
            : (
              <>
                <RevenueChart series={series} />
                <table className="table table-compact">
                  <thead><tr><th>Month</th><th>Revenue</th><th>Expenses</th><th>Profit</th></tr></thead>
                  <tbody>{series.map((m) => (
                    <tr key={m.key}><td>{m.label}</td><td>{formatUSD(m.revenue)}</td><td>{formatUSD(m.expenses)}</td><td className={m.profit < 0 ? 'neg' : ''}>{formatUSD(m.profit)}</td></tr>
                  ))}</tbody>
                </table>
              </>
            )}
        </section>
        <section className="card">
          <div className="card-head"><h2>Expenses by category</h2></div>
          {totals.byCategory.length === 0 ? <p className="muted">No expenses in this period.</p> : (
            <ul className="cat-bars">
              {totals.byCategory.map(([cat, amt]) => (
                <li key={cat}>
                  <div className="row-between"><span>{cat}</span><span className="money">{formatUSD(amt)}</span></div>
                  <div className="progress progress-purple"><span style={{ width: `${(amt / totals.expenses) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card card-flush">
        <div className="card-head card-head-pad"><h2>Expenses</h2></div>
        {list.length === 0 ? (
          <EmptyState icon={Receipt} title="No expenses in this period" text="Track supplies, gas and equipment to see your real profit."
            action={<button className="btn btn-primary btn-sm" onClick={() => setParams({ new: '1' })}><Plus size={16} /> Log expense</button>} />
        ) : (
          <table className="table">
            <thead><tr><th>Date</th><th>Description</th><th className="hide-mobile">Category</th><th>Amount</th><th /></tr></thead>
            <tbody>
              {list.map((e) => (
                <tr key={e.id}>
                  <td>{formatDate(e.date)}</td>
                  <td>{e.description}{e.notes && <small className="muted block">{e.notes}</small>}</td>
                  <td className="hide-mobile"><span className="tag">{e.category}</span></td>
                  <td className="money">{formatUSD(e.amount)}</td>
                  <td>
                    <div className="btn-row nowrap">
                      <button className="icon-btn" aria-label="Edit expense" onClick={() => setEditing(e)}><Pencil size={17} /></button>
                      <button className="icon-btn" aria-label="Delete expense" onClick={() => setToDelete(e)}><Trash2 size={17} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {(creating || editing) && <ExpenseForm open expense={editing} onClose={() => { setEditing(null); setParams({}) }} />}
      <ConfirmDialog open={Boolean(toDelete)} title="Delete this expense?" message="This can’t be undone."
        onCancel={() => setToDelete(null)}
        onConfirm={() => { actions.remove('expenses', toDelete.id, 'Expense deleted'); toast('Expense deleted'); setToDelete(null) }} />
    </>
  )
}
