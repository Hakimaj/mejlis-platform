# API Contract — Majlis Admin Frontend

Base URL: `VITE_API_BASE_URL` (defaults to `/api`).  
All protected endpoints require `Authorization: Bearer <accessToken>` and enforce server-side role & scope (`region`, `zone`, `institution`).

---

## 1. Authentication & Profile
- `POST /auth/login` — `{ identifier, password, rememberMe }` -> `Session`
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

## 8. Public Membership

- `POST /public/membership/register` — `{ fullNameAm, fullNameEn?, phone, institutionId, categoryId?, consent, website? }` -> `{ reference, status }`
- `POST /public/membership/lookup` — `{ memberNo, phone, website? }` -> `{ member: { maskedName, homeMasjid, categoryId, status }, schedules: [...] }`
- `POST /public/membership/pay` — `{ memberNos[], scheduleIds[], method, payerPhone, amounts? }` -> `{ txRef, checkoutUrl }`
- `GET /public/membership/history?memberNo=&phone=` -> `MembershipPayment[]`

Lookup mismatches return a generic `NOT_FOUND` response. Five failures per lookup key lock the key for 15 minutes and return `LOOKUP_LOCKED`. Member names are masked in public lookup responses and private member/phone fields are not exposed.

## 9. Public Payment Contract

Membership and campaign checkout use the existing mock payment contract:

- Create: `POST /public/donations` or `POST /public/membership/pay` -> `{ donationId?, txRef, checkoutUrl, expiresAt? }`
- Status: `GET /public/donations/:txRef/status` -> `{ status, amount, fundType, campaignTitle?, receiptNo? }`
- Receipt: `GET /public/receipts?txRef=&phone=` -> printable receipt data
- Mock outcome: `POST /public/donations/:txRef/outcome` -> `{ status, idempotent }`

Outcomes are `success`, `failed`, `cancelled`, or `expired`. Success must be idempotent and must increase campaign/membership totals only once. The frontend never trusts result-page URL parameters as outcome.

## 10. Membership Allocation

Each schedule has configurable `masjidPct`, `zonePct`, and `regionPct`, which must sum to 100. The mock uses integer-cent allocation with the remainder assigned to the masjid. Public payments create membership-fund Donation rows and a `MembershipPayment` allocation snapshot. Offline payments and settlement remain administrative operations.

## 11. Backend Hardening Recommendations

- Verify payment gateway webhook signatures and replay protection.
- Store secrets and gateway keys only on the backend.
- Apply rate limits, bot/CAPTCHA protection and lookup lockout server-side.
- Validate phone, amount, schedule scope and category server-side.
- Enforce transactional, idempotent payment outcomes and receipt uniqueness.
- Do not cache `/pay/*`, `/api/public/donations/*`, `/api/public/membership/*` or `/api/public/receipts`.
- Use server-side rendering or previews for stable social-link metadata.
