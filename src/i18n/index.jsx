/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useMemo, useState, Fragment } from 'react'
import { Languages } from 'lucide-react'
import { LANGS, LANG_KEY, detectLang, localeFor, setCurrentLang, translate } from './lang.js'

export { getLang, localeFor, translate } from './lang.js'

const I18nContext = createContext(null)

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    const l = detectLang()
    setCurrentLang(l)
    document.documentElement.lang = l === 'pt' ? 'pt-BR' : 'en'
    return l
  })

  const setLang = useCallback((l) => {
    setCurrentLang(l)
    setLangState(l)
    try { localStorage.setItem(LANG_KEY, l) } catch { /* ignore */ }
    document.documentElement.lang = l === 'pt' ? 'pt-BR' : 'en'
  }, [])

  const value = useMemo(() => ({
    lang,
    setLang,
    locale: localeFor(lang),
    t: (key, params) => translate(key, params, lang),
  }), [lang, setLang])

  // Remount the tree on language change so every formatted value refreshes.
  return (
    <I18nContext.Provider value={value}>
      <Fragment key={lang}>{children}</Fragment>
    </I18nContext.Provider>
  )
}

export function useI18n() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used inside <LanguageProvider>')
  return ctx
}

export function LangToggle() {
  const { lang, setLang, t } = useI18n()
  return (
    <div className="lang-toggle" role="group" aria-label={t('common.language')}>
      <Languages size={16} />
      {LANGS.map((l) => (
        <button key={l} type="button" className={lang === l ? 'active' : ''} aria-pressed={lang === l} onClick={() => setLang(l)}>
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  )
}
