export const SERVICE_TYPES = [
  { value: 'standard', label: 'Standard Cleaning' },
  { value: 'deep', label: 'Deep Cleaning' },
  { value: 'move_in', label: 'Move-In Cleaning' },
  { value: 'move_out', label: 'Move-Out Cleaning' },
]
export const serviceLabel = (v) => SERVICE_TYPES.find((s) => s.value === v)?.label ?? v

export const APPOINTMENT_STATUSES = [
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'no_show', label: 'No-show' },
]

export const QUOTE_STATUSES = [
  { value: 'draft', label: 'Draft' },
  { value: 'sent', label: 'Sent' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'expired', label: 'Expired' },
]

export const EXPENSE_CATEGORIES = [
  'Cleaning supplies', 'Transportation', 'Equipment', 'Marketing', 'Insurance', 'Business expenses', 'Other',
]

export const statusLabel = (v) =>
  [...APPOINTMENT_STATUSES, ...QUOTE_STATUSES].find((s) => s.value === v)?.label ?? v

// Starting points the owner can change in Settings. Money in cents; `sqft` is cents per square foot.
export const DEFAULT_QUOTE_SETTINGS = {
  standard: { base: 8000, bedroom: 1500, bathroom: 2000, sqft: 3 },
  deep: { base: 14000, bedroom: 2500, bathroom: 3000, sqft: 5 },
  move_in: { base: 16000, bedroom: 2500, bathroom: 3000, sqft: 6 },
  move_out: { base: 18000, bedroom: 3000, bathroom: 3500, sqft: 6 },
}

export const DEFAULT_ADDONS = [
  { name: 'Inside oven', price: 3500 },
  { name: 'Inside refrigerator', price: 3500 },
  { name: 'Interior windows', price: 4500 },
  { name: 'Laundry (per load)', price: 2000 },
  { name: 'Baseboards', price: 3000 },
]

export const PLANS = [
  {
    id: 'starter', name: 'Starter', price: 12,
    blurb: 'Everything a solo cleaner needs to run the business.',
    features: ['Unlimited clients', 'Appointments & calendar', 'Quote calculator', 'Revenue & expense tracking'],
  },
  {
    id: 'team', name: 'Team', price: 24, soon: true,
    blurb: 'For small crews. Team features are on the roadmap.',
    features: ['Everything in Starter', 'Team members (coming soon)', 'Shared calendar (coming soon)', 'Priority support'],
  },
]
