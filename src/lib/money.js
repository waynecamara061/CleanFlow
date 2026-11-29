// All money is stored as integer cents. Never use floats as the source of truth.

/** Parse a user-typed dollar amount ("1,234.5", "$12") into integer cents. Returns null if invalid. */
export function toCents(input) {
  if (typeof input === 'number') {
    if (!Number.isFinite(input)) return null
    input = input.toFixed(2)
  }
  const s = String(input ?? '').trim().replace(/[$,\s]/g, '')
  if (!/^\d+(\.\d{0,2})?$/.test(s)) return null
  const [whole, frac = ''] = s.split('.')
  return Number(whole) * 100 + Number((frac + '00').slice(0, 2))
}

/** Cents -> plain editable string ("12.50"). */
export function centsToInput(cents) {
  if (cents == null) return ''
  const sign = cents < 0 ? '-' : ''
  const abs = Math.abs(cents)
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`
}

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const usdShort = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })

/** Cents -> "$1,234.50" */
export function formatUSD(cents, { short = false } = {}) {
  const value = (cents ?? 0) / 100
  return short ? usdShort.format(value) : usd.format(value)
}
