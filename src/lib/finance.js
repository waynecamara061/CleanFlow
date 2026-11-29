import { localeFor } from '../i18n/lang.js'

/** Revenue only counts completed appointments (never scheduled, cancelled or no-show). */
export function revenueCents(appointments, from, to) {
  return appointments
    .filter((a) => a.status === 'completed' && (!from || a.date >= from) && (!to || a.date <= to))
    .reduce((acc, a) => acc + a.price, 0)
}

export function expensesCents(expenses, from, to) {
  return expenses
    .filter((e) => (!from || e.date >= from) && (!to || e.date <= to))
    .reduce((acc, e) => acc + e.amount, 0)
}

/** Monthly buckets for the last `count` months ending at the month of `endISO`. */
export function monthlySeries(appointments, expenses, endISO, count = 6) {
  const out = []
  const [y, m] = endISO.split('-').map(Number)
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(y, m - 1 - i, 1))
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
    const revenue = revenueCents(appointments.filter((a) => a.date.startsWith(key)))
    const expenses_ = expensesCents(expenses.filter((e) => e.date.startsWith(key)))
    out.push({
      key,
      label: new Intl.DateTimeFormat(localeFor(), { month: 'short', timeZone: 'UTC' }).format(d),
      revenue, expenses: expenses_, profit: revenue - expenses_,
    })
  }
  return out
}
