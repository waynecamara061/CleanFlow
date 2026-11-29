import { translate } from '../i18n/lang.js'

// Labels are getters so they always reflect the current language.
const option = (value, prefix) => ({ value, get label() { return translate(`${prefix}.${value}`) } })

export const SERVICE_TYPES = ['standard', 'deep', 'move_in', 'move_out'].map((v) => option(v, 'service'))
export const serviceLabel = (v) => translate(`service.${v}`)

export const APPOINTMENT_STATUSES = ['scheduled', 'completed', 'cancelled', 'no_show'].map((v) => option(v, 'status'))
export const QUOTE_STATUSES = ['draft', 'sent', 'accepted', 'rejected', 'expired'].map((v) => option(v, 'status'))
export const statusLabel = (v) => translate(`status.${v}`)

// Stored values stay in English; only the label is translated.
export const EXPENSE_CATEGORIES = [
  'Cleaning supplies', 'Transportation', 'Equipment', 'Marketing', 'Insurance', 'Business expenses', 'Other',
]
export const categoryLabel = (c) => translate(`category.${c}`)

// Starting points the owner can change in Settings. Money in cents; `sqft` is cents per square foot.
export const DEFAULT_QUOTE_SETTINGS = {
  standard: { base: 8000, bedroom: 1500, bathroom: 2000, sqft: 3 },
  deep: { base: 14000, bedroom: 2500, bathroom: 3000, sqft: 5 },
  move_in: { base: 16000, bedroom: 2500, bathroom: 3000, sqft: 6 },
  move_out: { base: 18000, bedroom: 3000, bathroom: 3500, sqft: 6 },
}

/** Default add-ons, named in the language active when the account is created. */
export const defaultAddons = () => [
  { name: translate('addon.oven'), price: 3500 },
  { name: translate('addon.fridge'), price: 3500 },
  { name: translate('addon.windows'), price: 4500 },
  { name: translate('addon.laundry'), price: 2000 },
  { name: translate('addon.baseboards'), price: 3000 },
]

export const PLANS = [
  { id: 'starter', price: 12, features: ['plan.f.clients', 'plan.f.appointments', 'plan.f.quotes', 'plan.f.finances'] },
  { id: 'team', price: 24, soon: true, features: ['plan.f.everything', 'plan.f.team', 'plan.f.sharedCal', 'plan.f.support'] },
]
