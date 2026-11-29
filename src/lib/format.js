/** Format a US phone number as (555) 123-4567 while typing. */
export function formatPhone(value) {
  const digits = String(value || '').replace(/\D/g, '').replace(/^1(?=\d{10})/, '').slice(0, 10)
  if (digits.length < 4) return digits
  if (digits.length < 7) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`
}

export const isValidEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(s || '').trim())
export const isValidPhone = (s) => String(s || '').replace(/\D/g, '').length === 10
export const isValidZip = (s) => /^\d{5}(-\d{4})?$/.test(String(s || '').trim())

export function initials(name = '') {
  return name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('') || '?'
}

export function uid() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID()
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}

export const US_STATES = 'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' ')

export function passwordStrength(pw = '') {
  let score = 0
  if (pw.length >= 8) score++
  if (pw.length >= 12) score++
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++
  if (/\d/.test(pw)) score++
  if (/[^A-Za-z0-9]/.test(pw)) score++
  const level = pw.length < 8 ? Math.min(score, 1) : Math.min(4, score)
  return { level, label: ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'][level] }
}
