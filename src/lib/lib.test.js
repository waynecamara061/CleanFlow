import { describe, expect, it } from 'vitest'
import { centsToInput, formatUSD, toCents } from './money.js'
import { addDays, addMonths, formatDate, formatTime, isValidISODate, monthGrid, startOfWeek, todayISO } from './dates.js'
import { calculateQuote, estimateHours } from './quote.js'
import { expensesCents, monthlySeries, revenueCents } from './finance.js'
import { formatPhone, isValidEmail, isValidZip, passwordStrength } from './format.js'

describe('money', () => {
  it('parses dollar strings to integer cents without float errors', () => {
    expect(toCents('0.1')).toBe(10)
    expect(toCents('19.99')).toBe(1999)
    expect(toCents('$1,234.5')).toBe(123450)
    expect(toCents('150')).toBe(15000)
    expect(toCents('1.005')).toBeNull()
    expect(toCents('abc')).toBeNull()
    expect(toCents('')).toBeNull()
  })
  it('formats USD', () => {
    expect(formatUSD(123450)).toBe('$1,234.50')
    expect(formatUSD(0)).toBe('$0.00')
    expect(centsToInput(1999)).toBe('19.99')
    expect(centsToInput(5)).toBe('0.05')
  })
})

describe('dates', () => {
  it('validates ISO dates', () => {
    expect(isValidISODate('2026-02-28')).toBe(true)
    expect(isValidISODate('2026-02-30')).toBe(false)
    expect(isValidISODate('02/28/2026')).toBe(false)
  })
  it('does day and month math in UTC', () => {
    expect(addDays('2026-03-08', 1)).toBe('2026-03-09') // DST start in the US
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28')
    expect(startOfWeek('2026-11-26')).toBe('2026-11-22') // Thu -> Sun
    expect(monthGrid('2026-11-15')).toHaveLength(42)
  })
  it('uses the business timezone for "today"', () => {
    const instant = new Date('2026-11-29T03:30:00Z') // 10:30 PM Nov 28 in New York
    expect(todayISO('America/New_York', instant)).toBe('2026-11-28')
    expect(todayISO('America/Los_Angeles', instant)).toBe('2026-11-28')
    expect(todayISO('Pacific/Honolulu', new Date('2026-11-29T12:00:00Z'))).toBe('2026-11-29')
  })
  it('formats US style', () => {
    expect(formatDate('2026-07-04')).toBe('07/04/2026')
    expect(formatTime('00:15')).toBe('12:15 AM')
    expect(formatTime('14:30')).toBe('2:30 PM')
  })
})

describe('quote calculator', () => {
  const settings = { base: 8000, bedroom: 1500, bathroom: 2000, sqft: 3 }
  it('adds every component in cents', () => {
    const r = calculateQuote({ settings, sqft: 1500, bedrooms: 3, bathrooms: 2, addons: [{ name: 'Oven', price: 3500 }] })
    // 80 + 45 + 40 + 45 + 35 = 245
    expect(r.total).toBe(24500)
    expect(r.lines).toHaveLength(5)
  })
  it('ignores negative / invalid input', () => {
    expect(calculateQuote({ settings, sqft: -100, bedrooms: 'x', bathrooms: -1 }).total).toBe(8000)
  })
  it('estimates hours', () => {
    expect(estimateHours({ serviceType: 'standard', sqft: 600 })).toBe(2)
    expect(estimateHours({ serviceType: 'deep', sqft: 1800 })).toBe(4.5)
  })
})

describe('finance', () => {
  const appts = [
    { date: '2026-11-02', status: 'completed', price: 10000 },
    { date: '2026-11-03', status: 'cancelled', price: 50000 },
    { date: '2026-11-04', status: 'no_show', price: 50000 },
    { date: '2026-11-05', status: 'scheduled', price: 50000 },
    { date: '2026-10-20', status: 'completed', price: 15000 },
  ]
  const exps = [{ date: '2026-11-10', amount: 2500 }, { date: '2026-10-01', amount: 1000 }]
  it('counts only completed appointments as revenue', () => {
    expect(revenueCents(appts)).toBe(25000)
    expect(revenueCents(appts, '2026-11-01', '2026-11-30')).toBe(10000)
    expect(expensesCents(exps, '2026-11-01', '2026-11-30')).toBe(2500)
  })
  it('builds monthly series', () => {
    const s = monthlySeries(appts, exps, '2026-11-29', 2)
    expect(s.map((m) => m.key)).toEqual(['2026-10', '2026-11'])
    expect(s[1]).toMatchObject({ revenue: 10000, expenses: 2500, profit: 7500 })
  })
})

describe('format', () => {
  it('formats phones and validates inputs', () => {
    expect(formatPhone('5125550142')).toBe('(512) 555-0142')
    expect(formatPhone('15125550142')).toBe('(512) 555-0142')
    expect(isValidEmail('a@b.co')).toBe(true)
    expect(isValidEmail('nope')).toBe(false)
    expect(isValidZip('78704')).toBe(true)
    expect(isValidZip('7870')).toBe(false)
    expect(passwordStrength('short').level).toBeLessThan(2)
    expect(passwordStrength('Clean-Flow-2026').level).toBe(4)
  })
})
