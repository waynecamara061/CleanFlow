import { getLang, localeFor } from '../i18n/lang.js'

// Dates are stored as "YYYY-MM-DD" strings and times as "HH:MM" (business local time).
// Calendar math is done in UTC so the browser's own timezone never shifts a day.

export const US_TIMEZONES = [
  { value: 'America/New_York', label: 'Eastern (New York)' },
  { value: 'America/Chicago', label: 'Central (Chicago)' },
  { value: 'America/Denver', label: 'Mountain (Denver)' },
  { value: 'America/Phoenix', label: 'Mountain, no DST (Phoenix)' },
  { value: 'America/Los_Angeles', label: 'Pacific (Los Angeles)' },
  { value: 'America/Anchorage', label: 'Alaska (Anchorage)' },
  { value: 'Pacific/Honolulu', label: 'Hawaii (Honolulu)' },
]

const pad = (n) => String(n).padStart(2, '0')

function parts(date, timeZone) {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  })
  const out = {}
  for (const p of fmt.formatToParts(date)) out[p.type] = p.value
  return out
}

/** Today's date ("YYYY-MM-DD") in the given IANA timezone. */
export function todayISO(timeZone = 'America/New_York', now = new Date()) {
  const p = parts(now, timeZone)
  return `${p.year}-${p.month}-${p.day}`
}

/** Current time ("HH:MM") in the given timezone. */
export function nowTime(timeZone = 'America/New_York', now = new Date()) {
  const p = parts(now, timeZone)
  return `${p.hour}:${p.minute}`
}

export function fromISO(s) {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}

export function toISO(d) {
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
}

export function isValidISODate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return false
  return toISO(fromISO(s)) === s
}

export function addDays(iso, n) {
  const d = fromISO(iso)
  d.setUTCDate(d.getUTCDate() + n)
  return toISO(d)
}

export function addMonths(iso, n) {
  const d = fromISO(iso)
  const day = d.getUTCDate()
  d.setUTCDate(1)
  d.setUTCMonth(d.getUTCMonth() + n)
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()
  d.setUTCDate(Math.min(day, last))
  return toISO(d)
}

/** Sunday-based week start (US convention). */
export function startOfWeek(iso) {
  return addDays(iso, -fromISO(iso).getUTCDay())
}

export function startOfMonth(iso) {
  return iso.slice(0, 8) + '01'
}

export function endOfMonth(iso) {
  const d = fromISO(startOfMonth(iso))
  return toISO(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)))
}

/** 6x7 grid of ISO dates covering the month of `iso`. */
export function monthGrid(iso) {
  const start = startOfWeek(startOfMonth(iso))
  return Array.from({ length: 42 }, (_, i) => addDays(start, i))
}

/** "YYYY-MM-DD" -> "MM/DD/YYYY" (English) or "DD/MM/YYYY" (Portuguese) */
export function formatDate(iso, lang = getLang()) {
  if (!iso) return ''
  const [y, m, d] = iso.split('-')
  return lang === 'pt' ? `${d}/${m}/${y}` : `${m}/${d}/${y}`
}

export function formatDateLong(iso, opts = { weekday: 'short', month: 'short', day: 'numeric' }) {
  if (!iso) return ''
  return new Intl.DateTimeFormat(localeFor(), { ...opts, timeZone: 'UTC' }).format(fromISO(iso))
}

export function monthLabel(iso) {
  return formatDateLong(iso, { month: 'long', year: 'numeric' })
}

/** "14:30" -> "2:30 PM" */
export function formatTime(hhmm, lang = getLang()) {
  if (!hhmm) return ''
  const [h, m] = hhmm.split(':').map(Number)
  if (lang === 'pt') return `${pad(h)}:${pad(m)}`
  const suffix = h >= 12 ? 'PM' : 'AM'
  return `${((h + 11) % 12) + 1}:${pad(m)} ${suffix}`
}

export function addMinutesToTime(hhmm, minutes) {
  const [h, m] = hhmm.split(':').map(Number)
  const total = (h * 60 + m + minutes) % (24 * 60)
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`
}

export function formatDuration(min) {
  const h = Math.floor(min / 60)
  const m = min % 60
  if (!h) return `${m} min`
  return m ? `${h} h ${m} min` : `${h} h`
}
