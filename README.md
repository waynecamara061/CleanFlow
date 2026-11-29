# CleanFlow (frontend)

Cleaning business management, made simple: a SaaS for independent cleaners in the US.

## Stack
- Vite + React 19 + plain JavaScript
- React Router, lucide-react icons
- Plain CSS with custom properties (`src/index.css`), no CSS framework
- Vitest for unit tests

## Commands
```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
npm test         # unit tests (money, dates, quotes, finance)
```
> Windows: run `npm test` from `C:\cleanflow` (uppercase drive letter). A lowercase `c:\` working directory makes Vitest fail to start.

## Structure
```
src/
  lib/          pure logic: money (integer cents), dates (timezone-safe), quote, finance, format
  context/      StoreContext (data layer + local auth), ToastContext
  hooks/        useBusiness (derived data for pages)
  components/   AppLayout, ui primitives, forms, calendar/appointment details, chart
  pages/        Landing, Auth, Onboarding, Dashboard, Clients, Appointments, Calendar, Quotes, Finances, Settings
```

## Preview mode (no backend yet)
All data is stored in the browser's `localStorage`, scoped per account email.
Login uses a salted SHA-256 hash stored locally. It is for preview only and is **not** real security.

Connecting Supabase only requires replacing `src/context/StoreContext.jsx`. Pages never touch storage directly.
Not yet implemented because they need a backend: real auth/email confirmation, password-recovery emails,
email changes, Stripe billing, and multi-device sync.

## Platform admin (preview)
Log in at `/login` with:

| User | Password |
|------|----------|
| `admin` | `admin1234` |

The account is created automatically on first login and opens `/admin`, which provides:
- platform totals (accounts, businesses, clients, appointments, revenue, quotes)
- account list with search, account details, and account deletion
- admin password change (key icon)
- a PT/EN language toggle for the admin panel, remembered per browser

Admins cannot open `/app`, and business owners cannot open `/admin`. This is a UI-only gate.
In preview mode the panel only sees accounts created in the same browser.
With a real backend, admin access must be enforced server-side, and the default password must not ship to production.

## Deploy
Static site. `public/_redirects` provides the SPA fallback for Cloudflare Pages and Netlify.
