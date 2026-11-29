import { formatUSD } from './money.js'
import { localeFor, translate } from '../i18n/lang.js'

/**
 * Transparent, integer-cents quote calculation.
 * settings: { base, bedroom, bathroom, sqft } in cents (sqft = cents per square foot)
 * addons: [{ id, name, price }] — only the selected ones
 */
export function calculateQuote({ settings, sqft = 0, bedrooms = 0, bathrooms = 0, addons = [] }) {
  const s = settings || { base: 0, bedroom: 0, bathroom: 0, sqft: 0 }
  const n = (v) => Math.max(0, Math.floor(Number(v) || 0))
  const beds = n(bedrooms)
  const baths = n(bathrooms)
  const area = n(sqft)
  const lines = [
    { label: translate('quote.line.base'), amount: s.base },
    { label: translate('quote.line.bedrooms', { n: beds, rate: formatUSD(s.bedroom) }), amount: beds * s.bedroom },
    { label: translate('quote.line.bathrooms', { n: baths, rate: formatUSD(s.bathroom) }), amount: baths * s.bathroom },
    { label: translate('quote.line.sqft', { n: area.toLocaleString(localeFor()), rate: s.sqft }), amount: area * s.sqft },
    ...addons.map((a) => ({ label: a.name, amount: a.price, addon: true })),
  ]
  const total = lines.reduce((acc, l) => acc + l.amount, 0)
  return { lines, total }
}

/** Rough labor estimate: 1 hour per 600 sq ft, min 2h; deep/move-in/out add 50%. Rounded to 0.5h. */
export function estimateHours({ serviceType, sqft = 0 }) {
  const base = Math.max(2, (Number(sqft) || 0) / 600)
  const factor = serviceType === 'standard' ? 1 : 1.5
  return Math.round(base * factor * 2) / 2
}
