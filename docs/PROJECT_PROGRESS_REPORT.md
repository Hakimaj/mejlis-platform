# Project Progress Report — Majlis Admin (`amhara-islamic-council-admin`)

**Last Updated:** 2026-12-07T22:21:00+03:00  
**Current Phase:** Phase 4 of 4 — **ALL PHASES COMPLETED & VERIFIED**  
**Repository:** `c:\Users\LAKIM\Desktop\ProjectDoing\MajlisWebApp`

---

## A. Project Overview

- **Project Purpose:** Organization-side administration portal for the **Amhara Region Islamic Affairs Supreme Council (የአማራ ክልል እስልምና ጉዳዮች ከፍተኛ ምክር ቤት)** in Ethiopia.
- **All 4 Phases Completed:**
  - **Phase 1:** Design system, responsive shell, auth + 2FA + idle timeout, permissions & scope, Amharic/English i18n, 3-calendar support, MSW foundation, Dashboard, URL-synced `DataTable`.
  - **Phase 2:** Generic Registry Engine (all 7 institution types), Map View & Picker, People & Positions + Org Chart, Excel Import Wizard, Lookups Admin.
  - **Phase 3:** Campaigns, Donations (per-fund totals, printable receipt with Amharic amount-in-words, offline entry, CSV reconciliation), Expenses, Events & Registrations (calendar + fast check-in), Unified Approvals Inbox + Ulama Zakat Eligibility Review.
  - **Phase 4:** Live Dashboard (date ranges, stacked fund chart, land status & zone comparison charts, extended data-quality alerts), Reports Gallery (7 printable/exportable reports), Users & Roles Matrix, Audit Log with JSON diff, Settings & My Profile, Quality & Polish Pass (offline banner, reduced-motion, keyboard shortcuts, onboarding tour, tests, `README.md`, `API_CONTRACT.md`).

---

## B. Phase 4 Files Created & Modified

- **Created:**
  - `src/api/admin.ts`, `src/hooks/use-phase4-queries.ts`, `src/mocks/handlers/admin.ts`
  - `src/features/reports/ReportsPage.tsx`
  - `src/features/users/UsersPage.tsx`
  - `src/features/audit/AuditLogPage.tsx`
  - `src/features/settings/SettingsPage.tsx`, `src/features/settings/ProfilePage.tsx`
  - `src/components/layout/KeyboardShortcutsDialog.tsx`, `src/components/layout/OnboardingTour.tsx`
  - `src/features/campaigns/__tests__/campaign-workflow.test.tsx`
  - `API_CONTRACT.md`
- **Modified:**
  - `src/types/api.ts`, `src/api/dashboard.ts`, `src/mocks/db.ts`, `src/mocks/handlers/dashboard.ts`, `src/mocks/handlers/index.ts`
  - `src/features/dashboard/DashboardPage.tsx`, `src/features/dashboard/DashboardCharts.tsx`
  - `src/components/layout/AppShell.tsx`, `src/components/layout/UserMenu.tsx`
  - `src/routes/router.tsx`, `src/styles/globals.css`, `src/locales/am.json`, `src/locales/en.json`, `README.md`

---

## C. Exact Installation & Startup Commands

```bash
npm install
npm run dev
```

*(On Windows PowerShell where `npm.ps1` is restricted, use `npm.cmd install` and `npm.cmd run dev`.)*

---

## D. Final Verification Results

- `npm.cmd run typecheck` (`tsc -b`): **PASSED** (0 errors)
- `npm.cmd run lint` (`eslint .`): **PASSED** (0 errors, 7 warnings from TanStack Table / React Hook Form / shadcn UI fast-refresh exports)
- `npm.cmd run test` (`vitest run`): **PASSED** — 7 test files, **32/32 tests passed** (`calendar.test.ts`, `permissions.test.ts`, `phone-money.test.ts`, `phase1-components.test.tsx`, `amharic.test.ts`, `import-utils.test.ts`, `campaign-workflow.test.tsx`)
- `npm.cmd run build` (`tsc -b && vite build`): **PASSED** (`dist/` built cleanly in 5.77s)
  - **Bundle size note:** Route-level lazy loading is enabled across all feature pages, and `xlsx` (`420.47 kB` / `140.75 kB` gzip) and `BarChart` (`420.39 kB` / `119.37 kB` gzip) are split into async chunks; `index` main bundle is `842.02 kB` (`261.37 kB` gzip).
- Locale key parity: `am.json` (836 keys) and `en.json` (836 keys) match 100%.

---

## E. Production Deployment (Vercel) & Known Limitations

- **Live Production URL:** `https://mejlis-platform.vercel.app` (Deployment: `https://mejlis-platform-eto9y85dg-adbulhakims-projects.vercel.app`)
- **GitHub Repository:** `https://github.com/Hakimaj/mejlis-platform` (`main` @ `cbd35ea`)
- **Vercel Configuration (`vercel.json`):**
  - `framework`: `"vite"`
  - `buildCommand`: `"npm run build"`
  - `outputDirectory`: `"dist"`
  - `rewrites`: SPA fallback to `/index.html` excluding `/mockServiceWorker.js`, `/assets/`, `/favicon.svg`, and `/icons.svg`
  - Environment Variables: `VITE_API_BASE_URL=/api`, `VITE_USE_MOCKS=true`
- **Live Verification Results (2026-12-07):**
  - `mockServiceWorker.js` registered and activated (`state: "activated"`).
  - Direct navigation to `/login` succeeded (no 404).
  - Full login (`super@amhara-islamic.org` / `Demo@1234`) + 2FA (`123456`) succeeded and loaded the live Dashboard with zero console errors.
- **Other Limitations & Next Steps:**
  1. **Mock Persistence:** MSW stores mutations in memory; refreshing the browser resets to initial seed data (except `localStorage` preferences, saved table views, and form drafts).
  2. **Backend Integration:** Build the Node.js + MySQL REST API matching [`API_CONTRACT.md`](../API_CONTRACT.md), enforcing all RBAC, scope (`region` / `zone` / `institution`), and file/receipt storage rules server-side, then set `VITE_USE_MOCKS=false` and `VITE_API_BASE_URL` in `.env`.
  3. **Chunk Optimization:** Further manual `rolldownOptions` chunking can split vendor libraries (`@tanstack/*`, `@radix-ui/*`) if stricter `< 500 kB` main chunk budgets are desired.
