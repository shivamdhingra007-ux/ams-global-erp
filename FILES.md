# Codebase map

Phase 1 of AMS Global ERP. Every path below exists.

## Data

| File | What it holds |
|---|---|
| `prisma/schema.prisma` | 26 models. Entity, User, Session, UserEntityAccess, Role, Permission, Employee, ComplianceSetting, PfConfig, EsiConfig, TdsSlab, ProfessionalTaxSlab, SalaryStructure, AuditLog, and the org masters. |
| `prisma/seed.ts` | Six entities with deliberately different compliance postures, 8 roles, 48 permissions, FY2025-26 statutory config, two salary structures, one super admin. |

## Auth and access

| File | What it does |
|---|---|
| `src/lib/auth/tokens.ts` | 15-minute access JWT, 30-day rotating refresh token. Only the SHA-256 hash of the refresh token is stored. |
| `src/lib/auth/session.ts` | `requireEntityAccess(permission)` — the workhorse. Returns a guaranteed `entityId` from the signed token after checking the permission. |
| `src/lib/auth/password.ts` | bcrypt at 12 rounds, strength validation. |
| `src/lib/rbac/permissions.ts` | The permission catalogue. Single source of truth for the 8 roles. |
| `src/middleware.ts` | Edge gate. Checks that a session *exists*, nothing more — permissions are checked at the query layer where they can't be spoofed. |
| `src/lib/crypto.ts` | AES-256-GCM for PAN, Aadhaar, bank account. Ciphertext is version-prefixed (`v1:iv:tag:data`) so keys can rotate. |
| `src/lib/audit.ts` | Fire-and-forget audit writer. Redacts `passwordHash`, `panEnc`, `aadhaarEnc`, `accountNumberEnc`, `refreshTokenHash` before persisting. |

## Payroll engine

| File | What it does |
|---|---|
| `src/lib/payroll/money.ts` | Integer paise. No float touches a rupee figure. |
| `src/lib/payroll/structure.ts` | Pure. Gross or CTC into a component breakup. BASIC first, BALANCE last, rounding drift absorbed into BALANCE. |
| `src/lib/payroll/structure.repo.ts` | Date-scoped structure lookup. Kept separate so the compute half stays testable without a database. |
| `src/lib/payroll/statutory.ts` | PF with the EPS/EPF carve, EDLI, admin charge. ESI with contribution-period stickiness. |
| `src/lib/payroll/ctc.ts` | Assembles the two into a cost and take-home view. No income tax — that belongs at payslip time. |
| `src/lib/compliance/resolve.ts` | Resolves PF/ESI/PT/TDS config **as of the payroll period start**, never `new Date()`. |
| `src/lib/compliance/alerts.ts` | Derives due-date alerts from entity toggles. A disabled statute raises no alert. |
| `scripts/reconcile-ctc-sheet.ts` | Runs the engine against `CTC_Calculator_PF.xlsx` and prints every disagreement. `npm run reconcile`. |

## API

All under `src/app/api/`, all wrapped in `handler()` which maps `AuthError` to 401/403 and `ZodError` to 422.

- `auth/login` — generic failure message (no user enumeration), lockout after 5 attempts in 15 minutes
- `auth/logout` — revokes the refresh session
- `auth/refresh` — rotation with reuse detection; a replayed token revokes every session for that user
- `auth/me` — user, role, permissions, accessible entities
- `entities/switch` — re-mints the access token with the role held **in the target entity**
- `dashboard` — entity-scoped counts, `?consolidated=true` for the group view

## UI

`src/app/(auth)/login`, `src/app/(app)/layout.tsx`, `src/app/(app)/dashboard`, `src/app/(app)/no-access`,
`src/components/layout/{Sidebar,Topbar,EntitySwitcher}`,
`src/components/dashboard/{StatCard,AlertStrip,DepartmentDonut,PeopleList}`.

Dark surfaces, gold accent, defined as Tailwind v4 `@theme` tokens in `src/styles/globals.css`.

## Not built yet

Employees, departments, attendance, leave, salary processing, payslips, finance, assets, reports.
Their nav entries exist and are permission-gated; the pages are Phase 2 onward. The sidebar
links resolve to 404 today. See `demo/` for a clickable mock of all of them.
