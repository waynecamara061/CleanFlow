import { formatUSD } from '../lib/money.js'
import { translate as t } from '../i18n/lang.js'

/** Lightweight grouped bar chart (revenue vs expenses) — no chart library needed. */
export default function RevenueChart({ series }) {
  const max = Math.max(1, ...series.flatMap((m) => [m.revenue, m.expenses]))
  return (
    <div className="chart">
      <div className="chart-legend">
        <span><i className="sw sw-lime" /> {t('fin.revenue')}</span>
        <span><i className="sw sw-purple" /> {t('fin.expenses')}</span>
      </div>
      <div className="chart-bars" role="img" aria-label={t('chart.aria')}>
        {series.map((m) => (
          <div className="chart-col" key={m.key} title={t('chart.tooltip', { month: m.label, revenue: formatUSD(m.revenue), expenses: formatUSD(m.expenses) })}>
            <div className="chart-pair">
              <span className="bar bar-lime" style={{ height: `${(m.revenue / max) * 100}%` }} />
              <span className="bar bar-purple" style={{ height: `${(m.expenses / max) * 100}%` }} />
            </div>
            <span className="chart-label">{m.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
