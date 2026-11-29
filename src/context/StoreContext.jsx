/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { DEFAULT_QUOTE_SETTINGS, defaultAddons } from '../lib/constants.js'
import { translate } from '../i18n/lang.js'
import { uid } from '../lib/format.js'
import { buildSampleData } from '../lib/sample.js'

/*
 * Local data layer.
 * Everything lives in localStorage, scoped per account email, behind a small API
 * (create / update / remove / setBusiness ...). When the Supabase backend is added,
 * only this file needs to change — pages never touch storage directly.
 */

const SESSION_KEY = 'cleanflow:session'
const ACCOUNTS_KEY = 'cleanflow:accounts'
const dataKey = (email) => `cleanflow:data:${email.toLowerCase()}`

// Default platform admin for the preview. Change the password after first login (Admin → Settings).
export const ADMIN_USERNAME = 'admin'
const DEFAULT_ADMIN_PASSWORD = 'admin1234'

// Admins have no business workspace of their own.
const loadDataFor = (s) => (s && s.role !== 'admin' ? read(dataKey(s.email), emptyData()) : null)

// Preview-only credential check. Supabase Auth replaces this entirely.
async function hashPassword(password, salt) {
  const bytes = new TextEncoder().encode(`${salt}:${password}`)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}

const read = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}
const write = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage full or blocked — app keeps working in memory */
  }
}

export function emptyData() {
  return {
    profile: { fullName: '' },
    business: null,
    clients: [],
    appointments: [],
    expenses: [],
    quotes: [],
    quoteSettings: structuredClone(DEFAULT_QUOTE_SETTINGS),
    addons: defaultAddons().map((a) => ({ id: uid(), active: true, ...a })),
    activity: [],
  }
}

const StoreContext = createContext(null)

