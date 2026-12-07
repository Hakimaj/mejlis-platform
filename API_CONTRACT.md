# API Contract — Majlis Admin Frontend

Base URL: `VITE_API_BASE_URL` (defaults to `/api`).  
All protected endpoints require `Authorization: Bearer <accessToken>` and enforce server-side role & scope (`region`, `zone`, `institution`).

---

## 1. Authentication & Profile
- `POST /auth/login` — `{ identifier, password, rememberMe }` -> `Session | TwoFactorChallenge`
- `POST /auth/2fa` — `{ challengeId, code }` -> `Session`
- `POST /auth/refresh` — `{ refreshToken }` -> `Session`
- `POST /auth/logout` -> `204 No Content`
- `POST /auth/forgot-password` — `{ identifier }` -> `{ sent: boolean }`
- `POST /auth/reset-password` — `{ token, password }` -> `{ reset: boolean }`
- `GET /me` -> `User`
- `PATCH /me` — `{ name?, phone? }` -> `User`

## 2. Geography & Lookups
- `GET /geography/zones` -> `Zone[]`
- `GET /geography/cities?zoneId=` -> `City[]`
- `GET /geography/subcities?cityId=` -> `SubCity[]`
- `GET /geography/aliases` -> `SubCityAlias[]`
- `POST|PATCH|DELETE /admin/lookups/zones(/:id)` (`SUPER_ADMIN`)
- `POST|PATCH|DELETE /admin/lookups/cities(/:id)` (`SUPER_ADMIN`)
- `POST|PATCH|DELETE /admin/lookups/subcities(/:id)` (`SUPER_ADMIN`)
- `POST|DELETE /admin/lookups/aliases(/:id)` (`SUPER_ADMIN`)

## 3. Dashboard, Search & Notifications
- `GET /dashboard/summary?zoneId=&range=&dateFrom=&dateTo=` -> `DashboardSummary`
- `GET /search?q=&lang=` -> `SearchResponse`
- `GET /notifications` -> `NotificationResponse`
- `POST /audit/reveal` — `{ personId, field }` -> `{ logged: boolean }`

## 4. Institutions Registry (All 7 Types)
- `GET /institutions?type=&q=&zoneId=&cityId=&subCityId=&status=&landStatus=&approvalStatus=&yearFrom=&yearTo=&areaMin=&areaMax=&missingData=&hasMapDoc=&page=&pageSize=&sortBy=&sortDir=` -> `Paginated<InstitutionListItem>`
- `GET /institutions/check-duplicate?name=&subCityId=&excludeId=` -> `DuplicateMatch[]`
- `GET /institutions/:id` -> `InstitutionDetail`
- `POST /institutions` — `InstitutionInput` -> `InstitutionListItem` (`201`)
- `PATCH /institutions/:id` — `Partial<InstitutionInput>` -> `InstitutionListItem`
- `DELETE /institutions/:id` -> `204`
- `POST /institutions/bulk` — `{ ids, action, status? }` -> `{ affected: number }`
- `POST /institutions/import` — `{ type, rows }` -> `ImportSummary`
- `POST /institutions/:id/documents` — `DocumentUploadInput` -> `Document` (`201`)
- `PATCH /documents/:id` — `{ verified }` -> `Document`
- `DELETE /documents/:id` -> `204`

## 5. People & Positions
- `GET /people?q=&body=&title=&zoneId=&institutionId=&isActive=&hasContact=&page=&pageSize=` -> `Paginated<PersonListItem>`
- `GET /people/check-duplicate?fullName=&phone=&excludeId=` -> `Array<{ id, fullName, isPublic }>`
- `GET /people/:id` -> `PersonDetail`
- `POST /people` — `PersonInput` -> `PersonListItem` (`201`)
- `PATCH /people/:id` — `Partial<PersonInput>` -> `PersonListItem`
- `DELETE /people/:id` -> `204`
- `POST /people/:id/positions` — `PositionInput` -> `PositionWithLabels` (`201`)
- `PATCH /positions/:id` — `Partial<PositionInput>` -> `PositionWithLabels`
- `DELETE /positions/:id` -> `204`

## 6. Fundraising, Events & Approvals
- `GET /campaigns`, `GET /campaigns/:id`, `POST /campaigns`, `PATCH /campaigns/:id`, `POST /campaigns/:id/transition`, `POST /campaigns/:id/updates`
- `GET /donations` -> `DonationListResponse` (includes `totalsByFund` per fund type)
- `POST /donations/offline`, `POST /donations/:id/reverify`, `POST /donations/:id/resend-receipt`, `POST /donations/reconcile`
- `GET /expenses` -> `ExpenseListResponse` (includes per-campaign `overviews`), `POST /expenses`, `POST /expenses/publish-report`, `DELETE /expenses/:id`
- `GET /events`, `GET /events/:id`, `POST /events`, `PATCH /events/:id`, `POST /events/:id/cancel`, `GET /events/registrations`, `POST /events/:id/register`, `POST /registrations/:id/checkin`, `POST /events/:id/remind`
- `GET /approvals?kind=`, `POST /approvals/:kind/:id/decision`, `POST /approvals/zakat/:id/review`

## 7. Administration
- `GET /admin/users`, `POST /admin/users/invite`, `PATCH /admin/users/:id`, `POST /admin/users/:id/force-logout`
- `POST /access-requests`
- `GET /admin/roles`, `PATCH /admin/roles/:role`
- `GET /admin/audit?userId=&action=&entityType=&dateFrom=&dateTo=`
- `GET /admin/settings`, `PATCH /admin/settings`
