import en from './en.js'
import pt from './pt.js'

const DICTS = { en, pt }
export const LANGS = ['en', 'pt']
export const LANG_KEY = 'cleanflow:lang'

// Module-level copy so plain helpers (date formatting, defaults) can read the language.
let currentLang = 'en'
export const getLang = () => currentLang
export const setCurrentLang = (l) => { currentLang = LANGS.includes(l) ? l : 'en' }
export const localeFor = (l = currentLang) => (l === 'pt' ? 'pt-BR' : 'en-US')

export function detectLang() {
  try {
    const saved = localStorage.getItem(LANG_KEY) ?? localStorage.getItem('cleanflow:admin-lang')
    if (LANGS.includes(saved)) return saved
  } catch { /* ignore */ }
  return typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('pt') ? 'pt' : 'en'
}

/** Translate a key, with {param} interpolation. Falls back to English, then to the key itself. */
export function translate(key, params, lang = currentLang) {
  let s = DICTS[lang]?.[key] ?? DICTS.en[key] ?? key
  if (params) s = s.replace(/\{(\w+)\}/g, (_, k) => (params[k] ?? `{${k}}`))
  return s
}

export const dictionaries = DICTS

/** Render an activity entry (stored as a translation key, or as legacy plain text). */
export function activityText(a) {
  if (!a.key) return a.text
  const params = { ...a.params }
  if (params.status) params.status = translate(`status.${params.status}`).toLowerCase()
  return translate(a.key, params)
}

export function timeAgo(iso) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  if (s < 60) return translate('time.justNow')
  if (s < 3600) return translate('time.minutes', { n: Math.floor(s / 60) })
  if (s < 86400) return translate('time.hours', { n: Math.floor(s / 3600) })
  return translate('time.days', { n: Math.floor(s / 86400) })
}