export function StoreProvider({ children }) {
  const [session, setSession] = useState(() => read(SESSION_KEY, null))
  const [data, setData] = useState(() => loadDataFor(session))
  const [adminVersion, setAdminVersion] = useState(0)

  // Persist on every change.
  useEffect(() => {
    if (session && data) write(dataKey(session.email), data)
  }, [session, data])

  // Keep multiple tabs in sync.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === SESSION_KEY) {
        const s = read(SESSION_KEY, null)
        setSession(s)
        setData(loadDataFor(s))
      } else if (session?.role === 'admin' && (e.key === ACCOUNTS_KEY || e.key?.startsWith('cleanflow:data:'))) {
        setAdminVersion((v) => v + 1)
      } else if (session && e.key === dataKey(session.email)) {
        setData(read(e.key, emptyData()))
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [session])

  const startSession = useCallback((email, remember, role = 'owner') => {
    const s = { email: email.toLowerCase(), remember, role, startedAt: Date.now() }
    write(SESSION_KEY, s)
    setSession(s)
    setData(loadDataFor(s))
  }, [])

  const auth = useMemo(() => ({
    async signUp({ email, password, fullName }) {
      const accounts = read(ACCOUNTS_KEY, {})
      const key = email.toLowerCase()
      if (accounts[key]) throw new Error(translate('auth.err.exists'))
      const salt = uid()
      accounts[key] = { createdAt: new Date().toISOString(), salt, hash: await hashPassword(password, salt) }
      write(ACCOUNTS_KEY, accounts)
      write(dataKey(key), { ...emptyData(), profile: { fullName } })
      startSession(key, true)
    },
    async logIn({ email, password, remember }) {
      const key = email.trim().toLowerCase()
      const accounts = read(ACCOUNTS_KEY, {})
      // Seed the default platform admin on first use.
      if (key === ADMIN_USERNAME && !accounts[key]) {
        const salt = uid()
        accounts[key] = { createdAt: new Date().toISOString(), salt, hash: await hashPassword(DEFAULT_ADMIN_PASSWORD, salt), role: 'admin' }
        write(ACCOUNTS_KEY, accounts)
      }
      const account = accounts[key]
      if (!account || account.hash !== (await hashPassword(password, account.salt))) {
        throw new Error(translate('auth.err.invalid'))
      }
      const role = account.role === 'admin' ? 'admin' : 'owner'
      startSession(key, remember, role)
      return role
    },
    async changePassword(current, next) {
      const accounts = read(ACCOUNTS_KEY, {})
      const account = accounts[session.email]
      if (account.hash !== (await hashPassword(current, account.salt))) throw new Error(translate('auth.err.currentPw'))
      account.hash = await hashPassword(next, account.salt)
      write(ACCOUNTS_KEY, accounts)
    },
    logOut() {
      localStorage.removeItem(SESSION_KEY)
      setSession(null)
      setData(null)
    },
    deleteAccount() {
      if (!session) return
      const accounts = read(ACCOUNTS_KEY, {})
      delete accounts[session.email]
      write(ACCOUNTS_KEY, accounts)
      localStorage.removeItem(dataKey(session.email))
      localStorage.removeItem(SESSION_KEY)
      setSession(null)
      setData(null)
    },
    accountExists(email) {
      return Boolean(read(ACCOUNTS_KEY, {})[String(email).toLowerCase()])
    },
  }), [session, startSession])

  // Platform admin tools. Preview only: they see the accounts stored in this browser.
  const admin = useMemo(() => {
    const isAdmin = session?.role === 'admin'
    return {
      version: adminVersion,
      listAccounts() {
        if (!isAdmin) return []
        const accounts = read(ACCOUNTS_KEY, {})
        return Object.entries(accounts)
          .filter(([, a]) => a.role !== 'admin')
          .map(([email, a]) => ({ email, createdAt: a.createdAt, data: read(dataKey(email), emptyData()) }))
      },
      deleteAccount(email) {
        if (!isAdmin || email === ADMIN_USERNAME) return
        const accounts = read(ACCOUNTS_KEY, {})
        delete accounts[email]
        write(ACCOUNTS_KEY, accounts)
        localStorage.removeItem(dataKey(email))
        setAdminVersion((v) => v + 1)
      },
    }
  }, [session, adminVersion])

  const actions = useMemo(() => {
    const now = () => new Date().toISOString()
    // Activity entries are stored as translation keys ([key, params]) so they follow the UI language.
    const log = (d, entry) => {
      const item = Array.isArray(entry) ? { key: entry[0], params: entry[1] ?? {} } : { text: entry }
      return { ...d, activity: [{ id: uid(), at: now(), ...item }, ...d.activity].slice(0, 50) }
    }
    return {
      create(collection, item, activityText) {
        const record = { id: uid(), createdAt: now(), updatedAt: now(), ...item }
        setData((d) => {
          const next = { ...d, [collection]: [record, ...d[collection]] }
          return activityText ? log(next, activityText) : next
        })
        return record
      },
      update(collection, id, patch, activityText) {
        setData((d) => {
          const next = {
            ...d,
            [collection]: d[collection].map((r) => (r.id === id ? { ...r, ...patch, updatedAt: now() } : r)),
          }
          return activityText ? log(next, activityText) : next
        })
      },
      remove(collection, id, activityText) {
        setData((d) => {
          const next = { ...d, [collection]: d[collection].filter((r) => r.id !== id) }
          return activityText ? log(next, activityText) : next
        })
      },
      setBusiness(business) {
        setData((d) => log({ ...d, business: { ...d.business, ...business, updatedAt: now() } },
          d.business ? ['activity.businessUpdated'] : ['activity.businessCreated', { name: business.name }]))
      },
      setProfile(profile) {
        setData((d) => ({ ...d, profile: { ...d.profile, ...profile } }))
      },
      setQuoteSettings(quoteSettings) {
        setData((d) => log({ ...d, quoteSettings, pricingReviewed: true }, ['activity.pricingUpdated']))
      },
      loadSampleData() {
        setData((d) => log({ ...d, ...buildSampleData(d) }, ['activity.sampleLoaded']))
      },
      clearBusinessData() {
        setData((d) => ({ ...emptyData(), profile: d.profile, business: d.business }))
      },
    }
  }, [])

  const value = useMemo(() => ({ session, data, auth, actions, admin }), [session, data, auth, actions, admin])
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>')
  return ctx
}
