# Majlis Admin — Amhara Region Islamic Affairs Supreme Council

Organization-side administration portal for the council. Built with React 18, Vite, TypeScript (strict), Tailwind CSS, Radix/shadcn UI primitives, TanStack Query/Table, React Hook Form + Zod, Recharts, Leaflet/OpenStreetMap, i18next, Zustand, SheetJS (`xlsx`), and MSW.

## Public membership and final platform features

The public portal includes membership lookup and registration, fee schedules, mock membership checkout, Zakat and campaign giving, directory, announcements, and printable receipts. Admin membership management includes schedules, members, payments and a settlement-oriented report surface.

The production build is installable as a PWA with offline caching for public directory and announcement content. Payment and payment-status routes are explicitly excluded from cached navigation/API behavior.

Public route SEO metadata is rendered with `react-helmet-async`. Rich text should use the shared `SanitizedRichText` component, backed by DOMPurify. Payment pages must remain server-authoritative and must never trust URL outcome parameters.

Amharic is the default language (`am`); English (`en`) is secondary. Dates support Ethiopian (default), Gregorian, and Hijri calendars while all stored/transmitted timestamps use ISO Gregorian.

## Quick Start

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Open http://localhost:5173. `VITE_USE_MOCKS=true` in `.env` starts the MSW mock backend automatically.  
To connect the real Node.js + MySQL backend, set `VITE_USE_MOCKS=false` and `VITE_API_BASE_URL=https://your-api.example.com/api` (see [`API_CONTRACT.md`](./API_CONTRACT.md)).

### Verification Commands

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

## Demo Accounts

Password for all demo accounts: `Demo@1234`.

| Role | Email | Scope |
| --- | --- | --- |
| `SUPER_ADMIN` | `super@amhara-islamic.org` | Amhara Region (with zone filter) |
| `ZONE_ADMIN` | `zone@amhara-islamic.org` | Bahir Dar City Administration |
| `MASJID_ADMIN` | `masjid@amhara-islamic.org` | Single masjid (`inst-m-001`) |
| `FINANCE_OFFICER` | `finance@amhara-islamic.org` | Region finance & expenses |
| `ULAMA_COMMITTEE` | `ulama@amhara-islamic.org` | Region Zakat review |
| `VIEWER` | `viewer@amhara-islamic.org` | Read-only region |

## Architecture & Folder Map

```
src/
  api/          Typed REST client (client.ts) + endpoint modules
  components/
    ui/         Radix/shadcn UI primitives
    common/     DataTable, DateText, MoneyText, PhoneText, MapPicker, InstitutionMapView, FileUploader
    layout/     AppShell, Sidebar, Topbar, CommandPalette, NotificationsMenu, OnboardingTour
  features/
    auth/       Login, Forgot/Reset Password
    dashboard/  Scoped KPIs, Zakat-separated charts, date ranges, data-quality alerts
    registry/   Configurable 7-type Registry Engine, Map View, Excel Import Wizard
    people/     People directory, Positions manager, Org Chart
    campaigns/  Campaigns list, 6-step form, workflow detail
    donations/  Per-fund totals, detail drawer, printable receipt, offline entry, CSV reconciliation
    expenses/   Funds overview, threshold receipts, Zakat category warning
    events/     Calendar/table view, fast check-in mode, registrations
    approvals/  Unified inbox + Ulama Zakat Eligibility Review
    reports/    7 printable/exportable reports
    users/      Users table, invite flow, Roles & Permissions matrix
    audit/      Filterable audit log with JSON diff
    settings/   Org profile, gateways, templates, fund rules, security, Lookups Admin, My Profile
  hooks/        TanStack Query hooks, mutations, permissions, session timeout
  lib/          amharic.ts, calendar.ts, completeness.ts, export.ts, i18n.ts, money.ts, permissions.ts, phone.ts
  locales/      am.json (default), en.json
  mocks/        MSW handlers & Amharic seed data
  routes/       Lazy React Router v6 data router + ProtectedRoute + PermissionBoundary
  stores/       Zustand auth & UI preference stores
  types/        Domain & API TypeScript definitions
```

## Adding a New Institution Type

1. Add the type union to `InstitutionType` in `src/types/index.ts`.
2. Add its config entry (slug, `navKey`, `singularKey`, icon, `supportsParent`, `specificSection`) to `REGISTRY_CONFIGS` and `REGISTRY_BY_TYPE` in `src/features/registry/registryConfig.ts`.
3. Add its navigation item in `src/components/layout/nav.ts` and Amharic/English labels in `src/locales/{am,en}.json`.

## i18n Guide

- Never hard-code user-facing strings in components; use `useTranslation()` (`t('key')`).
- Add every new key to both `src/locales/am.json` and `src/locales/en.json`.
