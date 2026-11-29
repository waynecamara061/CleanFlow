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

## Deploy
Static site. `public/_redirects` provides the SPA fallback for Cloudflare Pages and Netlify.
