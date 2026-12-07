# Majlis Admin — Amhara Region Islamic Affairs Supreme Council

Frontend administration dashboard (organization side) for the council. Built with React 18,
Vite, TypeScript, Tailwind CSS, shadcn-style Radix components, TanStack Query/Table, React Hook
Form + Zod, Recharts, i18next, Zustand and MSW.

Amharic is the default language; English is secondary. Dates can be shown in Ethiopian
(default), Gregorian or Hijri calendars. All persisted/transmitted dates are ISO Gregorian.

## Run

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Open http://localhost:5173. `VITE_USE_MOCKS=true` is set in `.env`, so the app starts against
MSW immediately — no backend is required.

Other commands:

```bash
npm run typecheck
npm run test
npm run lint
npm run build
npm run preview
npm run format
```

Environment variables (`.env.example`):

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` | REST base URL. Defaults to `/api`. Point this at the future backend to leave mock mode. |
| `VITE_USE_MOCKS` | `true` starts MSW in development. |

## Demo accounts

Password for every demo account: `Demo@1234`.

| Role | Email |
| --- | --- |
| Regional administrator (`SUPER_ADMIN`) | `super@amhara-islamic.org` |
| Zone administrator (`ZONE_ADMIN`, Bahir Dar) | `zone@amhara-islamic.org` |
| Masjid administrator (`MASJID_ADMIN`) | `masjid@amhara-islamic.org` |
| Finance officer (`FINANCE_OFFICER`) | `finance@amhara-islamic.org` |
| Ulama committee (`ULAMA_COMMITTEE`) | `ulama@amhara-islamic.org` |
| Viewer (`VIEWER`) | `viewer@amhara-islamic.org` |

`SUPER_ADMIN` and `FINANCE_OFFICER` are routed through a mock 2FA step. The demo code is
`123456`. In development, the login page shows a quick-login panel for each role and there is a
"Switch role" tool in the user menu; both bypass 2FA for testing.

## Architecture

```
src/
  api/          typed fetch client + REST endpoint functions (no fetching in components)
  components/   ui/ (Radix primitives), common/ (shared app components), layout/
  features/     auth, dashboard, registry, placeholders, errors
  hooks/        TanStack Query hooks, permissions, debounce, session timeout
  lib/          calendar conversion, permissions matrix, money, phone, export, i18n
  locales/      am.json (default), en.json
  mocks/        MSW handlers, scoped in-memory database, realistic Amharic seed data
  routes/       data router, auth guard, permission boundaries
  stores/       Zustand auth + UI preference stores
  types/        frontend mirror of the future MySQL schema
```

- **Swapping to the real backend** only changes `VITE_API_BASE_URL` (and turning off mocks).
  Every screen uses the typed `src/api/*` functions via TanStack Query hooks.
- **Scope** is enforced by the mock API from the session: `SUPER_ADMIN` sees the region,
  `ZONE_ADMIN` their zone, `MASJID_ADMIN` their masjid. A super-admin zone filter in the sidebar
  narrows registry and dashboard results.
- **Privacy**: contact numbers are masked until revealed by permitted roles. The mock audit log
  records every reveal.
- **Money**: formatted as `ETB 125,000.00` with tabular numerals. Zakat is always displayed
  separately in its own fund rows/chart series and is never added into mixed totals.
- **Dates**: `formatDate(date, calendar, locale)` converts Ethiopian/Gregorian/Hijri. The chosen
  calendar is persisted in the user menu and used by every `DateText`.

Mock data includes 34 Bahir Dar masjids across the ten sub-cities, 9 zone executives, 41 Ulama
members, institutions in other zones, campaigns, donations, expenses, events, documents,
users, and intentionally imperfect records (missing area, duplicate name) for data-quality views.

## Phase 1 scope

Included: design tokens and light/dark themes, complete responsive shell, authentication with
2FA/refresh/inactivity handling, role permissions and scopes, Amharic/English i18n, three-calendar
support, MSW API foundation, dashboard home, command palette, notifications, and a fully reusable
URL-synced DataTable demonstrated by a read-only masjid registry.

Deferred to later phases: full CRUD/approval workflows for all registry entities, people
management, campaigns/donations/expense screens, events and registrations, reports, users/roles,
audit log and settings pages. Their navigation destinations intentionally show designed Phase 2
placeholders.

## Assumptions

- The future backend enforces security. The frontend permission checks mirror it only.
- The Ethiopian conversion uses JDN arithmetic; Ethiopian dates are stored and exchanged as
  Gregorian ISO strings.
- Hijri formatting uses the browser's `islamic-umalqura` calendar via `Intl`.
- Leaflet/react-leaflet and the upload component are included as foundation for later map and
  document screens; no map page exists in Phase 1.
