# AMS Global ERP — complete source

Every file in the repository, 50 of them, inline. The two demo HTML files are omitted here (they are large and standalone); they live at `demo/hrms.html` and `demo/ctc-engine.html` in the archive.


## Contents

- `package.json`
- `tsconfig.json`
- `next.config.ts`
- `postcss.config.mjs`
- `.env.example`
- `.gitignore`
- `prisma/schema.prisma`
- `prisma/seed.ts`
- `scripts/reconcile-ctc-sheet.ts`
- `src/app/(app)/dashboard/page.tsx`
- `src/app/(app)/layout.tsx`
- `src/app/(app)/no-access/page.tsx`
- `src/app/(auth)/login/page.tsx`
- `src/app/api/auth/login/route.ts`
- `src/app/api/auth/logout/route.ts`
- `src/app/api/auth/me/route.ts`
- `src/app/api/auth/refresh/route.ts`
- `src/app/api/dashboard/route.ts`
- `src/app/api/entities/switch/route.ts`
- `src/app/layout.tsx`
- `src/app/page.tsx`
- `src/components/dashboard/AlertStrip.tsx`
- `src/components/dashboard/DepartmentDonut.tsx`
- `src/components/dashboard/PeopleList.tsx`
- `src/components/dashboard/StatCard.tsx`
- `src/components/layout/EntitySwitcher.tsx`
- `src/components/layout/Sidebar.tsx`
- `src/components/layout/Topbar.tsx`
- `src/lib/api.ts`
- `src/lib/audit.ts`
- `src/lib/auth/password.ts`
- `src/lib/auth/session.ts`
- `src/lib/auth/tokens.ts`
- `src/lib/cn.ts`
- `src/lib/compliance/alerts.ts`
- `src/lib/compliance/resolve.ts`
- `src/lib/crypto.ts`
- `src/lib/db/prisma.ts`
- `src/lib/format.ts`
- `src/lib/navigation.ts`
- `src/lib/payroll/ctc.ts`
- `src/lib/payroll/money.ts`
- `src/lib/payroll/statutory.ts`
- `src/lib/payroll/structure.repo.ts`
- `src/lib/payroll/structure.ts`
- `src/lib/rbac/permissions.ts`
- `src/middleware.ts`
- `src/styles/globals.css`
- `FILES.md`
- `README.md`

---


## `package.json`

```json
{
  "name": "ams-global-erp",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "prisma generate && next build",
    "start": "next start",
    "lint": "next lint",
    "typecheck": "tsc --noEmit",
    "db:migrate": "prisma migrate dev",
    "db:deploy": "prisma migrate deploy",
    "db:seed": "tsx prisma/seed.ts",
    "db:studio": "prisma studio",
    "keygen": "node -e \"console.log(require('crypto').randomBytes(32).toString('base64'))\"",
    "reconcile": "tsx scripts/reconcile-ctc-sheet.ts"
  },
  "prisma": {
    "seed": "tsx prisma/seed.ts"
  },
  "dependencies": {
    "@prisma/client": "^6.2.1",
    "bcryptjs": "^2.4.3",
    "clsx": "^2.1.1",
    "jose": "^5.9.6",
    "lucide-react": "^0.469.0",
    "next": "^15.1.4",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "recharts": "^2.15.0",
    "tailwind-merge": "^2.6.0",
    "zod": "^3.24.1"
  },
  "devDependencies": {
    "@tailwindcss/postcss": "^4.0.0",
    "@types/bcryptjs": "^2.4.6",
    "@types/node": "^22.10.5",
    "@types/react": "^19.0.4",
    "prisma": "^6.2.1",
    "tailwindcss": "^4.0.0",
    "tsx": "^4.19.2",
    "typescript": "^5.7.3",
    "@types/react-dom": "^19.0.2"
  }
}
```


## `tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "ES2022"],
    "allowJs": false,
    "skipLibCheck": true,
    "strict": true,
    "noUncheckedIndexedAccess": false,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```


## `next.config.ts`

```ts
import type { NextConfig } from 'next';

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  serverExternalPackages: ['@prisma/client', 'bcryptjs'],
  experimental: {
    // Payroll figures must never be served from a stale cache.
    staleTimes: { dynamic: 0, static: 30 },
  },
};

export default config;
```


## `postcss.config.mjs`

```js
export default { plugins: { '@tailwindcss/postcss': {} } };
```


## `.env.example`

```bash
# Postgres
DATABASE_URL="postgresql://ams:ams@localhost:5432/ams_erp?schema=public"

# Sign JWTs. 32+ chars. Rotating this signs everyone out — that is intended.
JWT_SECRET="change-me-to-a-long-random-string-at-least-32-chars"

# AES-256-GCM key for PAN / Aadhaar / bank account columns.
# Generate with: npm run keygen
# Losing this makes encrypted columns unreadable. Back it up in a secrets manager,
# never in git, and never alongside a database dump.
FIELD_ENCRYPTION_KEY=""

# Used only by prisma/seed.ts. Remove after the first seed.
SEED_ADMIN_PASSWORD=""

NODE_ENV="development"
```


## `.gitignore`

```gitignore
node_modules/
.next/
out/
build/

# Never commit these. FIELD_ENCRYPTION_KEY is not recoverable, and a repo
# containing it plus a database dump is a PAN/Aadhaar breach.
.env
.env.local
.env.*.local

*.log
.DS_Store
prisma/*.db
coverage/
```


## `prisma/schema.prisma`

```prisma
// AMS Global ERP — Phase 1 schema
// Multi-tenant: shared DB, shared schema, mandatory entityId scoping.
// NOTHING statutory is hardcoded. All rates/ceilings/slabs live in config tables
// with effectiveFrom/effectiveTo so historical payroll runs stay reproducible.

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ---------------------------------------------------------------------------
// ENUMS
// ---------------------------------------------------------------------------

enum EmployeeStatus {
  ACTIVE
  INACTIVE
  RESIGNED
  TERMINATED
  ON_NOTICE
  ABSCONDING
}

enum EmploymentType {
  FULL_TIME
  PART_TIME
  CONTRACT
  INTERN
  CONSULTANT
}

enum Gender {
  MALE
  FEMALE
  OTHER
}

enum UserStatus {
  ACTIVE
  DISABLED
  LOCKED
  INVITED
}

enum AuditAction {
  CREATE
  UPDATE
  DELETE
  LOGIN
  LOGIN_FAILED
  LOGOUT
  ENTITY_SWITCH
  EXPORT
  APPROVE
  REJECT
  OVERRIDE
}

enum ContributionBase {
  BASIC
  BASIC_PLUS_DA
  GROSS
  GROSS_MINUS_HRA
  CUSTOM
}

enum RoundingMode {
  NONE
  NEAREST_RUPEE
  CEIL_RUPEE
  FLOOR_RUPEE
}

enum StatutoryKind {
  PF
  ESI
  TDS
  PT
  LWF
  GRATUITY
  BONUS
}

// ---------------------------------------------------------------------------
// TENANT ROOT
// ---------------------------------------------------------------------------

model Entity {
  id           String  @id @default(cuid())
  code         String  @unique // ADZ, SNK, DGC, INL, DTX, AMS
  legalName    String
  brandName    String
  logoUrl      String?
  isActive     Boolean @default(true)

  // Statutory identity — nullable because not every entity registers for everything
  gstin        String?
  pan          String?
  tan          String?
  cin          String?
  pfNumber     String?
  esiNumber    String?
  ptRegNumber  String?
  lwfNumber    String?

  // Registered address
  addressLine1 String?
  addressLine2 String?
  city         String?
  stateCode    String? // drives PT slab + ESI applicability by state
  pincode      String?
  country      String  @default("IN")

  // Employee code generation, e.g. prefix "AMS" + padded seq => AMS1001
  empCodePrefix String @default("EMP")
  empCodeSeq    Int    @default(1000)
  empCodePadTo  Int    @default(4)

  financialYearStartMonth Int @default(4) // April

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  deletedAt DateTime?

  bankAccounts      EntityBankAccount[]
  userAccess        UserEntityAccess[]
  employees         Employee[]
  departments       Department[]
  designations      Designation[]
  locations         WorkLocation[]
  shifts            Shift[]
  grades            Grade[]
  holidays          Holiday[]
  complianceSetting ComplianceSetting?
  pfConfigs         PfConfig[]
  esiConfigs        EsiConfig[]
  tdsSlabs          TdsSlab[]
  ptSlabs           ProfessionalTaxSlab[]
  lwfConfigs        LwfConfig[]
  statutoryDueDates StatutoryDueDate[]
  payrollSetting    PayrollSetting?
  attendanceSetting AttendanceSetting?
  salaryStructures  SalaryStructure[]
  auditLogs         AuditLog[]

  @@index([isActive])
  @@map("entities")
}

model EntityBankAccount {
  id            String  @id @default(cuid())
  entityId      String
  bankName      String
  accountNumber String
  ifsc          String
  branch        String?
  isPrimary     Boolean @default(false)

  entity Entity @relation(fields: [entityId], references: [id], onDelete: Cascade)

  @@unique([entityId, accountNumber])
  @@index([entityId])
  @@map("entity_bank_accounts")
}

// ---------------------------------------------------------------------------
// AUTH + RBAC
// ---------------------------------------------------------------------------

model User {
  id            String     @id @default(cuid())
  email         String     @unique
  passwordHash  String
  fullName      String
  avatarUrl     String?
  phone         String?
  status        UserStatus @default(INVITED)
  isSuperAdmin  Boolean    @default(false) // bypasses entity scoping; still audited

  failedLoginCount Int       @default(0)
  lockedUntil      DateTime?
  lastLoginAt      DateTime?

  // 2FA (Phase 6 — columns land now so migrations stay additive)
  twoFactorSecret  String?
  twoFactorEnabled Boolean @default(false)

  defaultEntityId String?

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  deletedAt DateTime?

  entityAccess UserEntityAccess[]
  sessions     Session[]
  employee     Employee?
  auditLogs    AuditLog[]

  @@index([status])
  @@map("users")
}

model Session {
  id               String   @id @default(cuid())
  userId           String
  refreshTokenHash String   @unique
  userAgent        String?
  ipAddress        String?
  expiresAt        DateTime
  revokedAt        DateTime?
  createdAt        DateTime @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@map("sessions")
}

/// A user gets one role per entity. Access to an entity == a row here.
model UserEntityAccess {
  id       String @id @default(cuid())
  userId   String
  entityId String
  roleId   String

  createdAt DateTime @default(now())

  user   User   @relation(fields: [userId], references: [id], onDelete: Cascade)
  entity Entity @relation(fields: [entityId], references: [id], onDelete: Cascade)
  role   Role   @relation(fields: [roleId], references: [id])

  @@unique([userId, entityId])
  @@index([entityId])
  @@map("user_entity_access")
}

model Role {
  id          String  @id @default(cuid())
  key         String  @unique // SUPER_ADMIN, ENTITY_ADMIN, HR_ADMIN, ...
  name        String
  description String?
  isSystem    Boolean @default(false) // system roles cannot be deleted

  permissions RolePermission[]
  userAccess  UserEntityAccess[]

  @@map("roles")
}

model Permission {
  id     String @id @default(cuid())
  key    String @unique // "employee:create", "payroll:approve"
  module String
  action String

  roles RolePermission[]

  @@index([module])
  @@map("permissions")
}

model RolePermission {
  roleId       String
  permissionId String

  role       Role       @relation(fields: [roleId], references: [id], onDelete: Cascade)
  permission Permission @relation(fields: [permissionId], references: [id], onDelete: Cascade)

  @@id([roleId, permissionId])
  @@map("role_permissions")
}

// ---------------------------------------------------------------------------
// ORG MASTERS (all entity-scoped)
// ---------------------------------------------------------------------------

model Department {
  id       String  @id @default(cuid())
  entityId String
  name     String
  code     String?
  headId   String?
  isActive Boolean @default(true)

  entity    Entity     @relation(fields: [entityId], references: [id], onDelete: Cascade)
  head      Employee?  @relation("DepartmentHead", fields: [headId], references: [id])
  employees Employee[] @relation("EmployeeDepartment")

  @@unique([entityId, name])
  @@index([entityId])
  @@map("departments")
}

model Designation {
  id       String  @id @default(cuid())
  entityId String
  title    String
  level    Int?
  isActive Boolean @default(true)

  entity    Entity     @relation(fields: [entityId], references: [id], onDelete: Cascade)
  employees Employee[]

  @@unique([entityId, title])
  @@index([entityId])
  @@map("designations")
}

model WorkLocation {
  id        String  @id @default(cuid())
  entityId  String
  name      String
  address   String?
  latitude  Decimal? @db.Decimal(10, 7)
  longitude Decimal? @db.Decimal(10, 7)
  radiusM   Int      @default(150) // geo-fence radius, metres
  isActive  Boolean  @default(true)

  entity    Entity     @relation(fields: [entityId], references: [id], onDelete: Cascade)
  employees Employee[]

  @@unique([entityId, name])
  @@index([entityId])
  @@map("work_locations")
}

model Shift {
  id           String  @id @default(cuid())
  entityId     String
  name         String
  startTime    String  // "09:30" stored as local wall-clock, not UTC
  endTime      String
  graceMinutes Int     @default(10)
  halfDayHours Decimal @default(4) @db.Decimal(4, 2)
  fullDayHours Decimal @default(8) @db.Decimal(4, 2)
  isNightShift Boolean @default(false)
  isActive     Boolean @default(true)

  entity    Entity     @relation(fields: [entityId], references: [id], onDelete: Cascade)
  employees Employee[]

  @@unique([entityId, name])
  @@index([entityId])
  @@map("shifts")
}

model Grade {
  id       String @id @default(cuid())
  entityId String
  name     String
  rank     Int    @default(0)

  entity    Entity     @relation(fields: [entityId], references: [id], onDelete: Cascade)
  employees Employee[]

  @@unique([entityId, name])
  @@map("grades")
}

model Holiday {
  id         String   @id @default(cuid())
  entityId   String
  name       String
  date       DateTime @db.Date
  isOptional Boolean  @default(false)

  entity Entity @relation(fields: [entityId], references: [id], onDelete: Cascade)

  @@unique([entityId, date, name])
  @@index([entityId, date])
  @@map("holidays")
}

// ---------------------------------------------------------------------------
// EMPLOYEE
// ---------------------------------------------------------------------------

model Employee {
  id       String @id @default(cuid())
  entityId String
  empCode  String // unique per entity, generated from Entity.empCodePrefix
  userId   String? @unique // linked account for self-service

  // Personal
  firstName   String
  lastName    String
  dateOfBirth DateTime? @db.Date
  gender      Gender?
  bloodGroup  String?
  maritalStatus String?
  personalEmail String?
  workEmail     String?
  phone         String?
  emergencyContactName  String?
  emergencyContactPhone String?

  // Employment
  dateOfJoining  DateTime  @db.Date
  dateOfLeaving  DateTime? @db.Date
  status         EmployeeStatus @default(ACTIVE)
  employmentType EmploymentType @default(FULL_TIME)
  departmentId   String?
  designationId  String?
  locationId     String?
  shiftId        String?
  gradeId        String?
  salaryStructureId String?
  reportingManagerId String?

  // Biometric mapping — ESSL device user id, not the same as empCode
  biometricId String?

  // Statutory identity (encrypted at rest — see lib/crypto.ts)
  panEnc      String?
  aadhaarEnc  String?
  uan         String?
  pfNumber    String?
  esiNumber   String?
  pfJoiningDate  DateTime? @db.Date
  esiJoiningDate DateTime? @db.Date

  // Employee-level statutory overrides. NULL = inherit entity setting.
  // An employee excluded from PF (e.g. international worker exemption,
  // or joined above ceiling with no prior UAN) is set false here.
  pfApplicable  Boolean?
  esiApplicable Boolean?
  ptApplicable  Boolean?

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  deletedAt DateTime?

  entity           Entity        @relation(fields: [entityId], references: [id], onDelete: Cascade)
  user             User?         @relation(fields: [userId], references: [id])
  department       Department?   @relation("EmployeeDepartment", fields: [departmentId], references: [id])
  designation      Designation?  @relation(fields: [designationId], references: [id])
  location         WorkLocation? @relation(fields: [locationId], references: [id])
  shift            Shift?        @relation(fields: [shiftId], references: [id])
  grade            Grade?           @relation(fields: [gradeId], references: [id])
  reportingManager Employee?     @relation("ReportsTo", fields: [reportingManagerId], references: [id])
  directReports    Employee[]    @relation("ReportsTo")
  headedDepartments Department[] @relation("DepartmentHead")
  bankAccount      EmployeeBankAccount?

  @@unique([entityId, empCode])
  @@index([entityId, status])
  @@index([entityId, departmentId])
  @@index([reportingManagerId])
  @@index([biometricId])
  @@map("employees")
}

model EmployeeBankAccount {
  id               String @id @default(cuid())
  employeeId       String @unique
  accountHolder    String
  accountNumberEnc String
  ifsc             String
  bankName         String
  branch           String?

  employee Employee @relation(fields: [employeeId], references: [id], onDelete: Cascade)

  @@map("employee_bank_accounts")
}

// ---------------------------------------------------------------------------
// COMPLIANCE CONFIGURATION — the heart of the requirement.
// Master switches per entity; versioned rate tables underneath.
// ---------------------------------------------------------------------------

model ComplianceSetting {
  id       String @id @default(cuid())
  entityId String @unique

  pfEnabled  Boolean @default(false)
  esiEnabled Boolean @default(false)
  ptEnabled  Boolean @default(false)
  tdsEnabled Boolean @default(false)
  lwfEnabled Boolean @default(false)

  gratuityEnabled Boolean @default(false)
  bonusEnabled    Boolean @default(false)

  // How many days before a due date to raise the dashboard alert
  alertLeadDays Int @default(5)

  entity Entity @relation(fields: [entityId], references: [id], onDelete: Cascade)

  @@map("compliance_settings")
}

/// Versioned. A payroll run for May 2025 resolves the config where
/// effectiveFrom <= periodStart AND (effectiveTo IS NULL OR effectiveTo >= periodStart).
model PfConfig {
  id       String @id @default(cuid())
  entityId String

  employeeRatePct Decimal @db.Decimal(6, 3)
  employerRatePct Decimal @db.Decimal(6, 3)
  epsRatePct      Decimal @db.Decimal(6, 3) // carved out of employer share
  edliRatePct     Decimal @db.Decimal(6, 3)
  adminChargePct  Decimal @db.Decimal(6, 3)

  wageCeiling       Decimal @db.Decimal(12, 2)
  /// If false, contribution is computed on actual wage above the ceiling.
  capAtCeiling      Boolean @default(true)
  /// Some entities restrict EPS to the ceiling even when PF is uncapped.
  capEpsAtCeiling   Boolean @default(true)
  contributionBase  ContributionBase @default(BASIC_PLUS_DA)
  rounding          RoundingMode     @default(NEAREST_RUPEE)

  /// New joiner earning above ceiling with no existing UAN may be excluded.
  excludeNewJoinerAboveCeiling Boolean @default(false)

  effectiveFrom DateTime  @db.Date
  effectiveTo   DateTime? @db.Date

  entity Entity @relation(fields: [entityId], references: [id], onDelete: Cascade)

  @@index([entityId, effectiveFrom])
  @@map("pf_configs")
}

model EsiConfig {
  id       String @id @default(cuid())
  entityId String

  employeeRatePct Decimal @db.Decimal(6, 3)
  employerRatePct Decimal @db.Decimal(6, 3)
  wageCeiling     Decimal @db.Decimal(12, 2)

  contributionBase ContributionBase @default(GROSS)
  rounding         RoundingMode     @default(CEIL_RUPEE)

  /// ESI contribution periods: once an employee is in, they stay in until the
  /// period closes even if wages cross the ceiling mid-period.
  contributionPeriod1Start Int @default(4)  // April
  contributionPeriod2Start Int @default(10) // October

  effectiveFrom DateTime  @db.Date
  effectiveTo   DateTime? @db.Date

  entity Entity @relation(fields: [entityId], references: [id], onDelete: Cascade)

  @@index([entityId, effectiveFrom])
  @@map("esi_configs")
}

model TdsSlab {
  id       String @id @default(cuid())
  entityId String

  regime        String  // "OLD" | "NEW"
  financialYear String  // "2025-26"
  ageBracket    String  @default("BELOW_60") // BELOW_60 | SENIOR | SUPER_SENIOR

  fromAmount Decimal  @db.Decimal(14, 2)
  toAmount   Decimal? @db.Decimal(14, 2) // NULL = no upper bound
  ratePct    Decimal  @db.Decimal(6, 3)

  surchargePct   Decimal @default(0) @db.Decimal(6, 3)
  cessPct        Decimal @default(4) @db.Decimal(6, 3)
  rebateLimit    Decimal? @db.Decimal(14, 2) // 87A threshold
  rebateAmount   Decimal? @db.Decimal(14, 2)
  standardDeduction Decimal @default(0) @db.Decimal(14, 2)

  entity Entity @relation(fields: [entityId], references: [id], onDelete: Cascade)

  @@index([entityId, financialYear, regime])
  @@map("tds_slabs")
}

model ProfessionalTaxSlab {
  id       String @id @default(cuid())
  entityId String

  stateCode String
  gender    Gender? // some states differ by gender
  month     Int?    // e.g. Maharashtra's Feb differs; NULL = all months

  fromAmount Decimal  @db.Decimal(12, 2)
  toAmount   Decimal? @db.Decimal(12, 2)
  taxAmount  Decimal  @db.Decimal(10, 2)

  effectiveFrom DateTime  @db.Date
  effectiveTo   DateTime? @db.Date

  entity Entity @relation(fields: [entityId], references: [id], onDelete: Cascade)

  @@index([entityId, stateCode])
  @@map("professional_tax_slabs")
}

model LwfConfig {
  id                 String   @id @default(cuid())
  entityId           String
  stateCode          String
  employeeAmount     Decimal  @db.Decimal(10, 2)
  employerAmount     Decimal  @db.Decimal(10, 2)
  deductionMonths    Int[]    // e.g. [6, 12]
  effectiveFrom      DateTime @db.Date
  effectiveTo        DateTime? @db.Date

  entity Entity @relation(fields: [entityId], references: [id], onDelete: Cascade)

  @@index([entityId, stateCode])
  @@map("lwf_configs")
}

model StatutoryDueDate {
  id       String @id @default(cuid())
  entityId String
  kind     StatutoryKind

  /// Day of the month the payment/return is due for the PRIOR month's payroll.
  dueDayOfMonth Int
  monthOffset   Int    @default(1) // 1 = next month
  label         String
  isActive      Boolean @default(true)

  entity Entity @relation(fields: [entityId], references: [id], onDelete: Cascade)

  @@unique([entityId, kind])
  @@map("statutory_due_dates")
}

// ---------------------------------------------------------------------------
// PAYROLL / ATTENDANCE SETTINGS (Phase 2+ consumes these; defined now)
// ---------------------------------------------------------------------------

/// What the user types in when defining a salary. Gross-driven means the
/// offer is "₹20,000/month gross" and CTC is derived. CTC-driven is the
/// reverse. These produce different numbers; an entity must pick one.
enum SalaryInput {
  GROSS
  CTC
}

enum ComponentType {
  EARNING
  DEDUCTION
}

enum ComponentCalcType {
  FLAT
  PCT_OF_GROSS
  PCT_OF_BASIC
  PCT_OF_CTC
  /// Absorbs whatever is left of the driver after all other components.
  BALANCE
}

/// A named breakup template. Interns and full-time staff usually get
/// different splits (e.g. Basic 70% vs 40%), so the structure — not the
/// entity — owns the components.
model SalaryStructure {
  id       String @id @default(cuid())
  entityId String
  code     String
  name     String

  drivenBy  SalaryInput      @default(GROSS)
  appliesTo EmploymentType[]
  isDefault Boolean          @default(false)

  effectiveFrom DateTime  @db.Date
  effectiveTo   DateTime? @db.Date

  entity     Entity                     @relation(fields: [entityId], references: [id], onDelete: Cascade)
  components SalaryStructureComponent[]

  @@unique([entityId, code])
  @@index([entityId, effectiveFrom])
  @@map("salary_structures")
}

model SalaryStructureComponent {
  id          String @id @default(cuid())
  structureId String
  code        String // BASIC, HRA, SPECIAL, CONVEYANCE
  name        String

  type     ComponentType
  calcType ComponentCalcType
  value    Decimal?          @db.Decimal(12, 4)
  /// Hard rupee cap on the computed amount (e.g. conveyance ₹1,600).
  capAmount Decimal?         @db.Decimal(12, 2)

  isTaxable     Boolean      @default(true)
  partOfPfBase  Boolean      @default(false)
  partOfEsiBase Boolean      @default(true)
  proRateOnLop  Boolean      @default(true)
  rounding      RoundingMode @default(NEAREST_RUPEE)
  displayOrder  Int          @default(0)
  isActive      Boolean      @default(true)

  structure SalaryStructure @relation(fields: [structureId], references: [id], onDelete: Cascade)

  @@unique([structureId, code])
  @@map("salary_structure_components")
}

model PayrollSetting {
  id                 String  @id @default(cuid())
  entityId           String  @unique
  payDayOfMonth      Int     @default(31)
  /// CALENDAR_DAYS | FIXED_30 | WORKING_DAYS — changes the LOP divisor
  lopCalculationBase String  @default("CALENDAR_DAYS")
  cutoffDay          Int     @default(25)
  roundNetPay        RoundingMode @default(NEAREST_RUPEE)
  requireFinanceApproval Boolean @default(true)

  /// Employer-side PF costs that some entities load into CTC and some absorb.
  /// EDLI and PF admin charges are legally payable either way; this only
  /// controls whether they are shown to the employee as part of their CTC.
  includeEdliInCtc         Boolean @default(false)
  includeAdminChargeInCtc  Boolean @default(false)
  includeGratuityInCtc     Boolean @default(false)

  entity Entity @relation(fields: [entityId], references: [id], onDelete: Cascade)

  @@map("payroll_settings")
}

model AttendanceSetting {
  id       String @id @default(cuid())
  entityId String @unique

  weeklyOffDays   Int[]   @default([0]) // 0 = Sunday
  lateMarksToLop  Int     @default(3)
  overtimeEnabled Boolean @default(false)
  overtimeMultiplier Decimal @default(1) @db.Decimal(4, 2)
  geoFenceEnforced Boolean @default(true)
  selfieRequired   Boolean @default(false)

  esslDeviceIp   String?
  esslDevicePort Int?    @default(4370)
  esslSyncCron   String? @default("*/15 * * * *")

  entity Entity @relation(fields: [entityId], references: [id], onDelete: Cascade)

  @@map("attendance_settings")
}

// ---------------------------------------------------------------------------
// AUDIT
// ---------------------------------------------------------------------------

model AuditLog {
  id       String @id @default(cuid())
  entityId String?
  userId   String?

  action     AuditAction
  module     String
  recordType String?
  recordId   String?

  /// Only changed keys, with encrypted fields masked before write.
  before Json?
  after  Json?

  ipAddress String?
  userAgent String?
  createdAt DateTime @default(now())

  entity Entity? @relation(fields: [entityId], references: [id])
  user   User?   @relation(fields: [userId], references: [id])

  @@index([entityId, createdAt])
  @@index([recordType, recordId])
  @@index([userId])
  @@map("audit_logs")
}
```


## `prisma/seed.ts`

```ts
import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/lib/auth/password';
import { ALL_PERMISSIONS, ROLE_PERMISSIONS, ROLE_KEYS } from '../src/lib/rbac/permissions';

const prisma = new PrismaClient();

const ROLE_NAMES: Record<string, string> = {
  SUPER_ADMIN: 'Super Admin',
  ENTITY_ADMIN: 'Entity Admin',
  HR_ADMIN: 'HR Admin',
  PAYROLL_ADMIN: 'Payroll Admin',
  FINANCE_ADMIN: 'Finance Admin',
  MANAGER: 'Reporting Manager',
  EMPLOYEE: 'Employee',
  AUDITOR: 'Auditor (read-only)',
};

/**
 * Compliance posture differs per entity ON PURPOSE. AMS Group and TheAdzplug
 * are past 20 employees so PF applies; the smaller studios are not yet
 * registered. Nothing here is a default the app assumes — every flag is a
 * deliberate row an admin can change in Compliance settings.
 */
const ENTITIES = [
  { code: 'ADZ', brandName: 'TheAdzplug',  legalName: 'Adz Meta Solutions Pvt Ltd', prefix: 'ADZ', state: 'UP', pf: true,  esi: true,  pt: false, tds: true },
  { code: 'SNK', brandName: 'SnackMedia',  legalName: 'Snack Media Pvt Ltd',        prefix: 'SNK', state: 'DL', pf: true,  esi: false, pt: false, tds: true },
  { code: 'DGC', brandName: 'Digi Clickk', legalName: 'Digi Clickk Pvt Ltd',        prefix: 'DGC', state: 'DL', pf: false, esi: false, pt: false, tds: true },
  { code: 'INL', brandName: 'Inloop',      legalName: 'Inloop Media Pvt Ltd',       prefix: 'INL', state: 'MH', pf: true,  esi: true,  pt: true,  tds: true },
  { code: 'DTX', brandName: 'Dotix',       legalName: 'Dotix Technologies Pvt Ltd', prefix: 'DTX', state: 'KA', pf: false, esi: false, pt: true,  tds: true },
  { code: 'AMS', brandName: 'AMS Group',   legalName: 'AMS Group Holdings Pvt Ltd', prefix: 'AMS', state: 'UP', pf: true,  esi: true,  pt: false, tds: true },
];

/**
 * Rates as of FY 2025-26. These are SEED VALUES, not constants. When EPFO or
 * CBDT revises them, an admin adds a new row with a later effectiveFrom —
 * the old row stays so past payroll runs remain reproducible.
 */
const PF_DEFAULTS = {
  employeeRatePct: 12, employerRatePct: 12, epsRatePct: 8.33,
  edliRatePct: 0.5, adminChargePct: 0.5, wageCeiling: 15000,
};
const ESI_DEFAULTS = { employeeRatePct: 0.75, employerRatePct: 3.25, wageCeiling: 21000 };

const NEW_REGIME_SLABS = [
  { fromAmount: 0,       toAmount: 400000,  ratePct: 0 },
  { fromAmount: 400001,  toAmount: 800000,  ratePct: 5 },
  { fromAmount: 800001,  toAmount: 1200000, ratePct: 10 },
  { fromAmount: 1200001, toAmount: 1600000, ratePct: 15 },
  { fromAmount: 1600001, toAmount: 2000000, ratePct: 20 },
  { fromAmount: 2000001, toAmount: 2400000, ratePct: 25 },
  { fromAmount: 2400001, toAmount: null,    ratePct: 30 },
];

const DUE_DATES = [
  { kind: 'PF'  as const, dueDayOfMonth: 15, label: 'PF payment due' },
  { kind: 'ESI' as const, dueDayOfMonth: 15, label: 'ESI payment due' },
  { kind: 'TDS' as const, dueDayOfMonth: 7,  label: 'TDS payment due' },
  { kind: 'PT'  as const, dueDayOfMonth: 20, label: 'Professional tax due' },
];

/**
 * Mirrors CTC_Calculator_PF.xlsx. Two structures, because interns and
 * full-time staff are split differently (Basic 70% vs 40% of gross).
 * Both are gross-driven: the offer states monthly gross, CTC is derived.
 */
const SALARY_STRUCTURES = [
  {
    code: 'FT',
    name: 'Full time (Basic 40% of gross)',
    appliesTo: ['FULL_TIME', 'PART_TIME', 'CONTRACT'] as const,
    isDefault: true,
    components: [
      { code: 'BASIC',   name: 'Basic salary',        calcType: 'PCT_OF_GROSS', value: 40,   cap: null,   pf: true,  esi: true, order: 1 },
      { code: 'HRA',     name: 'House rent allowance', calcType: 'PCT_OF_BASIC', value: 40,   cap: null,   pf: false, esi: true, order: 2 },
      { code: 'CONV',    name: 'Conveyance',           calcType: 'FLAT',         value: 1600, cap: 1600,   pf: false, esi: true, order: 3 },
      { code: 'SPECIAL', name: 'Special allowance',    calcType: 'BALANCE',      value: null, cap: null,   pf: false, esi: true, order: 4 },
    ],
  },
  {
    code: 'INT',
    name: 'Intern (Basic 70% of gross)',
    appliesTo: ['INTERN'] as const,
    isDefault: false,
    components: [
      { code: 'BASIC',   name: 'Basic salary',      calcType: 'PCT_OF_GROSS', value: 70, cap: null, pf: true,  esi: true, order: 1 },
      { code: 'SPECIAL', name: 'Special allowance', calcType: 'PCT_OF_GROSS', value: 30, cap: null, pf: false, esi: true, order: 2 },
    ],
  },
];
async function main() {
  console.log('Seeding permissions…');
  await prisma.permission.createMany({
    data: ALL_PERMISSIONS.map((key) => {
      const [module, action] = key.split(':');
      return { key, module, action };
    }),
    skipDuplicates: true,
  });
  const permissions = await prisma.permission.findMany();
  const permId = new Map(permissions.map((p) => [p.key, p.id]));

  console.log('Seeding roles…');
  for (const key of ROLE_KEYS) {
    const role = await prisma.role.upsert({
      where: { key },
      update: { name: ROLE_NAMES[key] },
      create: { key, name: ROLE_NAMES[key], isSystem: true },
    });
    await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
    await prisma.rolePermission.createMany({
      data: ROLE_PERMISSIONS[key]
        .map((pk) => permId.get(pk))
        .filter(Boolean)
        .map((permissionId) => ({ roleId: role.id, permissionId: permissionId! })),
      skipDuplicates: true,
    });
  }

  console.log('Seeding entities…');
  const effectiveFrom = new Date('2025-04-01');

  for (const e of ENTITIES) {
    const entity = await prisma.entity.upsert({
      where: { code: e.code },
      update: {},
      create: {
        code: e.code,
        legalName: e.legalName,
        brandName: e.brandName,
        stateCode: e.state,
        country: 'IN',
        empCodePrefix: e.prefix,
        empCodeSeq: 1000,
      },
    });

    await prisma.complianceSetting.upsert({
      where: { entityId: entity.id },
      update: {},
      create: {
        entityId: entity.id,
        pfEnabled: e.pf,
        esiEnabled: e.esi,
        ptEnabled: e.pt,
        tdsEnabled: e.tds,
        lwfEnabled: false,
        gratuityEnabled: e.pf,
        alertLeadDays: 7,
      },
    });

    if (e.pf) {
      await prisma.pfConfig.create({
        data: { entityId: entity.id, ...PF_DEFAULTS, contributionBase: 'BASIC_PLUS_DA', effectiveFrom },
      });
    }
    if (e.esi) {
      await prisma.esiConfig.create({
        data: { entityId: entity.id, ...ESI_DEFAULTS, contributionBase: 'GROSS', effectiveFrom },
      });
    }
    if (e.tds) {
      await prisma.tdsSlab.createMany({
        data: NEW_REGIME_SLABS.map((s) => ({
          entityId: entity.id,
          regime: 'NEW',
          financialYear: '2025-26',
          standardDeduction: 75000,
          rebateLimit: 1200000,
          ...s,
        })),
      });
    }

    await prisma.statutoryDueDate.createMany({
      data: DUE_DATES.map((d) => ({ entityId: entity.id, ...d, monthOffset: 1 })),
      skipDuplicates: true,
    });

    await prisma.payrollSetting.upsert({
      where: { entityId: entity.id }, update: {}, create: { entityId: entity.id },
    });
    await prisma.attendanceSetting.upsert({
      where: { entityId: entity.id }, update: {}, create: { entityId: entity.id, weeklyOffDays: [0] },
    });

    for (const st of SALARY_STRUCTURES) {
      const structure = await prisma.salaryStructure.upsert({
        where: { entityId_code: { entityId: entity.id, code: st.code } },
        update: {},
        create: {
          entityId: entity.id,
          code: st.code,
          name: st.name,
          drivenBy: 'GROSS',
          appliesTo: [...st.appliesTo],
          isDefault: st.isDefault,
          effectiveFrom: new Date('2025-04-01'),
        },
      });
      await prisma.salaryStructureComponent.createMany({
        data: st.components.map((c) => ({
          structureId: structure.id,
          code: c.code,
          name: c.name,
          type: 'EARNING' as const,
          calcType: c.calcType as never,
          value: c.value,
          capAmount: c.cap,
          partOfPfBase: c.pf,
          partOfEsiBase: c.esi,
          displayOrder: c.order,
        })),
        skipDuplicates: true,
      });
    }

    for (const name of ['Engineering', 'Finance', 'HR', 'Operations', 'Sales', 'Design']) {
      await prisma.department.upsert({
        where: { entityId_name: { entityId: entity.id, name } },
        update: {},
        create: { entityId: entity.id, name },
      });
    }
    console.log(`  ${e.code}  PF=${e.pf ? 'on ' : 'off'}  ESI=${e.esi ? 'on ' : 'off'}  PT=${e.pt ? 'on ' : 'off'}`);
  }

  console.log('Seeding super admin…');
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!password) throw new Error('Set SEED_ADMIN_PASSWORD before seeding. Do not commit it.');

  const ams = await prisma.entity.findUniqueOrThrow({ where: { code: 'AMS' } });
  await prisma.user.upsert({
    where: { email: 'admin@amsgroup.in' },
    update: {},
    create: {
      email: 'admin@amsgroup.in',
      passwordHash: await hashPassword(password),
      fullName: 'Aakash Sharma',
      status: 'ACTIVE',
      isSuperAdmin: true,
      defaultEntityId: ams.id,
    },
  });

  console.log('Done. Sign in as admin@amsgroup.in');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
```


## `scripts/reconcile-ctc-sheet.ts`

```ts
/**
 * Reconciles the payroll engine against CTC_Calculator_PF.xlsx.
 *
 * Run: npx tsx scripts/reconcile-ctc-sheet.ts
 *
 * Every row the engine disagrees with is a decision someone has to make,
 * not a bug to paper over. Differences are printed with the reason.
 */
import { toPaise, toRupees } from '../src/lib/payroll/money';
import { computeBreakup } from '../src/lib/payroll/structure';
import { computeCtc } from '../src/lib/payroll/ctc';

const r = (p: number) => `₹${toRupees(p).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;

const PF: any = {
  employeeRatePct: 12, employerRatePct: 12, epsRatePct: 8.33,
  edliRatePct: 0.5, adminChargePct: 0.5,
  wageCeiling: 15000, capAtCeiling: true, capEpsAtCeiling: true,
  rounding: 'NEAREST_RUPEE',
};
const ESI: any = {
  employeeRatePct: 0.75, employerRatePct: 3.25, wageCeiling: 21000,
  rounding: 'CEIL_RUPEE', contributionPeriod1Start: 4, contributionPeriod2Start: 10,
};
const SETTING = { includeEdliInCtc: false, includeAdminChargeInCtc: false, includeGratuityInCtc: false };

const comp = (o: any) => ({
  isTaxable: true, partOfPfBase: false, partOfEsiBase: true,
  proRateOnLop: true, rounding: 'NEAREST_RUPEE', isActive: true,
  type: 'EARNING', capAmount: null, ...o,
});

const FULL_TIME: any = {
  code: 'FT', name: 'Full Time', drivenBy: 'GROSS', appliesTo: ['FULL_TIME'], isDefault: true,
  components: [
    comp({ code: 'BASIC', name: 'Basic', calcType: 'PCT_OF_GROSS', value: 40, partOfPfBase: true, displayOrder: 1 }),
    comp({ code: 'SPECIAL', name: 'Special Allowance', calcType: 'BALANCE', displayOrder: 2 }),
  ],
};

const INTERN: any = {
  code: 'INT', name: 'Intern', drivenBy: 'GROSS', appliesTo: ['INTERN'], isDefault: false,
  components: [
    comp({ code: 'BASIC', name: 'Basic', calcType: 'PCT_OF_GROSS', value: 70, partOfPfBase: true, displayOrder: 1 }),
    comp({ code: 'SPECIAL', name: 'Special Allowance', calcType: 'PCT_OF_GROSS', value: 30, displayOrder: 2 }),
  ],
};

function run(label: string, structure: any, grossRupees: number, sheet: Record<string, number>) {
  const gross = toPaise(grossRupees);
  const breakup = computeBreakup(structure, gross);
  const res = computeCtc({
    breakup,
    payrollSetting: SETTING,
    pf: { config: PF, entityEnabled: true, employeeOverride: null },
    esi: { config: ESI, entityEnabled: true, employeeOverride: null, wageAtPeriodStart: gross },
  });

  console.log(`\n${'='.repeat(72)}\n${label} — gross ${r(gross)}/month\n${'='.repeat(72)}`);
  for (const c of breakup.components) console.log(`  ${c.code.padEnd(10)} ${r(c.amount)}`);
  console.log(`  ${'—'.repeat(30)}`);
  console.log(`  PF wage base            ${r(breakup.pfBase)}`);
  console.log(`  Employee PF             ${r(res.employeeDeductions.pf)}`);
  console.log(`  Employer PF (total)     ${r(res.employerCost.pfEmployer)}`);
  console.log(`     ├─ EPS  (8.33%)      ${r(res.pf?.employerEps ?? 0)}`);
  console.log(`     └─ EPF  (balance)    ${r(res.pf?.employerEpf ?? 0)}`);
  console.log(`  EDLI (0.50%)            ${r(res.employerCost.edli)}   [employer only]`);
  console.log(`  PF admin (0.50%)        ${r(res.employerCost.adminCharge)}   [employer only]`);
  console.log(`  Employee ESI            ${r(res.employeeDeductions.esi)}`);
  console.log(`  Employer ESI            ${r(res.employerCost.esiEmployer)}`);
  console.log(`  Monthly CTC             ${r(res.ctcMonthly)}`);
  console.log(`  Annual CTC              ${r(res.ctcAnnual)}`);
  console.log(`  Take home (pre-tax)     ${r(res.takeHomeMonthly)}`);

  const engine: Record<string, number> = {
    'Employee PF': res.employeeDeductions.pf,
    'Employer PF': res.employerCost.pfEmployer,
    'Employee ESI': res.employeeDeductions.esi,
    'Employer ESI': res.employerCost.esiEmployer,
    'Monthly CTC': res.ctcMonthly,
    'Annual CTC': res.ctcAnnual,
    'Take home': res.takeHomeMonthly,
  };

  console.log('\n  Against the sheet:');
  let clean = true;
  for (const [k, sheetVal] of Object.entries(sheet)) {
    const got = engine[k];
    const delta = got - toPaise(sheetVal);
    if (delta === 0) {
      console.log(`    ok    ${k.padEnd(14)} ${r(got)}`);
    } else {
      clean = false;
      const sign = delta > 0 ? '+' : '−';
      console.log(`    DIFF  ${k.padEnd(14)} sheet ${r(toPaise(sheetVal))}  engine ${r(got)}  (${sign}${r(Math.abs(delta))})`);
    }
  }
  if (clean) console.log('    (identical)');
  if (res.notes.length) {
    console.log('\n  Notes:');
    for (const n of res.notes) console.log(`    · ${n}`);
  }
  // Employer total cost, the number the sheet never shows.
  const trueCost = res.grossMonthly + res.employerCost.pfEmployer + res.employerCost.edli +
    res.employerCost.adminCharge + res.employerCost.esiEmployer;
  console.log(`\n  True monthly outflow    ${r(trueCost)}  (CTC shown to employee: ${r(res.ctcMonthly)})`);
  console.log(`  Understated by          ${r(trueCost - res.ctcMonthly)}/month, ${r((trueCost - res.ctcMonthly) * 12)}/year`);
}

run('FULL-TIME (sheet column A/B)', FULL_TIME, 20000, {
  'Employee PF': 960,
  'Employer PF': 960,
  'Employee ESI': 0,      // sheet omits ESI in this column entirely
  'Employer ESI': 0,
  'Monthly CTC': 20960,
  'Annual CTC': 251520,
  'Take home': 19040,
});

run('INTERN (sheet column D/E)', INTERN, 11000, {
  'Employee PF': 924,     // sheet: 923.9999999999999
  'Employer PF': 924,
  'Employee ESI': 83,
  'Employer ESI': 358,
  'Monthly CTC': 12282,
  'Annual CTC': 147384,
  'Take home': 9993,
});

// The case the sheet's monthly IF() gets wrong: covered at period start,
// raised past the ceiling mid-period.
console.log(`\n${'='.repeat(72)}\nESI STICKINESS — covered in April at ₹20,000, raised to ₹24,000 in July\n${'='.repeat(72)}`);
const raised = computeCtc({
  breakup: computeBreakup(FULL_TIME, toPaise(24000)),
  payrollSetting: SETTING,
  pf: { config: PF, entityEnabled: true, employeeOverride: null },
  esi: { config: ESI, entityEnabled: true, employeeOverride: null, wageAtPeriodStart: toPaise(20000) },
});
console.log(`  Sheet (IF gross<=21000)  Employee ESI ₹0.00`);
console.log(`  Engine                   Employee ESI ${r(raised.employeeDeductions.esi)}, Employer ESI ${r(raised.employerCost.esiEmployer)}`);
console.log(`  ${raised.notes[0] ?? ''}`);
```


## `src/app/(app)/dashboard/page.tsx`

```tsx
import { prisma } from '@/lib/db/prisma';
import { requireEntityAccess } from '@/lib/auth/session';
import { buildComplianceAlerts } from '@/lib/compliance/alerts';
import { StatCard } from '@/components/dashboard/StatCard';
import { AlertStrip } from '@/components/dashboard/AlertStrip';
import { DepartmentDonut, EmptyChart } from '@/components/dashboard/DepartmentDonut';
import { PeopleList } from '@/components/dashboard/PeopleList';
import { inr, num, shortDate } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const { session, entityId } = await requireEntityAccess('dashboard:read');

  const [entity, user, total, active, entityCount, byDept, joiners] = await Promise.all([
    prisma.entity.findUniqueOrThrow({ where: { id: entityId }, select: { brandName: true } }),
    prisma.user.findUniqueOrThrow({ where: { id: session.sub }, select: { fullName: true } }),
    prisma.employee.count({ where: { entityId, deletedAt: null } }),
    prisma.employee.count({ where: { entityId, deletedAt: null, status: 'ACTIVE' } }),
    prisma.entity.count({ where: { isActive: true, deletedAt: null } }),
    prisma.employee.groupBy({
      by: ['departmentId'],
      where: { entityId, deletedAt: null, status: 'ACTIVE' },
      _count: { _all: true },
    }),
    prisma.employee.findMany({
      where: { entityId, deletedAt: null },
      orderBy: { dateOfJoining: 'desc' },
      take: 4,
      select: {
        id: true, firstName: true, lastName: true, dateOfJoining: true,
        designation: { select: { title: true } },
      },
    }),
  ]);

  const deptNames = await prisma.department.findMany({
    where: { entityId },
    select: { id: true, name: true },
  });
  const nameOf = new Map(deptNames.map((d) => [d.id, d.name]));

  const departmentData = byDept
    .map((d) => ({
      department: d.departmentId ? nameOf.get(d.departmentId) ?? 'Unassigned' : 'Unassigned',
      count: d._count._all,
      pct: active ? Number(((d._count._all / active) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  const alerts = await buildComplianceAlerts([entityId]);

  const today = new Date().toLocaleDateString('en-IN', {
    day: '2-digit', month: 'long', year: 'numeric', weekday: 'long',
  });

  return (
    <div className="mx-auto max-w-[1500px] space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-[26px] font-semibold tracking-tight">
            Welcome back, {user.fullName.split(' ')[0]}
          </h1>
          <p className="mt-1 text-[13px] text-muted">
            Here’s what’s happening at {entity.brandName} today.
          </p>
        </div>
        <span className="rounded-lg border border-ink-700 bg-ink-850 px-3.5 py-2 text-[12px] text-muted">
          {today}
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <StatCard label="Total employees" value={num(total)} icon="Users" tone="gold" />
        <StatCard
          label="Active employees"
          value={num(active)}
          icon="UserCheck"
          tone="success"
          footnote={total ? `${((active / total) * 100).toFixed(1)}% of total` : undefined}
        />
        <StatCard label="Companies" value={num(entityCount)} icon="Building2" tone="violet" footnote="All entities" />
        {/* Payroll cost and attendance become live in Phase 3 and 4. Showing a
            dash beats showing a fabricated number on a compliance product. */}
        <StatCard label="Monthly payroll cost" value={inr(null)} icon="CircleDollarSign" tone="gold" footnote="Available after first payroll run" />
        <StatCard label="Attendance" value="—" icon="Fingerprint" tone="info" footnote="Connect a biometric device" />
        <StatCard label="Pending approvals" value="0" icon="ClipboardCheck" tone="danger" footnote="Nothing waiting on you" />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="xl:col-span-1">
          <EmptyChart
            title="Employee growth"
            message="Headcount history builds up from the first full month of data."
          />
        </div>
        <div className="xl:col-span-1">
          <EmptyChart
            title="Salary cost trend"
            message="This chart fills in once payroll has been processed for a month."
          />
        </div>
        <div className="xl:col-span-1">
          <DepartmentDonut data={departmentData} total={active} />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-4">
        <PeopleList
          title="Recent joiners"
          href="/employees?sort=joined"
          emptyMessage="No one has joined recently. New hires appear here for 30 days."
          people={joiners.map((e) => ({
            id: e.id,
            name: `${e.firstName} ${e.lastName}`,
            subtitle: e.designation?.title ?? 'Designation not set',
            meta: shortDate(e.dateOfJoining),
          }))}
        />
        <PeopleList title="Upcoming birthdays" href="/employees" people={[]} emptyMessage="No birthdays in the next 30 days." />
        <PeopleList title="Work anniversaries" href="/employees" people={[]} emptyMessage="No anniversaries in the next 30 days." />
        <PeopleList title="Pending approvals" href="/approvals" people={[]} emptyMessage="Your approval queue is clear." />
      </div>

      <AlertStrip alerts={alerts} />
    </div>
  );
}
```


## `src/app/(app)/layout.tsx`

```tsx
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db/prisma';
import { getSession, listAccessibleEntities } from '@/lib/auth/session';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'Super Admin',
  ENTITY_ADMIN: 'Entity Admin',
  HR_ADMIN: 'HR Admin',
  PAYROLL_ADMIN: 'Payroll Admin',
  FINANCE_ADMIN: 'Finance Admin',
  MANAGER: 'Reporting Manager',
  EMPLOYEE: 'Employee',
  AUDITOR: 'Auditor',
};

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect('/login');

  const [user, entities] = await Promise.all([
    prisma.user.findUniqueOrThrow({
      where: { id: session.sub },
      select: { fullName: true, avatarUrl: true },
    }),
    listAccessibleEntities(session.sub),
  ]);

  if (entities.length === 0) redirect('/no-access');

  return (
    <div className="flex h-dvh overflow-hidden">
      <Sidebar permissions={session.perms} isSuperAdmin={session.isSuperAdmin} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          user={user}
          roleLabel={ROLE_LABELS[session.roleKey] ?? session.roleKey}
          entities={entities}
          activeEntityId={session.entityId!}
        />
        <main className="flex-1 overflow-y-auto px-4 py-6 lg:px-8">{children}</main>
        <footer className="hidden shrink-0 items-center justify-between border-t border-ink-700 px-8 py-3 text-[11px] text-muted lg:flex">
          <span>© {new Date().getFullYear()} AMS Global ERP. All rights reserved.</span>
          <span>Version 1.0.0</span>
        </footer>
      </div>
    </div>
  );
}
```


## `src/app/(app)/no-access/page.tsx`

```tsx
import Link from 'next/link';
import { ShieldOff } from 'lucide-react';

/**
 * Reached when a user holds a session but no role in any entity, or lands on a
 * module their role does not grant. The page is deliberately vague about what
 * exists behind the wall — telling someone "Payroll exists but you can't see
 * it" is itself a disclosure.
 */
export default function NoAccessPage() {
  return (
    <div className="grid min-h-[60vh] place-items-center px-4">
      <div className="max-w-sm text-center">
        <ShieldOff size={26} className="mx-auto text-muted" />
        <h1 className="mt-4 font-display text-[19px] font-semibold">You don&apos;t have access</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-muted">
          Your account isn&apos;t assigned to this company, or your role doesn&apos;t include this
          module. An entity admin can grant it under Roles &amp; permissions.
        </p>
        <Link
          href="/dashboard"
          className="mt-6 inline-flex h-10 items-center rounded-lg bg-ink-800 px-4 text-[13px] font-medium hover:bg-ink-700"
        >
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
```


## `src/app/(auth)/login/page.tsx`

```tsx
'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2, Lock, Mail } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const next = useSearchParams().get('next') ?? '/dashboard';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);

    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setError(body?.error?.message ?? 'Could not sign you in. Try again.');
      setBusy(false);
      return;
    }
    router.push(next);
    router.refresh();
  }

  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <p className="font-display text-[30px] font-bold leading-none text-gold-500">AMS</p>
          <p className="mt-1.5 text-[10px] font-medium uppercase tracking-[0.3em] text-muted">
            Global ERP
          </p>
        </div>

        <form
          onSubmit={submit}
          className="rounded-xl border border-ink-700 bg-ink-850 p-6"
          noValidate
        >
          <h1 className="font-display text-[19px] font-semibold">Sign in</h1>
          <p className="mt-1 text-[12px] text-muted">Use your work email address.</p>

          <label className="mt-6 block">
            <span className="text-[12px] font-medium text-muted">Email</span>
            <span className="relative mt-1.5 block">
              <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 w-full rounded-lg border border-ink-700 bg-ink-900 pl-9 pr-3 text-[13px] focus:border-gold-600"
              />
            </span>
          </label>

          <label className="mt-4 block">
            <span className="text-[12px] font-medium text-muted">Password</span>
            <span className="relative mt-1.5 block">
              <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11 w-full rounded-lg border border-ink-700 bg-ink-900 pl-9 pr-3 text-[13px] focus:border-gold-600"
              />
            </span>
          </label>

          {error && (
            <p role="alert" className="mt-4 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2.5 text-[12px] text-danger">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="mt-6 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-gold-500 text-[13px] font-semibold text-ink-950 hover:bg-gold-400 disabled:opacity-60"
          >
            {busy && <Loader2 size={15} className="animate-spin" />}
            {busy ? 'Signing in' : 'Sign in'}
          </button>

          <a href="/forgot-password" className="mt-4 block text-center text-[12px] text-muted hover:text-gold-500">
            Forgot your password?
          </a>
        </form>
      </div>
    </main>
  );
}
```


## `src/app/api/auth/login/route.ts`

```ts
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db/prisma';
import { verifyPassword } from '@/lib/auth/password';
import {
  signAccessToken, createRefreshToken, REFRESH_TTL_SEC,
  ACCESS_COOKIE, REFRESH_COOKIE, accessCookieOptions, refreshCookieOptions,
} from '@/lib/auth/tokens';
import { buildClaims, listAccessibleEntities } from '@/lib/auth/session';
import { writeAudit } from '@/lib/audit';
import { handler, ok, fail } from '@/lib/api';

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

export const POST = handler(async (req: NextRequest) => {
  const { email, password } = schema.parse(await req.json());

  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });

  // Same message and comparable work either way — no user enumeration.
  const genericFailure = fail('Email or password is incorrect.', 401);

  if (!user || user.deletedAt) {
    await verifyPassword(password, '$2a$12$C6UzMDM.H6dfI/f/IKcEe.rTxTBZBdhBAHKFOqHYt0gL8tzpTNiOa');
    return genericFailure;
  }

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    return fail(`Too many attempts. Try again in ${LOCK_MINUTES} minutes.`, 429);
  }
  if (user.status === 'DISABLED') return fail('This account has been disabled.', 403);

  const valid = await verifyPassword(password, user.passwordHash);

  if (!valid) {
    const count = user.failedLoginCount + 1;
    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginCount: count,
        lockedUntil: count >= MAX_ATTEMPTS ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null,
        status: count >= MAX_ATTEMPTS ? 'LOCKED' : user.status,
      },
    });
    await writeAudit({ userId: user.id, action: 'LOGIN_FAILED', module: 'auth' });
    return genericFailure;
  }

  // Landing entity: last used if still accessible, else the first one.
  const entities = await listAccessibleEntities(user.id);
  if (entities.length === 0) {
    return fail('No company is assigned to this account. Contact your admin.', 403);
  }

  const activeEntityId = entities.find((e) => e.id === user.defaultEntityId)?.id ?? entities[0].id;

  const claims = await buildClaims(user.id, activeEntityId);
  const accessToken = await signAccessToken(claims);
  const refresh = createRefreshToken();

  await prisma.$transaction([
    prisma.session.create({
      data: {
        userId: user.id,
        refreshTokenHash: refresh.hash,
        expiresAt: new Date(Date.now() + REFRESH_TTL_SEC * 1000),
        userAgent: req.headers.get('user-agent') ?? undefined,
        ipAddress: req.headers.get('x-forwarded-for')?.split(',')[0]?.trim(),
      },
    }),
    prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginCount: 0,
        lockedUntil: null,
        lastLoginAt: new Date(),
        defaultEntityId: activeEntityId,
        status: user.status === 'INVITED' ? 'ACTIVE' : user.status,
      },
    }),
  ]);

  await writeAudit({ userId: user.id, entityId: activeEntityId, action: 'LOGIN', module: 'auth' });

  const res = ok({
    user: { id: user.id, fullName: user.fullName, email: user.email, avatarUrl: user.avatarUrl },
    roleKey: claims.roleKey,
    activeEntityId,
    entities,
  });
  res.cookies.set(ACCESS_COOKIE, accessToken, accessCookieOptions);
  res.cookies.set(REFRESH_COOKIE, refresh.raw, refreshCookieOptions);
  return res;
});
```


## `src/app/api/auth/logout/route.ts`

```ts
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { ACCESS_COOKIE, REFRESH_COOKIE, hashRefreshToken } from '@/lib/auth/tokens';
import { getSession } from '@/lib/auth/session';
import { writeAudit } from '@/lib/audit';
import { handler, ok } from '@/lib/api';

export const POST = handler(async (req: NextRequest) => {
  const session = await getSession();
  const rt = req.cookies.get(REFRESH_COOKIE)?.value;

  if (rt) {
    await prisma.session.updateMany({
      where: { refreshTokenHash: hashRefreshToken(rt), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
  if (session) {
    await writeAudit({ userId: session.sub, entityId: session.entityId, action: 'LOGOUT', module: 'auth' });
  }

  const res = ok({ signedOut: true });
  res.cookies.delete(ACCESS_COOKIE);
  res.cookies.delete(REFRESH_COOKIE);
  return res;
});
```


## `src/app/api/auth/me/route.ts`

```ts
import { prisma } from '@/lib/db/prisma';
import { requireSession, listAccessibleEntities } from '@/lib/auth/session';
import { handler, ok } from '@/lib/api';

export const GET = handler(async () => {
  const session = await requireSession();

  const user = await prisma.user.findUniqueOrThrow({
    where: { id: session.sub },
    select: { id: true, fullName: true, email: true, avatarUrl: true, isSuperAdmin: true },
  });

  return ok({
    user,
    roleKey: session.roleKey,
    scope: session.scope,
    permissions: session.perms,
    activeEntityId: session.entityId,
    entities: await listAccessibleEntities(session.sub),
  });
});
```


## `src/app/api/auth/refresh/route.ts`

```ts
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import {
  ACCESS_COOKIE, REFRESH_COOKIE, accessCookieOptions, refreshCookieOptions,
  hashRefreshToken, createRefreshToken, signAccessToken, REFRESH_TTL_SEC,
} from '@/lib/auth/tokens';
import { buildClaims } from '@/lib/auth/session';
import { handler, ok, fail } from '@/lib/api';

/**
 * Rotating refresh tokens. Reuse of an already-revoked token means it leaked,
 * so we revoke every live session for that user instead of just rejecting.
 */
export const POST = handler(async (req: NextRequest) => {
  const raw = req.cookies.get(REFRESH_COOKIE)?.value;
  if (!raw) return fail('Session expired. Sign in again.', 401);

  const existing = await prisma.session.findUnique({
    where: { refreshTokenHash: hashRefreshToken(raw) },
  });
  if (!existing) return fail('Session expired. Sign in again.', 401);

  if (existing.revokedAt || existing.expiresAt < new Date()) {
    await prisma.session.updateMany({
      where: { userId: existing.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return fail('Session expired. Sign in again.', 401);
  }

  const user = await prisma.user.findUniqueOrThrow({ where: { id: existing.userId } });
  const claims = await buildClaims(user.id, user.defaultEntityId);
  const next = createRefreshToken();

  await prisma.$transaction([
    prisma.session.update({ where: { id: existing.id }, data: { revokedAt: new Date() } }),
    prisma.session.create({
      data: {
        userId: user.id,
        refreshTokenHash: next.hash,
        expiresAt: new Date(Date.now() + REFRESH_TTL_SEC * 1000),
        userAgent: existing.userAgent,
        ipAddress: existing.ipAddress,
      },
    }),
  ]);

  const res = ok({ refreshed: true });
  res.cookies.set(ACCESS_COOKIE, await signAccessToken(claims), accessCookieOptions);
  res.cookies.set(REFRESH_COOKIE, next.raw, refreshCookieOptions);
  return res;
});
```


## `src/app/api/dashboard/route.ts`

```ts
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { requireEntityAccess } from '@/lib/auth/session';
import { handler, ok } from '@/lib/api';
import { buildComplianceAlerts } from '@/lib/compliance/alerts';

/**
 * GET /api/dashboard?consolidated=true
 *
 * Default: the active entity only.
 * consolidated=true: every entity the user can reach — the group view.
 * Employee counts respect soft deletes; nothing here reads a client-supplied
 * entityId, so a crafted request cannot leak another company's headcount.
 */
export const GET = handler(async (req: NextRequest) => {
  const { session, entityId } = await requireEntityAccess('dashboard:read');
  const consolidated = req.nextUrl.searchParams.get('consolidated') === 'true';

  const entityIds = consolidated
    ? (await prisma.userEntityAccess.findMany({
        where: session.isSuperAdmin ? {} : { userId: session.sub },
        select: { entityId: true },
      })).map((r) => r.entityId)
    : [entityId];

  const scope = { entityId: { in: entityIds }, deletedAt: null };
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [total, active, entityCount, byDepartment, recentJoiners] = await Promise.all([
    prisma.employee.count({ where: scope }),
    prisma.employee.count({ where: { ...scope, status: 'ACTIVE' } }),
    prisma.entity.count({ where: { id: { in: entityIds }, isActive: true } }),

    prisma.employee.groupBy({
      by: ['departmentId'],
      where: { ...scope, status: 'ACTIVE' },
      _count: { _all: true },
      orderBy: { _count: { departmentId: 'desc' } },
    }),

    prisma.employee.findMany({
      where: { ...scope, dateOfJoining: { gte: monthStart } },
      select: {
        id: true, firstName: true, lastName: true, dateOfJoining: true,
        designation: { select: { title: true } },
      },
      orderBy: { dateOfJoining: 'desc' },
      take: 5,
    }),
  ]);

  const deptNames = await prisma.department.findMany({
    where: { id: { in: byDepartment.map((d) => d.departmentId).filter(Boolean) as string[] } },
    select: { id: true, name: true },
  });
  const deptMap = new Map(deptNames.map((d) => [d.id, d.name]));

  const [birthdays, anniversaries] = await Promise.all([
    upcomingByDay(entityIds, 'dateOfBirth'),
    upcomingByDay(entityIds, 'dateOfJoining'),
  ]);

  return ok({
    consolidated,
    stats: {
      totalEmployees: total,
      activeEmployees: active,
      activePct: total ? Number(((active / total) * 100).toFixed(2)) : 0,
      entities: entityCount,
      // Payroll cost + attendance % land in Phase 2/3 when those tables exist.
      monthlyPayrollCost: null,
      attendancePct: null,
      pendingApprovals: 0,
    },
    employeesByDepartment: byDepartment.map((d) => ({
      department: d.departmentId ? deptMap.get(d.departmentId) ?? 'Unassigned' : 'Unassigned',
      count: d._count._all,
      pct: active ? Number(((d._count._all / active) * 100).toFixed(1)) : 0,
    })),
    recentJoiners: recentJoiners.map((e) => ({
      id: e.id,
      name: `${e.firstName} ${e.lastName}`,
      designation: e.designation?.title ?? '—',
      joinedOn: e.dateOfJoining,
    })),
    upcomingBirthdays: birthdays,
    workAnniversaries: anniversaries,
    alerts: await buildComplianceAlerts(entityIds),
  });
});

/**
 * "Within the next 30 days" on a recurring month/day, which SQL date functions
 * handle far better than pulling every employee into memory. Wrapping across
 * the year boundary is why this compares day-of-year with a modulo, not a range.
 */
async function upcomingByDay(entityIds: string[], column: 'dateOfBirth' | 'dateOfJoining') {
  // @@map renames the table, not the columns — Prisma keeps camelCase columns,
  // so they must be double-quoted in raw SQL. Whitelisted, never user input.
  const col = column === 'dateOfBirth' ? '"dateOfBirth"' : '"dateOfJoining"';

  return prisma.$queryRawUnsafe<
    { id: string; name: string; day: Date; years: number }[]
  >(
    `
    SELECT e.id,
           e."firstName" || ' ' || e."lastName" AS name,
           e.${col} AS day,
           DATE_PART('year', AGE(CURRENT_DATE, e.${col}))::int AS years
    FROM employees e
    WHERE e."entityId" = ANY($1)
      AND e."deletedAt" IS NULL
      AND e.status = 'ACTIVE'
      AND e.${col} IS NOT NULL
      AND (
        (DATE_PART('doy', e.${col}) - DATE_PART('doy', CURRENT_DATE) + 365)::int % 365
      ) BETWEEN 0 AND 30
    ORDER BY (DATE_PART('doy', e.${col}) - DATE_PART('doy', CURRENT_DATE) + 365)::int % 365
    LIMIT 5
    `,
    entityIds,
  );
}
```


## `src/app/api/entities/switch/route.ts`

```ts
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db/prisma';
import { requireSession, buildClaims, listAccessibleEntities } from '@/lib/auth/session';
import { signAccessToken, ACCESS_COOKIE, accessCookieOptions } from '@/lib/auth/tokens';
import { writeAudit } from '@/lib/audit';
import { handler, ok, fail } from '@/lib/api';

const schema = z.object({ entityId: z.string().cuid() });

/**
 * Switching entity re-mints the token with the role the user holds *in that
 * entity*. Nothing carries over: an HR Admin in SnackMedia who is only an
 * Employee in Dotix drops to Employee permissions the moment they switch.
 */
export const POST = handler(async (req: NextRequest) => {
  const session = await requireSession();
  const { entityId } = schema.parse(await req.json());

  const allowed = await listAccessibleEntities(session.sub);
  if (!allowed.some((e) => e.id === entityId)) {
    return fail('You do not have access to this company.', 403);
  }

  const claims = await buildClaims(session.sub, entityId);

  await prisma.user.update({ where: { id: session.sub }, data: { defaultEntityId: entityId } });
  await writeAudit({
    userId: session.sub, entityId, action: 'ENTITY_SWITCH', module: 'entity',
    before: { entityId: session.entityId }, after: { entityId },
  });

  const res = ok({ activeEntityId: entityId, roleKey: claims.roleKey, permissions: claims.perms });
  res.cookies.set(ACCESS_COOKIE, await signAccessToken(claims), accessCookieOptions);
  return res;
});
```


## `src/app/layout.tsx`

```tsx
import type { Metadata } from 'next';
import '@/styles/globals.css';

export const metadata: Metadata = {
  title: 'AMS Global ERP',
  description: 'Multi-entity HRMS, payroll, finance and asset management.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
```


## `src/app/page.tsx`

```tsx
import { redirect } from 'next/navigation';

export default function RootPage() {
  redirect('/dashboard');
}
```


## `src/components/dashboard/AlertStrip.tsx`

```tsx
import Link from 'next/link';
import { ChevronRight, AlertCircle, CalendarCheck, Landmark, ReceiptIndianRupee } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { ComplianceAlert } from '@/lib/compliance/alerts';

const ICONS: Record<string, React.ElementType> = {
  PF: Landmark, ESI: Landmark, TDS: ReceiptIndianRupee,
  PT: ReceiptIndianRupee, LWF: Landmark, HOLIDAY: CalendarCheck,
};

const TONE_CLASS = {
  critical: 'border-danger/30 bg-danger/10 text-danger',
  warning: 'border-warning/30 bg-warning/10 text-warning',
  info: 'border-info/30 bg-info/10 text-info',
};

export function AlertStrip({ alerts }: { alerts: ComplianceAlert[] }) {
  if (alerts.length === 0) {
    return (
      <div className="rounded-xl border border-ink-700 bg-ink-850 p-5">
        <h2 className="text-[14px] font-semibold">Important alerts</h2>
        <p className="mt-3 flex items-center gap-2 text-[13px] text-muted">
          <AlertCircle size={15} />
          Nothing due in the next few days. Compliance due dates are set per company in
          <Link href="/settings/compliance" className="text-gold-500 hover:underline">Compliance settings</Link>.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-ink-700 bg-ink-850 p-5">
      <h2 className="text-[14px] font-semibold">Important alerts</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {alerts.map((a) => {
          const Icon = ICONS[a.kind] ?? AlertCircle;
          return (
            <Link
              key={`${a.entityId}-${a.kind}-${a.label}`}
              href={a.kind === 'HOLIDAY' ? '/holidays' : '/compliance'}
              className={cn(
                'group flex items-center gap-3 rounded-lg border px-4 py-3.5 transition-opacity hover:opacity-90',
                TONE_CLASS[a.tone],
              )}
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-black/25">
                <Icon size={17} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-semibold">{a.label}</span>
                <span className="block truncate text-[11px] opacity-80">
                  {a.daysRemaining < 0
                    ? `Overdue by ${Math.abs(a.daysRemaining)} days`
                    : a.daysRemaining === 0
                      ? 'Due today'
                      : `Due in ${a.daysRemaining} days`}
                  {' · '}{a.entityName}
                </span>
              </span>
              <ChevronRight size={15} className="shrink-0 opacity-60 group-hover:opacity-100" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
```


## `src/components/dashboard/DepartmentDonut.tsx`

```tsx
'use client';

import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { num } from '@/lib/format';

const PALETTE = ['#e0b23c', '#34c77b', '#8b5cf6', '#4a8ef0', '#f97316', '#6b7280'];

export function DepartmentDonut({
  data, total,
}: {
  data: { department: string; count: number; pct: number }[];
  total: number;
}) {
  if (total === 0) {
    return (
      <EmptyChart
        title="Employees by department"
        message="No active employees yet. Add your first employee to see this split."
      />
    );
  }

  return (
    <section className="rounded-xl border border-ink-700 bg-ink-850 p-5">
      <h2 className="text-[14px] font-semibold">Employees by department</h2>

      <div className="mt-4 flex flex-col items-center gap-6 sm:flex-row">
        <div className="relative h-[190px] w-[190px] shrink-0">
          <ResponsiveContainer>
            <PieChart>
              <Pie
                data={data}
                dataKey="count"
                innerRadius={62}
                outerRadius={92}
                paddingAngle={2}
                stroke="none"
                isAnimationActive={false}
              >
                {data.map((_, i) => (
                  <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
            <div>
              <p className="tabular font-display text-[22px] font-semibold leading-none">{num(total)}</p>
              <p className="text-[11px] text-muted">Total</p>
            </div>
          </div>
        </div>

        <ul className="w-full space-y-2.5">
          {data.map((d, i) => (
            <li key={d.department} className="flex items-center gap-2.5 text-[12px]">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ background: PALETTE[i % PALETTE.length] }}
              />
              <span className="flex-1 truncate">{d.department}</span>
              <span className="tabular text-muted">{d.pct}%</span>
              <span className="tabular w-12 text-right text-muted">({num(d.count)})</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function EmptyChart({ title, message }: { title: string; message: string }) {
  return (
    <section className="rounded-xl border border-ink-700 bg-ink-850 p-5">
      <h2 className="text-[14px] font-semibold">{title}</h2>
      <div className="mt-6 grid h-[190px] place-items-center rounded-lg border border-dashed border-ink-700 px-6">
        <p className="max-w-[240px] text-center text-[12px] text-muted">{message}</p>
      </div>
    </section>
  );
}
```


## `src/components/dashboard/PeopleList.tsx`

```tsx
import Link from 'next/link';
import { shortDate } from '@/lib/format';

interface Person {
  id: string;
  name: string;
  subtitle: string;
  meta: string;
}

export function PeopleList({
  title, href, people, emptyMessage,
}: {
  title: string;
  href: string;
  people: Person[];
  emptyMessage: string;
}) {
  return (
    <section className="rounded-xl border border-ink-700 bg-ink-850 p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-[14px] font-semibold">{title}</h2>
        {people.length > 0 && (
          <Link href={href} className="text-[11px] font-medium text-gold-500 hover:underline">
            View all
          </Link>
        )}
      </div>

      {people.length === 0 ? (
        <p className="mt-6 text-[12px] text-muted">{emptyMessage}</p>
      ) : (
        <ul className="mt-4 space-y-3.5">
          {people.map((p) => (
            <li key={p.id} className="flex items-center gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink-800 text-[11px] font-semibold text-muted">
                {p.name.split(' ').slice(0, 2).map((n) => n[0]).join('')}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium">{p.name}</span>
                <span className="block truncate text-[11px] text-muted">{p.subtitle}</span>
              </span>
              <span className="tabular shrink-0 text-[11px] text-muted">{p.meta}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export const joinerMeta = (d: Date | string) => shortDate(d);
```


## `src/components/dashboard/StatCard.tsx`

```tsx
import * as Icons from 'lucide-react';
import { cn } from '@/lib/cn';

type Tone = 'gold' | 'success' | 'info' | 'violet' | 'danger';

const TONES: Record<Tone, string> = {
  gold: 'bg-gold-950 text-gold-400',
  success: 'bg-success/10 text-success',
  info: 'bg-info/10 text-info',
  violet: 'bg-violet-500/10 text-violet-400',
  danger: 'bg-danger/10 text-danger',
};

export interface StatCardProps {
  label: string;
  value: string;
  icon: keyof typeof Icons;
  tone?: Tone;
  /** Small line under the value: a delta, a period, or a link label. */
  footnote?: string;
  trend?: 'up' | 'down' | null;
  href?: string;
}

export function StatCard({ label, value, icon, tone = 'gold', footnote, trend }: StatCardProps) {
  const Icon = Icons[icon] as Icons.LucideIcon;

  return (
    <div className="rounded-xl border border-ink-700 bg-ink-850 p-5 transition-colors hover:border-ink-700/60 hover:bg-ink-800">
      <div className="flex items-start gap-4">
        <span className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-xl', TONES[tone])}>
          <Icon size={20} strokeWidth={1.9} />
        </span>
        <div className="min-w-0">
          <p className="text-[12px] font-medium text-muted">{label}</p>
          <p className="tabular mt-1 font-display text-[26px] font-semibold leading-none">{value}</p>
          {footnote && (
            <p
              className={cn(
                'mt-2 flex items-center gap-1 text-[11px]',
                trend === 'up' && 'text-success',
                trend === 'down' && 'text-danger',
                !trend && 'text-muted',
              )}
            >
              {trend === 'up' && <Icons.ArrowUp size={11} />}
              {trend === 'down' && <Icons.ArrowDown size={11} />}
              {footnote}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
```


## `src/components/layout/EntitySwitcher.tsx`

```tsx
'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, Check, ChevronDown, Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface EntityOption {
  id: string;
  code: string;
  brandName: string;
  legalName: string;
}

/**
 * Switching entity is a server round-trip, not a client filter. The API re-mints
 * the token with the role held in the target entity, then we refresh so every
 * server component re-reads the new scope. Optimistic UI would be a lie here:
 * the user's permissions genuinely change.
 */
export function EntitySwitcher({
  entities,
  activeEntityId,
}: {
  entities: EntityOption[];
  activeEntityId: string;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const active = entities.find((e) => e.id === activeEntityId);

  async function switchTo(entityId: string) {
    if (entityId === activeEntityId) return setOpen(false);
    setError(null);

    const res = await fetch('/api/entities/switch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entityId }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setError(body?.error?.message ?? 'Could not switch company.');
      return;
    }

    setOpen(false);
    startTransition(() => {
      router.refresh();
      router.push('/dashboard');
    });
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        disabled={pending}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex h-10 w-full min-w-[240px] items-center gap-2.5 rounded-lg border border-ink-700 bg-ink-850 px-3 text-left text-[13px] hover:border-ink-700/80 hover:bg-ink-800 disabled:opacity-60"
      >
        {pending ? (
          <Loader2 size={15} className="animate-spin text-gold-500" />
        ) : (
          <Building2 size={15} className="shrink-0 text-gold-500" />
        )}
        <span className="flex-1 truncate font-medium">{active?.legalName ?? 'Select company'}</span>
        <ChevronDown size={15} className="shrink-0 text-muted" />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <ul
            role="listbox"
            className="absolute z-20 mt-1.5 w-full overflow-hidden rounded-lg border border-ink-700 bg-ink-850 py-1 shadow-2xl shadow-black/60"
          >
            {entities.map((e) => (
              <li key={e.id}>
                <button
                  role="option"
                  aria-selected={e.id === activeEntityId}
                  onClick={() => switchTo(e.id)}
                  className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-[13px] hover:bg-ink-800"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-ink-800 text-[10px] font-bold text-gold-500">
                    {e.code}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{e.brandName}</span>
                    <span className="block truncate text-[11px] text-muted">{e.legalName}</span>
                  </span>
                  {e.id === activeEntityId && <Check size={15} className="text-gold-500" />}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {error && (
        <p role="alert" className="absolute mt-1 text-[11px] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
```


## `src/components/layout/Sidebar.tsx`

```tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import * as Icons from 'lucide-react';
import { visibleNavigation } from '@/lib/navigation';
import { cn } from '@/lib/cn';

interface Props {
  permissions: string[];
  isSuperAdmin: boolean;
}

export function Sidebar({ permissions, isSuperAdmin }: Props) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const sections = visibleNavigation(permissions, isSuperAdmin);

  return (
    <aside
      className={cn(
        'hidden lg:flex flex-col shrink-0 border-r border-ink-700 bg-ink-900 transition-[width] duration-200',
        collapsed ? 'w-[76px]' : 'w-[248px]',
      )}
    >
      <div className="flex h-16 items-center gap-3 px-5 border-b border-ink-700">
        <span className="font-display text-[22px] font-bold leading-none tracking-tight text-gold-500">
          AMS
        </span>
        {!collapsed && (
          <span className="text-[10px] font-medium uppercase tracking-[0.22em] text-muted">
            Global ERP
          </span>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        {sections.map((section) => (
          <div key={section.heading ?? 'root'} className="mb-5">
            {section.heading && !collapsed && (
              <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted/70">
                {section.heading}
              </p>
            )}
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = (Icons[item.icon as keyof typeof Icons] ?? Icons.Circle) as Icons.LucideIcon;
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      title={collapsed ? item.label : undefined}
                      className={cn(
                        'group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-colors',
                        active
                          ? 'bg-gold-950 text-gold-400'
                          : 'text-muted hover:bg-ink-800 hover:text-fg',
                      )}
                    >
                      {active && (
                        <span className="absolute inset-y-1.5 left-0 w-[3px] rounded-r bg-gold-500" />
                      )}
                      <Icon size={17} strokeWidth={1.9} className="shrink-0" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <button
        onClick={() => setCollapsed((c) => !c)}
        className="flex items-center gap-3 border-t border-ink-700 px-5 py-4 text-[11px] font-semibold uppercase tracking-wider text-muted hover:text-fg"
      >
        <Icons.ChevronsLeft
          size={16}
          className={cn('transition-transform', collapsed && 'rotate-180')}
        />
        {!collapsed && 'Collapse'}
      </button>
    </aside>
  );
}
```


## `src/components/layout/Topbar.tsx`

```tsx
'use client';

import { useRouter } from 'next/navigation';
import { Bell, HelpCircle, Mail, Menu, Search } from 'lucide-react';
import { EntitySwitcher, type EntityOption } from './EntitySwitcher';

interface Props {
  user: { fullName: string; avatarUrl: string | null };
  roleLabel: string;
  entities: EntityOption[];
  activeEntityId: string;
  unreadNotifications?: number;
  unreadMessages?: number;
}

export function Topbar({
  user, roleLabel, entities, activeEntityId,
  unreadNotifications = 0, unreadMessages = 0,
}: Props) {
  const router = useRouter();

  async function signOut() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  }

  return (
    <header className="flex h-16 shrink-0 items-center gap-4 border-b border-ink-700 bg-ink-900 px-4 lg:px-6">
      <button className="lg:hidden text-muted hover:text-fg" aria-label="Open menu">
        <Menu size={20} />
      </button>

      <label className="relative hidden flex-1 max-w-md md:block">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input
          type="search"
          placeholder="Search anything…"
          className="h-10 w-full rounded-lg border border-ink-700 bg-ink-850 pl-9 pr-16 text-[13px] placeholder:text-muted focus:border-gold-600"
        />
        <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-ink-700 px-1.5 py-0.5 text-[10px] text-muted">
          Ctrl K
        </kbd>
      </label>

      <div className="flex-1 md:flex-none">
        <EntitySwitcher entities={entities} activeEntityId={activeEntityId} />
      </div>

      <div className="ml-auto flex items-center gap-1">
        <IconButton icon={Bell} count={unreadNotifications} label="Notifications" />
        <IconButton icon={Mail} count={unreadMessages} label="Messages" />
        <IconButton icon={HelpCircle} label="Help" />

        <div className="mx-2 h-7 w-px bg-ink-700" />

        <button onClick={signOut} className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-ink-800">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-gold-950 text-[12px] font-semibold text-gold-400">
            {initials(user.fullName)}
          </span>
          <span className="hidden text-left leading-tight sm:block">
            <span className="block text-[13px] font-medium">Hi, {user.fullName.split(' ')[0]}</span>
            <span className="block text-[11px] text-muted">{roleLabel}</span>
          </span>
        </button>
      </div>
    </header>
  );
}

function IconButton({
  icon: Icon, count = 0, label,
}: { icon: React.ElementType; count?: number; label: string }) {
  return (
    <button aria-label={label} className="relative rounded-lg p-2.5 text-muted hover:bg-ink-800 hover:text-fg">
      <Icon size={18} strokeWidth={1.9} />
      {count > 0 && (
        <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[9px] font-bold text-white">
          {count > 9 ? '9+' : count}
        </span>
      )}
    </button>
  );
}

const initials = (name: string) =>
  name.split(' ').slice(0, 2).map((n) => n[0]).join('').toUpperCase();
```


## `src/lib/api.ts`

```ts
import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { AuthError } from '@/lib/auth/session';

export const ok = <T>(data: T, init?: ResponseInit) => NextResponse.json({ data }, init);

export const fail = (message: string, status = 400, details?: unknown) =>
  NextResponse.json({ error: { message, details } }, { status });

/**
 * Wrap every route handler. Turns thrown AuthError/ZodError into the right
 * status code so handlers stay linear and readable.
 */
export function handler<T extends any[]>(fn: (...args: T) => Promise<Response>) {
  return async (...args: T): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (err) {
      if (err instanceof AuthError) return fail(err.message, err.status);
      if (err instanceof ZodError) {
        return fail('Check the highlighted fields.', 422, err.flatten().fieldErrors);
      }
      console.error('[api] unhandled', err);
      return fail('Something went wrong on our side. Try again.', 500);
    }
  };
}
```


## `src/lib/audit.ts`

```ts
import { prisma } from '@/lib/db/prisma';
import type { AuditAction } from '@prisma/client';
import { headers } from 'next/headers';

/** Never write these into audit JSON, even encrypted. */
const REDACT = new Set([
  'passwordHash', 'panEnc', 'aadhaarEnc', 'accountNumberEnc',
  'twoFactorSecret', 'refreshTokenHash',
]);

function redact(obj: Record<string, unknown> | null | undefined) {
  if (!obj) return null;
  return Object.fromEntries(
    Object.entries(obj).map(([k, v]) => [k, REDACT.has(k) ? '***' : v]),
  );
}

/** Diff two records and keep only keys that actually changed. */
export function diff<T extends Record<string, any>>(before: T, after: Partial<T>) {
  const b: Record<string, unknown> = {};
  const a: Record<string, unknown> = {};
  for (const key of Object.keys(after)) {
    const bv = before?.[key];
    const av = after[key];
    if (JSON.stringify(bv) !== JSON.stringify(av)) {
      b[key] = bv;
      a[key] = av;
    }
  }
  return { before: b, after: a, changed: Object.keys(a).length > 0 };
}

export interface AuditInput {
  entityId?: string | null;
  userId?: string | null;
  action: AuditAction;
  module: string;
  recordType?: string;
  recordId?: string;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
}

/**
 * Fire-and-forget. Audit failures must never break the business transaction,
 * but they must be loud in logs — a silently missing trail is worse than none.
 */
export async function writeAudit(input: AuditInput): Promise<void> {
  try {
    const h = await headers();
    await prisma.auditLog.create({
      data: {
        entityId: input.entityId ?? null,
        userId: input.userId ?? null,
        action: input.action,
        module: input.module,
        recordType: input.recordType,
        recordId: input.recordId,
        before: redact(input.before) as any,
        after: redact(input.after) as any,
        ipAddress: h.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null,
        userAgent: h.get('user-agent') ?? null,
      },
    });
  } catch (err) {
    console.error('[audit] FAILED TO WRITE AUDIT LOG', input.module, input.action, err);
  }
}
```


## `src/lib/auth/password.ts`

```ts
import bcrypt from 'bcryptjs';

const ROUNDS = 12;

export const hashPassword = (plain: string) => bcrypt.hash(plain, ROUNDS);
export const verifyPassword = (plain: string, hash: string) => bcrypt.compare(plain, hash);

/** Cheap policy check. Enforce in the API layer, not just the form. */
export function validatePasswordStrength(pw: string): string | null {
  if (pw.length < 12) return 'Use at least 12 characters.';
  if (!/[a-z]/.test(pw)) return 'Add a lowercase letter.';
  if (!/[A-Z]/.test(pw)) return 'Add an uppercase letter.';
  if (!/[0-9]/.test(pw)) return 'Add a number.';
  if (!/[^A-Za-z0-9]/.test(pw)) return 'Add a symbol.';
  return null;
}
```


## `src/lib/auth/session.ts`

```ts
import { cookies } from 'next/headers';
import { prisma } from '@/lib/db/prisma';
import { ACCESS_COOKIE, verifyAccessToken, type AccessTokenClaims } from './tokens';
import { ROLE_PERMISSIONS, ROLE_SCOPE, type RoleKey, type PermissionKey } from '@/lib/rbac/permissions';

export class AuthError extends Error {
  constructor(message: string, public status: 401 | 403 = 401) {
    super(message);
  }
}

export interface AppSession extends AccessTokenClaims {}

/** Reads the access token cookie. Returns null when signed out — never throws. */
export async function getSession(): Promise<AppSession | null> {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!token) return null;
  return verifyAccessToken(token);
}

/** Use inside route handlers and server components that must be authenticated. */
export async function requireSession(): Promise<AppSession> {
  const s = await getSession();
  if (!s) throw new AuthError('Sign in to continue.', 401);
  return s;
}

/**
 * The workhorse. Returns the active entityId, guaranteed non-null, after
 * confirming the caller actually has access to it and holds the permission.
 *
 * Every entity-scoped query in the app MUST derive its entityId from here.
 * Never trust an entityId from the request body or query string.
 */
export async function requireEntityAccess(
  permission: PermissionKey,
): Promise<{ session: AppSession; entityId: string }> {
  const session = await requireSession();

  if (!session.entityId) {
    throw new AuthError('Select a company to continue.', 403);
  }
  if (!can(session, permission)) {
    throw new AuthError(`You do not have permission to ${describe(permission)}.`, 403);
  }
  return { session, entityId: session.entityId };
}

export function can(session: AppSession | null, permission: PermissionKey): boolean {
  if (!session) return false;
  if (session.isSuperAdmin) return true;
  return session.perms.includes(permission);
}

export function canAny(session: AppSession | null, perms: PermissionKey[]): boolean {
  return perms.some((p) => can(session, p));
}

function describe(permission: PermissionKey) {
  const [module, action] = permission.split(':');
  return `${action} ${module} records`;
}

/**
 * Builds the claims for a given user + entity. Called on login and on every
 * entity switch, so permissions are re-resolved rather than carried over.
 */
export async function buildClaims(userId: string, entityId: string | null): Promise<AccessTokenClaims> {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { id: true, isSuperAdmin: true },
  });

  if (user.isSuperAdmin) {
    return {
      sub: user.id,
      entityId,
      roleKey: 'SUPER_ADMIN',
      scope: 'all',
      isSuperAdmin: true,
      perms: ROLE_PERMISSIONS.SUPER_ADMIN,
    };
  }

  if (!entityId) throw new AuthError('No company assigned to this account.', 403);

  const access = await prisma.userEntityAccess.findUnique({
    where: { userId_entityId: { userId, entityId } },
    include: { role: true },
  });
  if (!access) throw new AuthError('You do not have access to this company.', 403);

  const roleKey = access.role.key as RoleKey;

  // Read the role's permissions from the DB so runtime edits in
  // Roles & Permissions take effect without a redeploy.
  const rows = await prisma.rolePermission.findMany({
    where: { roleId: access.roleId },
    include: { permission: { select: { key: true } } },
  });

  return {
    sub: user.id,
    entityId,
    roleKey,
    scope: ROLE_SCOPE[roleKey] ?? 'self',
    isSuperAdmin: false,
    perms: rows.map((r) => r.permission.key),
  };
}

/** Entities the user may switch into. Super admins see all active entities. */
export async function listAccessibleEntities(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { isSuperAdmin: true },
  });

  if (user.isSuperAdmin) {
    return prisma.entity.findMany({
      where: { isActive: true, deletedAt: null },
      select: { id: true, code: true, legalName: true, brandName: true, logoUrl: true },
      orderBy: { brandName: 'asc' },
    });
  }

  const access = await prisma.userEntityAccess.findMany({
    where: { userId, entity: { isActive: true, deletedAt: null } },
    select: {
      entity: { select: { id: true, code: true, legalName: true, brandName: true, logoUrl: true } },
    },
    orderBy: { entity: { brandName: 'asc' } },
  });
  return access.map((a) => a.entity);
}
```


## `src/lib/auth/tokens.ts`

```ts
import { SignJWT, jwtVerify } from 'jose';
import crypto from 'node:crypto';

export const ACCESS_COOKIE = 'ams_at';
export const REFRESH_COOKIE = 'ams_rt';

const ACCESS_TTL_SEC = 15 * 60;                 // 15 minutes
export const REFRESH_TTL_SEC = 30 * 24 * 3600;  // 30 days

export interface AccessTokenClaims {
  sub: string;              // userId
  entityId: string | null;  // ACTIVE entity for this session
  roleKey: string;
  scope: 'all' | 'team' | 'self';
  isSuperAdmin: boolean;
  perms: string[];
}

const secret = () => {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 32) throw new Error('JWT_SECRET must be at least 32 characters');
  return new TextEncoder().encode(s);
};

export async function signAccessToken(claims: AccessTokenClaims): Promise<string> {
  return new SignJWT({ ...claims })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setIssuer('ams-global-erp')
    .setExpirationTime(`${ACCESS_TTL_SEC}s`)
    .sign(secret());
}

export async function verifyAccessToken(token: string): Promise<AccessTokenClaims | null> {
  try {
    const { payload } = await jwtVerify(token, secret(), { issuer: 'ams-global-erp' });
    return payload as unknown as AccessTokenClaims;
  } catch {
    return null;
  }
}

/** Opaque refresh token; only its SHA-256 is stored, so a DB leak can't mint sessions. */
export function createRefreshToken() {
  const raw = crypto.randomBytes(48).toString('base64url');
  const hash = crypto.createHash('sha256').update(raw).digest('hex');
  return { raw, hash };
}

export const hashRefreshToken = (raw: string) =>
  crypto.createHash('sha256').update(raw).digest('hex');

export const accessCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
  maxAge: ACCESS_TTL_SEC,
};

export const refreshCookieOptions = {
  ...accessCookieOptions,
  maxAge: REFRESH_TTL_SEC,
  path: '/api/auth',
};
```


## `src/lib/cn.ts`

```ts
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));
```


## `src/lib/compliance/alerts.ts`

```ts
import { prisma } from '@/lib/db/prisma';
import type { StatutoryKind } from '@prisma/client';

export type AlertTone = 'critical' | 'warning' | 'info';

export interface ComplianceAlert {
  kind: StatutoryKind | 'HOLIDAY';
  entityId: string;
  entityName: string;
  label: string;
  dueDate: Date;
  daysRemaining: number;
  tone: AlertTone;
}

/**
 * Alerts are derived, never stored. Each entity declares which statutes apply
 * (ComplianceSetting) and when they fall due (StatutoryDueDate). If an entity
 * has PF disabled, no PF alert is ever produced for it — that is the whole
 * point of the entity-wise toggle.
 */
export async function buildComplianceAlerts(entityIds: string[]): Promise<ComplianceAlert[]> {
  const entities = await prisma.entity.findMany({
    where: { id: { in: entityIds }, isActive: true },
    select: {
      id: true,
      brandName: true,
      complianceSetting: true,
      statutoryDueDates: { where: { isActive: true } },
      holidays: {
        where: { date: { gte: new Date() } },
        orderBy: { date: 'asc' },
        take: 1,
      },
    },
  });

  const alerts: ComplianceAlert[] = [];
  const today = startOfDay(new Date());

  for (const entity of entities) {
    const cs = entity.complianceSetting;
    if (!cs) continue;

    const enabled: Record<string, boolean> = {
      PF: cs.pfEnabled,
      ESI: cs.esiEnabled,
      TDS: cs.tdsEnabled,
      PT: cs.ptEnabled,
      LWF: cs.lwfEnabled,
      GRATUITY: cs.gratuityEnabled,
      BONUS: cs.bonusEnabled,
    };

    for (const due of entity.statutoryDueDates) {
      if (!enabled[due.kind]) continue;

      const dueDate = nextDueDate(today, due.dueDayOfMonth, due.monthOffset);
      const daysRemaining = daysBetween(today, dueDate);
      if (daysRemaining > cs.alertLeadDays) continue;

      alerts.push({
        kind: due.kind,
        entityId: entity.id,
        entityName: entity.brandName,
        label: due.label,
        dueDate,
        daysRemaining,
        tone: daysRemaining < 0 ? 'critical' : daysRemaining <= 2 ? 'critical' : 'warning',
      });
    }

    const holiday = entity.holidays[0];
    if (holiday && daysBetween(today, holiday.date) <= 14) {
      alerts.push({
        kind: 'HOLIDAY',
        entityId: entity.id,
        entityName: entity.brandName,
        label: holiday.name,
        dueDate: holiday.date,
        daysRemaining: daysBetween(today, holiday.date),
        tone: 'info',
      });
    }
  }

  return alerts.sort((a, b) => a.daysRemaining - b.daysRemaining);
}

/**
 * PF for May payroll is due in June. monthOffset=1 means "the month after the
 * payroll month". If that day has already passed this month we roll forward,
 * so an overdue item shows as negative daysRemaining rather than disappearing.
 */
function nextDueDate(today: Date, dayOfMonth: number, monthOffset: number): Date {
  const candidate = new Date(today.getFullYear(), today.getMonth(), dayOfMonth);
  if (candidate >= addDays(today, -7)) return candidate;
  return new Date(today.getFullYear(), today.getMonth() + monthOffset, dayOfMonth);
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000);
const daysBetween = (a: Date, b: Date) =>
  Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / 86_400_000);
```


## `src/lib/compliance/resolve.ts`

```ts
import { prisma } from '@/lib/db/prisma';

/**
 * Resolves the config version that was in force on a given date.
 *
 * Why this matters: if EPFO changes the wage ceiling in October and someone
 * reruns March payroll in November, the March run must still use the March
 * ceiling. Resolving "the current config" would silently rewrite history and
 * break the audit trail. Always pass the payroll period start, never new Date().
 */

const asOf = (date: Date) => ({
  effectiveFrom: { lte: date },
  OR: [{ effectiveTo: null }, { effectiveTo: { gte: date } }],
});

export async function resolvePfConfig(entityId: string, periodStart: Date) {
  const setting = await prisma.complianceSetting.findUnique({ where: { entityId } });
  if (!setting?.pfEnabled) return null;

  const config = await prisma.pfConfig.findFirst({
    where: { entityId, ...asOf(periodStart) },
    orderBy: { effectiveFrom: 'desc' },
  });
  if (!config) {
    throw new Error(
      `PF is enabled for entity ${entityId} but no PF config is effective on ${periodStart.toISOString().slice(0, 10)}.`,
    );
  }
  return config;
}

export async function resolveEsiConfig(entityId: string, periodStart: Date) {
  const setting = await prisma.complianceSetting.findUnique({ where: { entityId } });
  if (!setting?.esiEnabled) return null;

  const config = await prisma.esiConfig.findFirst({
    where: { entityId, ...asOf(periodStart) },
    orderBy: { effectiveFrom: 'desc' },
  });
  if (!config) {
    throw new Error(
      `ESI is enabled for entity ${entityId} but no ESI config is effective on ${periodStart.toISOString().slice(0, 10)}.`,
    );
  }
  return config;
}

export async function resolvePtSlabs(entityId: string, stateCode: string, periodStart: Date) {
  const setting = await prisma.complianceSetting.findUnique({ where: { entityId } });
  if (!setting?.ptEnabled) return [];

  return prisma.professionalTaxSlab.findMany({
    where: { entityId, stateCode, ...asOf(periodStart) },
    orderBy: { fromAmount: 'asc' },
  });
}

export async function resolveTdsSlabs(entityId: string, financialYear: string, regime: 'OLD' | 'NEW') {
  const setting = await prisma.complianceSetting.findUnique({ where: { entityId } });
  if (!setting?.tdsEnabled) return [];

  return prisma.tdsSlab.findMany({
    where: { entityId, financialYear, regime },
    orderBy: { fromAmount: 'asc' },
  });
}

/**
 * Two gates decide whether an employee contributes: the entity switch and the
 * employee override. NULL on the employee means "inherit the entity".
 */
export function isPfApplicable(entityEnabled: boolean, employeeOverride: boolean | null) {
  return entityEnabled && (employeeOverride ?? true);
}

export function isEsiApplicable(
  entityEnabled: boolean,
  employeeOverride: boolean | null,
  grossWage: number,
  wageCeiling: number,
) {
  if (!entityEnabled) return false;
  if (employeeOverride === false) return false;
  if (employeeOverride === true) return true;
  return grossWage <= wageCeiling;
}
```


## `src/lib/crypto.ts`

```ts
import crypto from 'node:crypto';

/**
 * AES-256-GCM for PAN / Aadhaar / bank account numbers.
 * Key is 32 raw bytes, base64-encoded in FIELD_ENCRYPTION_KEY.
 * Format on disk: v1:<iv-b64>:<tag-b64>:<ciphertext-b64>
 * The version prefix is what lets us rotate keys later without a big-bang migration.
 */
const ALGO = 'aes-256-gcm';
const VERSION = 'v1';

function key(): Buffer {
  const raw = process.env.FIELD_ENCRYPTION_KEY;
  if (!raw) throw new Error('FIELD_ENCRYPTION_KEY is not set');
  const buf = Buffer.from(raw, 'base64');
  if (buf.length !== 32) throw new Error('FIELD_ENCRYPTION_KEY must decode to 32 bytes');
  return buf;
}

export function encryptField(plain: string | null | undefined): string | null {
  if (plain == null || plain === '') return null;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGO, key(), iv);
  const enc = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [VERSION, iv.toString('base64'), tag.toString('base64'), enc.toString('base64')].join(':');
}

export function decryptField(stored: string | null | undefined): string | null {
  if (!stored) return null;
  const [version, ivB64, tagB64, dataB64] = stored.split(':');
  if (version !== VERSION) throw new Error(`Unsupported ciphertext version: ${version}`);
  const decipher = crypto.createDecipheriv(ALGO, key(), Buffer.from(ivB64, 'base64'));
  decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(dataB64, 'base64')), decipher.final()]).toString('utf8');
}

/** For UI display: ABCPV1234D -> XXXXXX234D */
export function maskTail(value: string | null, visible = 4): string {
  if (!value) return '—';
  if (value.length <= visible) return value;
  return 'X'.repeat(value.length - visible) + value.slice(-visible);
}
```


## `src/lib/db/prisma.ts`

```ts
import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
```


## `src/lib/format.ts`

```ts
/** Indian numbering: 4.82 Cr, 12.5 L, 45,600 */
export function inr(amount: number | null | undefined, opts: { compact?: boolean } = {}): string {
  if (amount == null) return '—';
  if (opts.compact) {
    if (Math.abs(amount) >= 1e7) return `₹ ${(amount / 1e7).toFixed(2)} Cr`;
    if (Math.abs(amount) >= 1e5) return `₹ ${(amount / 1e5).toFixed(2)} L`;
  }
  return `₹ ${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(amount)}`;
}

export const num = (n: number) => new Intl.NumberFormat('en-IN').format(n);

export const shortDate = (d: Date | string) =>
  new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
```


## `src/lib/navigation.ts`

```ts
import type { PermissionKey } from '@/lib/rbac/permissions';

export interface NavItem {
  label: string;
  href: string;
  icon: string;             // lucide-react icon name
  permission: PermissionKey;
  children?: NavItem[];
}

export interface NavSection {
  heading: string | null;
  items: NavItem[];
}

/**
 * A nav item is rendered only when the user holds its permission in the ACTIVE
 * entity. Sections with no visible items disappear along with their heading —
 * an empty "PAYROLL" label with nothing under it looks broken.
 */
export const NAVIGATION: NavSection[] = [
  {
    heading: null,
    items: [{ label: 'Dashboard', href: '/dashboard', icon: 'LayoutDashboard', permission: 'dashboard:read' }],
  },
  {
    heading: 'HRMS',
    items: [
      { label: 'Employees', href: '/employees', icon: 'Users', permission: 'employee:read' },
      { label: 'Departments', href: '/departments', icon: 'Network', permission: 'department:read' },
      { label: 'Designations', href: '/designations', icon: 'BadgeCheck', permission: 'designation:read' },
      { label: 'Attendance', href: '/attendance', icon: 'Clock', permission: 'attendance:read' },
      { label: 'Leave Management', href: '/leave', icon: 'CalendarDays', permission: 'leave:read' },
      { label: 'Holiday Calendar', href: '/holidays', icon: 'CalendarHeart', permission: 'settings:read' },
      { label: 'Documents', href: '/documents', icon: 'FileText', permission: 'employee:read' },
    ],
  },
  {
    heading: 'Payroll',
    items: [
      { label: 'Payroll Dashboard', href: '/payroll', icon: 'CircleDollarSign', permission: 'payroll:read' },
      { label: 'Salary Processing', href: '/payroll/processing', icon: 'Calculator', permission: 'payroll:create' },
      { label: 'Payslips', href: '/payroll/payslips', icon: 'ReceiptIndianRupee', permission: 'payslip:read' },
      { label: 'Salary Reports', href: '/payroll/reports', icon: 'FileSpreadsheet', permission: 'payroll:export' },
    ],
  },
  {
    heading: 'Finance',
    items: [
      { label: 'Finance Dashboard', href: '/finance', icon: 'TrendingUp', permission: 'finance:read' },
      { label: 'Vendors', href: '/finance/vendors', icon: 'Store', permission: 'finance:read' },
      { label: 'Expenses', href: '/finance/expenses', icon: 'Wallet', permission: 'finance:read' },
      { label: 'Invoices', href: '/finance/invoices', icon: 'FileCheck', permission: 'finance:read' },
      { label: 'Payments', href: '/finance/payments', icon: 'Banknote', permission: 'finance:read' },
      { label: 'TDS & Statutory', href: '/compliance', icon: 'Landmark', permission: 'compliance:read' },
      { label: 'Tally Export', href: '/finance/tally', icon: 'Upload', permission: 'finance:export' },
    ],
  },
  {
    heading: 'Operations',
    items: [
      { label: 'Asset Management', href: '/assets', icon: 'Laptop', permission: 'asset:read' },
      { label: 'Bulk Upload', href: '/bulk-upload', icon: 'UploadCloud', permission: 'bulkupload:create' },
    ],
  },
  {
    heading: 'Reports',
    items: [{ label: 'All Reports', href: '/reports', icon: 'BarChart3', permission: 'report:read' }],
  },
  {
    heading: 'Settings',
    items: [
      { label: 'Companies', href: '/settings/companies', icon: 'Building2', permission: 'entity:read' },
      { label: 'Compliance Settings', href: '/settings/compliance', icon: 'ShieldCheck', permission: 'compliance:update' },
      { label: 'Roles & Permissions', href: '/settings/roles', icon: 'KeyRound', permission: 'role:read' },
      { label: 'Audit Log', href: '/settings/audit', icon: 'ScrollText', permission: 'audit:read' },
      { label: 'System Settings', href: '/settings', icon: 'Settings', permission: 'settings:read' },
    ],
  },
];

export function visibleNavigation(perms: string[], isSuperAdmin: boolean): NavSection[] {
  const allowed = (p: PermissionKey) => isSuperAdmin || perms.includes(p);
  return NAVIGATION.map((section) => ({
    ...section,
    items: section.items.filter((i) => allowed(i.permission)),
  })).filter((section) => section.items.length > 0);
}
```


## `src/lib/payroll/ctc.ts`

```ts
import type { EsiConfig, PayrollSetting, PfConfig } from '@prisma/client';
import { sum, toRupees, type Paise } from './money';
import type { Breakup } from './structure';
import { computeEsi, computePf, statuteApplies, type EsiResult, type PfResult } from './statutory';

export interface CtcInput {
  breakup: Breakup;
  payrollSetting: Pick<
    PayrollSetting,
    'includeEdliInCtc' | 'includeAdminChargeInCtc' | 'includeGratuityInCtc'
  >;
  pf: { config: PfConfig; entityEnabled: boolean; employeeOverride: boolean | null } | null;
  esi: {
    config: EsiConfig;
    entityEnabled: boolean;
    employeeOverride: boolean | null;
    /** Gross the employee was on when the current ESI period opened. */
    wageAtPeriodStart: Paise;
  } | null;
}

export interface CtcResult {
  grossMonthly: Paise;
  /** What leaves the company per month for this employee. */
  ctcMonthly: Paise;
  ctcAnnual: Paise;
  /** Gross less employee-side statutory deductions. Before income tax. */
  takeHomeMonthly: Paise;
  employerCost: {
    pfEmployer: Paise;
    edli: Paise;
    adminCharge: Paise;
    esiEmployer: Paise;
  };
  employeeDeductions: {
    pf: Paise;
    esi: Paise;
  };
  pf: PfResult | null;
  esi: EsiResult | null;
  notes: string[];
}

/**
 * Assemble CTC from a breakup plus whichever statutes are switched on.
 *
 * Deliberately does not include income tax. TDS depends on regime election,
 * declared investments, and prior-employer income — none of which belong in
 * an offer-stage CTC number. Anything labelled "take home" here is pre-tax
 * and is labelled as such wherever it surfaces in the UI.
 */
export function computeCtc(input: CtcInput): CtcResult {
  const { breakup, payrollSetting } = input;
  const notes: string[] = [];

  let pfResult: PfResult | null = null;
  if (input.pf && statuteApplies(input.pf.entityEnabled, input.pf.employeeOverride)) {
    pfResult = computePf(input.pf.config, breakup.pfBase);
  }

  let esiResult: EsiResult | null = null;
  if (input.esi && statuteApplies(input.esi.entityEnabled, input.esi.employeeOverride)) {
    esiResult = computeEsi(input.esi.config, breakup.esiBase, input.esi.wageAtPeriodStart);
    if (esiResult.applicable && breakup.esiBase > Math.round(Number(input.esi.config.wageCeiling) * 100)) {
      notes.push(
        'ESI continues this month because the employee was covered when the contribution period opened, even though current wages exceed the ceiling.',
      );
    }
  }

  const pfEmployer = pfResult?.employerTotal ?? 0;
  const edli = pfResult?.edli ?? 0;
  const adminCharge = pfResult?.adminCharge ?? 0;
  const esiEmployer = esiResult?.employer ?? 0;

  const ctcAdditions = sum([
    pfEmployer,
    esiEmployer,
    payrollSetting.includeEdliInCtc ? edli : 0,
    payrollSetting.includeAdminChargeInCtc ? adminCharge : 0,
  ]);

  if (!payrollSetting.includeEdliInCtc && edli > 0) {
    notes.push(
      `EDLI of ₹${toRupees(edli).toFixed(2)}/month is payable by the entity but excluded from the employee's CTC by policy.`,
    );
  }
  if (!payrollSetting.includeAdminChargeInCtc && adminCharge > 0) {
    notes.push(
      `PF admin charge of ₹${toRupees(adminCharge).toFixed(2)}/month is payable by the entity but excluded from CTC by policy.`,
    );
  }

  const ctcMonthly = breakup.gross + ctcAdditions;
  const employeeDeductions = { pf: pfResult?.employee ?? 0, esi: esiResult?.employee ?? 0 };

  return {
    grossMonthly: breakup.gross,
    ctcMonthly,
    ctcAnnual: ctcMonthly * 12,
    takeHomeMonthly: breakup.gross - employeeDeductions.pf - employeeDeductions.esi,
    employerCost: { pfEmployer, edli, adminCharge, esiEmployer },
    employeeDeductions,
    pf: pfResult,
    esi: esiResult,
    notes,
  };
}
```


## `src/lib/payroll/money.ts`

```ts
import type { Decimal } from '@prisma/client/runtime/library';

export type RoundingMode = 'NONE' | 'NEAREST_RUPEE' | 'CEIL_RUPEE' | 'FLOOR_RUPEE';

/**
 * All payroll arithmetic runs in paise as integers.
 *
 * Floating point is not acceptable here. The uploaded CTC sheet has
 * `=E2*70%` returning 7699.9999999999991 for a ₹11,000 gross. That error is
 * invisible in Excel and fatal in a PF return, where the sum of twelve
 * monthly contributions must reconcile to the rupee against the ECR filing.
 */
export type Paise = number;

export function toPaise(v: Decimal | number | string): Paise {
  const s = typeof v === 'object' ? v.toString() : String(v);
  const neg = s.startsWith('-');
  const [whole, frac = ''] = (neg ? s.slice(1) : s).split('.');
  const p = Number(whole) * 100 + Number((frac + '00').slice(0, 2));
  // Third decimal onward rounds the paise, half away from zero.
  const carry = Number(frac[2] ?? '0') >= 5 ? 1 : 0;
  return (neg ? -1 : 1) * (p + carry);
}

export function toRupees(p: Paise): number {
  return p / 100;
}

/** Percentage of a paise amount, kept in paise, half-up at the paise level. */
export function pct(base: Paise, percent: Decimal | number): Paise {
  const bp = toPaise(percent) * base; // percent scaled by 100 → basis-point-ish
  // bp is (percent*100) * paise; divide by 100 (pct) * 100 (scale) = 10_000
  return Math.round(bp / 10_000);
}

export function round(p: Paise, mode: RoundingMode): Paise {
  switch (mode) {
    case 'NONE':
      return p;
    case 'NEAREST_RUPEE':
      return Math.round(p / 100) * 100;
    case 'CEIL_RUPEE':
      return Math.ceil(p / 100) * 100;
    case 'FLOOR_RUPEE':
      return Math.floor(p / 100) * 100;
  }
}

export const min = (a: Paise, b: Paise) => (a < b ? a : b);
export const max = (a: Paise, b: Paise) => (a > b ? a : b);
export const sum = (xs: Paise[]) => xs.reduce((a, b) => a + b, 0);
```


## `src/lib/payroll/statutory.ts`

```ts
import type { EsiConfig, PfConfig } from '@prisma/client';
import { max, min, pct, round, type Paise, type RoundingMode } from './money';

export interface PfResult {
  /** Wage the contribution was actually computed on, after ceiling. */
  contributionWage: Paise;
  employee: Paise;
  /** Employer's 12% split into pension and provident fund halves. */
  employerEps: Paise;
  employerEpf: Paise;
  employerTotal: Paise;
  /** Employer-only statutory add-ons. Not deducted from the employee. */
  edli: Paise;
  adminCharge: Paise;
}

/**
 * Employer PF is not a single 12% line.
 *
 * The uploaded sheet models employer PF as `MIN(basic*12%, 1800)` and stops
 * there. In reality that 12% is carved: 8.33% goes to the Pension Scheme
 * (EPS), always capped at the ₹15,000 wage ceiling regardless of whether PF
 * itself is uncapped, and the remainder goes to EPF. On top of the 12% the
 * employer separately owes EDLI and administrative charges.
 *
 * For a ₹8,000 PF wage the sheet says the employer pays ₹960. The employer
 * actually remits ₹960 + ₹40 EDLI + ₹40 admin = ₹1,040.
 *
 * PF admin charges also carry a monthly minimum that applies per
 * establishment, not per employee, so it cannot be modelled here. Whoever
 * builds the ECR challan screen must floor the establishment total.
 */
export function computePf(cfg: PfConfig, pfWage: Paise): PfResult {
  const ceiling = Math.round(Number(cfg.wageCeiling) * 100);

  const contributionWage = cfg.capAtCeiling ? min(pfWage, ceiling) : pfWage;
  const epsWage = cfg.capEpsAtCeiling ? min(pfWage, ceiling) : contributionWage;
  const r = cfg.rounding as RoundingMode;

  const employee = round(pct(contributionWage, cfg.employeeRatePct), r);
  const employerTotal = round(pct(contributionWage, cfg.employerRatePct), r);

  // EPS is bounded by both its own rate and the employer's total share; the
  // EPF half is whatever the employer share has left. Deriving EPF by
  // subtraction (not by its own percentage) guarantees the two halves sum
  // back to the remitted employer contribution after rounding.
  const employerEps = min(round(pct(epsWage, cfg.epsRatePct), r), employerTotal);
  const employerEpf = employerTotal - employerEps;

  const edli = round(pct(min(pfWage, ceiling), cfg.edliRatePct), r);
  const adminCharge = round(pct(min(pfWage, ceiling), cfg.adminChargePct), r);

  return { contributionWage, employee, employerEps, employerEpf, employerTotal, edli, adminCharge };
}

export interface EsiResult {
  applicable: boolean;
  contributionWage: Paise;
  employee: Paise;
  employer: Paise;
}

/**
 * ESI eligibility is sticky within a contribution period.
 *
 * A naive `IF(gross <= 21000, ...)` re-tests the ceiling every month. The Act
 * does not work that way: contribution periods run April–September and
 * October–March, and an employee who is covered on the first day of a period
 * keeps contributing until that period ends, even if a mid-year raise pushes
 * them past ₹21,000. Re-testing monthly under-remits and shows up as a
 * shortfall notice from the ESIC branch office, with interest.
 *
 * `wageAtPeriodStart` is the gross the employee was on when the current
 * period opened — for a mid-period joiner, their joining gross.
 */
export function computeEsi(
  cfg: EsiConfig,
  esiWage: Paise,
  wageAtPeriodStart: Paise,
): EsiResult {
  const ceiling = Math.round(Number(cfg.wageCeiling) * 100);
  const applicable = wageAtPeriodStart <= ceiling;

  if (!applicable) {
    return { applicable: false, contributionWage: 0, employee: 0, employer: 0 };
  }

  // Once covered, contribution is on actual wages, not the capped wage.
  const r = cfg.rounding as RoundingMode; // statutorily CEIL_RUPEE
  return {
    applicable: true,
    contributionWage: esiWage,
    employee: round(pct(esiWage, cfg.employeeRatePct), r),
    employer: round(pct(esiWage, cfg.employerRatePct), r),
  };
}

/**
 * The contribution period a date falls in, and when that period opened.
 * Used to look up `wageAtPeriodStart` from salary history.
 */
export function esiPeriodStart(cfg: EsiConfig, d: Date): Date {
  const m = d.getUTCMonth() + 1;
  const y = d.getUTCFullYear();
  const p1 = cfg.contributionPeriod1Start; // 4
  const p2 = cfg.contributionPeriod2Start; // 10

  if (m >= p1 && m < p2) return new Date(Date.UTC(y, p1 - 1, 1));
  if (m >= p2) return new Date(Date.UTC(y, p2 - 1, 1));
  return new Date(Date.UTC(y - 1, p2 - 1, 1)); // Jan–Mar belongs to last Oct
}

/** Two-gate applicability, re-stated here so callers cannot forget a gate. */
export function statuteApplies(
  entityEnabled: boolean,
  employeeOverride: boolean | null,
): boolean {
  return employeeOverride ?? entityEnabled;
}

export const _internal = { max };
```


## `src/lib/payroll/structure.repo.ts`

```ts
import type { SalaryStructure, SalaryStructureComponent } from '@prisma/client';
import { prisma } from '@/lib/db/prisma';

/**
 * Pick the structure that governs an employee on a given date.
 *
 * `appliesTo` is an array of employment types. A structure with an empty
 * array applies to nobody; the entity default catches the remainder.
 */
export async function resolveStructure(
  entityId: string,
  employmentType: string,
  asOf: Date,
): Promise<(SalaryStructure & { components: SalaryStructureComponent[] }) | null> {
  const candidates = await prisma.salaryStructure.findMany({
    where: {
      entityId,
      effectiveFrom: { lte: asOf },
      OR: [{ effectiveTo: null }, { effectiveTo: { gte: asOf } }],
    },
    include: { components: { where: { isActive: true }, orderBy: { displayOrder: 'asc' } } },
    orderBy: { effectiveFrom: 'desc' },
  });

  const specific = candidates.find((s) => s.appliesTo.includes(employmentType as never));
  return specific ?? candidates.find((s) => s.isDefault) ?? null;
}
```


## `src/lib/payroll/structure.ts`

```ts
import type {
  ComponentCalcType,
  ComponentType,
  SalaryStructure,
  SalaryStructureComponent,
} from '@prisma/client';
import { max, min, pct, round, sum, type Paise, type RoundingMode } from './money';

export interface ResolvedComponent {
  code: string;
  name: string;
  type: ComponentType;
  amount: Paise;
  isTaxable: boolean;
  partOfPfBase: boolean;
  partOfEsiBase: boolean;
  proRateOnLop: boolean;
}

export interface Breakup {
  structureCode: string;
  gross: Paise;
  components: ResolvedComponent[];
  /** Sum of components flagged into the PF wage base (usually Basic + DA). */
  pfBase: Paise;
  /** Sum of components flagged into the ESI wage base (usually full gross). */
  esiBase: Paise;
}

/**
 * Turn a driver amount into a component breakup.
 *
 * BASIC must be computed before anything that is a percentage of it, and
 * BALANCE must be computed last. `displayOrder` controls presentation, not
 * evaluation order — relying on it would let a bad ordering silently produce
 * an HRA of zero.
 */
export function computeBreakup(
  structure: SalaryStructure & { components: SalaryStructureComponent[] },
  driverMonthly: Paise,
): Breakup {
  const earnings = structure.components.filter((c) => c.type === 'EARNING');
  const resolved = new Map<string, Paise>();

  const evaluate = (c: SalaryStructureComponent): Paise => {
    let amount: Paise;
    switch (c.calcType as ComponentCalcType) {
      case 'FLAT':
        amount = c.value ? Math.round(Number(c.value) * 100) : 0;
        break;
      case 'PCT_OF_GROSS':
      case 'PCT_OF_CTC':
        amount = pct(driverMonthly, c.value ?? 0);
        break;
      case 'PCT_OF_BASIC': {
        const basic = resolved.get('BASIC');
        if (basic === undefined) {
          throw new Error(`Component ${c.code} depends on BASIC, which is not defined in structure ${structure.code}.`);
        }
        amount = pct(basic, c.value ?? 0);
        break;
      }
      case 'BALANCE':
        amount = max(0, driverMonthly - sum([...resolved.values()]));
        break;
    }
    if (c.capAmount) amount = min(amount, Math.round(Number(c.capAmount) * 100));
    return round(amount, c.rounding as RoundingMode);
  };

  const order: SalaryStructureComponent[] = [
    ...earnings.filter((c) => c.code === 'BASIC'),
    ...earnings.filter((c) => c.code !== 'BASIC' && c.calcType !== 'BALANCE'),
    ...earnings.filter((c) => c.calcType === 'BALANCE'),
  ];

  for (const c of order) resolved.set(c.code, evaluate(c));

  const components: ResolvedComponent[] = order.map((c) => ({
    code: c.code,
    name: c.name,
    type: c.type,
    amount: resolved.get(c.code)!,
    isTaxable: c.isTaxable,
    partOfPfBase: c.partOfPfBase,
    partOfEsiBase: c.partOfEsiBase,
    proRateOnLop: c.proRateOnLop,
  }));

  const gross = sum(components.map((c) => c.amount));

  // A rounded BALANCE plus rounded siblings can miss the driver by a rupee.
  // Absorb the drift into BALANCE rather than shipping a gross that does not
  // equal the number on the employee's offer letter.
  const balance = components.find((c) => {
    const src = order.find((o) => o.code === c.code);
    return src?.calcType === 'BALANCE';
  });
  if (balance && gross !== driverMonthly) {
    balance.amount += driverMonthly - gross;
  }

  const finalGross = sum(components.map((c) => c.amount));

  return {
    structureCode: structure.code,
    gross: finalGross,
    components,
    pfBase: sum(components.filter((c) => c.partOfPfBase).map((c) => c.amount)),
    esiBase: sum(components.filter((c) => c.partOfEsiBase).map((c) => c.amount)),
  };
}
```


## `src/lib/rbac/permissions.ts`

```ts
/**
 * Single source of truth for permissions.
 * Seeder writes these into the DB; the guard reads them from the user's session.
 * Format: "<module>:<action>"
 */

export const MODULES = [
  'dashboard',
  'employee',
  'department',
  'designation',
  'attendance',
  'leave',
  'payroll',
  'payslip',
  'finance',
  'compliance',
  'asset',
  'bulkupload',
  'report',
  'entity',
  'role',
  'settings',
  'audit',
] as const;

export type Module = (typeof MODULES)[number];

export const ACTIONS = ['read', 'create', 'update', 'delete', 'approve', 'export'] as const;
export type Action = (typeof ACTIONS)[number];

export type PermissionKey = `${Module}:${Action}`;

export const p = (m: Module, a: Action): PermissionKey => `${m}:${a}`;

/** Every permission that exists in the system. */
export const ALL_PERMISSIONS: PermissionKey[] = [
  'dashboard:read',
  'employee:read', 'employee:create', 'employee:update', 'employee:delete', 'employee:export',
  'department:read', 'department:create', 'department:update', 'department:delete',
  'designation:read', 'designation:create', 'designation:update', 'designation:delete',
  'attendance:read', 'attendance:create', 'attendance:update', 'attendance:approve', 'attendance:export',
  'leave:read', 'leave:create', 'leave:update', 'leave:delete', 'leave:approve',
  'payroll:read', 'payroll:create', 'payroll:update', 'payroll:approve', 'payroll:export',
  'payslip:read', 'payslip:export',
  'finance:read', 'finance:create', 'finance:update', 'finance:approve', 'finance:export',
  'compliance:read', 'compliance:update', 'compliance:export',
  'asset:read', 'asset:create', 'asset:update', 'asset:delete', 'asset:approve',
  'bulkupload:read', 'bulkupload:create',
  'report:read', 'report:export',
  'entity:read', 'entity:create', 'entity:update', 'entity:delete',
  'role:read', 'role:create', 'role:update', 'role:delete',
  'settings:read', 'settings:update',
  'audit:read', 'audit:export',
];

export const ROLE_KEYS = [
  'SUPER_ADMIN',
  'ENTITY_ADMIN',
  'HR_ADMIN',
  'PAYROLL_ADMIN',
  'FINANCE_ADMIN',
  'MANAGER',
  'EMPLOYEE',
  'AUDITOR',
] as const;

export type RoleKey = (typeof ROLE_KEYS)[number];

/**
 * Data-scope tells the query layer *which rows* a role may see, independent of
 * which permissions it holds. `all` = every employee in the active entity;
 * `team` = self + transitive direct reports; `self` = own records only.
 */
export const ROLE_SCOPE: Record<RoleKey, 'all' | 'team' | 'self'> = {
  SUPER_ADMIN: 'all',
  ENTITY_ADMIN: 'all',
  HR_ADMIN: 'all',
  PAYROLL_ADMIN: 'all',
  FINANCE_ADMIN: 'all',
  MANAGER: 'team',
  EMPLOYEE: 'self',
  AUDITOR: 'all',
};

const readOnly = (mods: Module[]): PermissionKey[] => mods.map((m) => p(m, 'read'));

export const ROLE_PERMISSIONS: Record<RoleKey, PermissionKey[]> = {
  // Cross-entity; guard short-circuits on isSuperAdmin, listed for completeness.
  SUPER_ADMIN: ALL_PERMISSIONS,

  ENTITY_ADMIN: ALL_PERMISSIONS.filter(
    (k) => !k.startsWith('entity:delete') && !k.startsWith('entity:create'),
  ),

  HR_ADMIN: [
    'dashboard:read',
    'employee:read', 'employee:create', 'employee:update', 'employee:export',
    'department:read', 'department:create', 'department:update',
    'designation:read', 'designation:create', 'designation:update',
    'attendance:read', 'attendance:create', 'attendance:update', 'attendance:approve', 'attendance:export',
    'leave:read', 'leave:create', 'leave:update', 'leave:approve',
    'asset:read', 'asset:create', 'asset:update', 'asset:approve',
    'bulkupload:read', 'bulkupload:create',
    'report:read', 'report:export',
    'payslip:read',
    'settings:read',
  ],

  PAYROLL_ADMIN: [
    'dashboard:read',
    ...readOnly(['employee', 'attendance', 'leave']),
    'payroll:read', 'payroll:create', 'payroll:update', 'payroll:export',
    'payslip:read', 'payslip:export',
    'compliance:read', 'compliance:update', 'compliance:export',
    'bulkupload:read', 'bulkupload:create',
    'report:read', 'report:export',
  ],

  FINANCE_ADMIN: [
    'dashboard:read',
    ...readOnly(['employee', 'payroll']),
    'payroll:approve',
    'finance:read', 'finance:create', 'finance:update', 'finance:approve', 'finance:export',
    'compliance:read', 'compliance:export',
    'report:read', 'report:export',
  ],

  MANAGER: [
    'dashboard:read',
    'employee:read',
    'attendance:read', 'attendance:approve',
    'leave:read', 'leave:approve',
    'asset:read', 'asset:approve',
    'report:read',
  ],

  EMPLOYEE: [
    'dashboard:read',
    'employee:read',
    'attendance:read', 'attendance:create',
    'leave:read', 'leave:create',
    'payslip:read',
    'asset:read',
  ],

  AUDITOR: [
    'dashboard:read',
    ...readOnly(['employee', 'attendance', 'leave', 'payroll', 'finance', 'compliance', 'asset', 'report', 'entity']),
    'audit:read', 'audit:export',
    'report:export',
  ],
};
```


## `src/middleware.ts`

```ts
import { NextRequest, NextResponse } from 'next/server';
import { ACCESS_COOKIE, verifyAccessToken } from '@/lib/auth/tokens';

const PUBLIC_PATHS = ['/login', '/forgot-password', '/reset-password'];

/**
 * Edge gate. It only answers "is there a valid session?" — it never decides
 * permissions. Authorisation happens in the route handlers, close to the data,
 * because the middleware cannot see which record is being touched.
 */
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api/auth') ||
    pathname.startsWith('/assets') ||
    pathname === '/favicon.ico'
  ) {
    return NextResponse.next();
  }

  const token = req.cookies.get(ACCESS_COOKIE)?.value;
  const session = token ? await verifyAccessToken(token) : null;
  const isPublic = PUBLIC_PATHS.some((p) => pathname.startsWith(p));

  if (!session && !isPublic) {
    if (pathname.startsWith('/api')) {
      return NextResponse.json({ error: { message: 'Sign in to continue.' } }, { status: 401 });
    }
    const url = req.nextUrl.clone();
    url.pathname = '/login';
    url.searchParams.set('next', pathname);
    return NextResponse.redirect(url);
  }

  if (session && isPublic) {
    return NextResponse.redirect(new URL('/dashboard', req.url));
  }

  const res = NextResponse.next();
  res.headers.set('X-Frame-Options', 'DENY');
  res.headers.set('X-Content-Type-Options', 'nosniff');
  res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  return res;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
```


## `src/styles/globals.css`

```css
@import 'tailwindcss';

/**
 * Design tokens lifted from the approved mockups.
 * Surfaces step up in lightness as elements come forward; gold is reserved for
 * the active state and the single most important number on a screen.
 */
@theme {
  --color-ink-950: #0b0b0d;   /* app background   */
  --color-ink-900: #111114;   /* sidebar / topbar */
  --color-ink-850: #16161a;   /* card             */
  --color-ink-800: #1d1d22;   /* card hover       */
  --color-ink-700: #2a2a31;   /* borders          */

  --color-gold-500: #e0b23c;  /* primary accent   */
  --color-gold-400: #eec659;
  --color-gold-600: #b98f24;
  --color-gold-950: #2a1f08;  /* active nav wash  */

  --color-muted: #8b8b96;
  --color-fg: #e8e8ec;

  --color-success: #34c77b;
  --color-danger: #e5484d;
  --color-warning: #f5a524;
  --color-info: #4a8ef0;

  --radius-card: 12px;
  --font-display: 'Inter Tight', system-ui, sans-serif;
  --font-body: 'Inter', system-ui, sans-serif;
}

html { color-scheme: dark; }

body {
  background: var(--color-ink-950);
  color: var(--color-fg);
  font-family: var(--font-body);
  -webkit-font-smoothing: antialiased;
}

/* Financial figures must align across rows in tables and payslips. */
.tabular { font-variant-numeric: tabular-nums; letter-spacing: -0.01em; }

:focus-visible {
  outline: 2px solid var(--color-gold-500);
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```


## `FILES.md`

```md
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
```


## `README.md`

````md
# AMS Global ERP — Phase 1

Multi-entity HRMS, payroll, finance and asset management.
This phase ships the foundation: schema, auth, RBAC, entity switching, dashboard.

## What's in Phase 1

| Area | Status |
|---|---|
| Prisma schema (entities, auth, RBAC, org masters, compliance config, audit) | Done |
| JWT auth with rotating refresh tokens, lockout, session revocation | Done |
| 8 roles, 48 permissions, DB-backed so they're editable at runtime | Done |
| Entity switcher that re-mints permissions per entity | Done |
| Entity-wise PF / ESI / PT / TDS toggles + versioned rate tables | Done |
| Field-level AES-256-GCM encryption for PAN, Aadhaar, bank accounts | Done |
| Audit log with automatic redaction of sensitive keys | Done |
| Dashboard shell, sidebar, topbar, stat cards, department donut, alert strip | Done |

## Setup

```bash
cp .env.example .env
npm run keygen          # paste output into FIELD_ENCRYPTION_KEY
# set JWT_SECRET and SEED_ADMIN_PASSWORD in .env

npm install
npm run db:migrate -- --name init
npm run db:seed
npm run dev
```

Sign in at `/login` as `admin@amsgroup.in`.

## Two rules the codebase enforces

**1. Never trust a client-supplied `entityId`.**
Every entity-scoped query derives its `entityId` from `requireEntityAccess()`,
which reads it from the signed access token. A crafted request body cannot
reach another company's data.

```ts
const { entityId } = await requireEntityAccess('employee:read');
const employees = await prisma.employee.findMany({ where: { entityId } });
```

**2. No statutory value is a constant.**
PF rates, ESI ceilings, TDS slabs and PT slabs live in versioned tables with
`effectiveFrom` / `effectiveTo`. Payroll resolves them **as of the period start**,
never `new Date()`. Rerunning March payroll in November must use March's rates.

```ts
const pf = await resolvePfConfig(entityId, periodStart); // null if PF is off
```

The same rule covers salary structures. `resolveStructure(entityId, type, asOf)`
is date-scoped, so changing the Basic percentage next year does not rewrite
last year's payslips.

## Salary structures

Derived from `CTC_Calculator_PF.xlsx`. Both are **gross-driven** — the offer
states monthly gross and CTC is derived from it, not the other way round.

| | Full time | Intern |
|---|---|---|
| Basic | 40% of gross | 70% of gross |
| HRA | 40% of basic | — |
| Conveyance | ₹1,600 flat | — |
| Special | balance | 30% of gross |

Structures are per entity and versioned by `effectiveFrom`. `appliesTo` maps
employment types; the entity default catches anything unmapped.

Reconcile the engine against the sheet at any time:

```bash
npx tsx scripts/reconcile-ctc-sheet.ts
```

The intern column reproduces exactly. The full-time column does not, on
purpose — see below.

## Where the engine disagrees with the sheet

**The sheet omits ESI from the full-time column.** At a ₹20,000 gross the
employee is under the ₹21,000 ceiling, so ESI applies: ₹150 employee, ₹650
employer. The sheet shows take-home of ₹19,040 where the employee will
actually receive ₹18,890, and an annual CTC ₹7,800 below true cost.

**The sheet re-tests the ESI ceiling every month.** `IF(gross<=21000, ...)`
drops an employee the month they cross ₹21,000. The Act runs contribution
periods April–September and October–March: an employee covered when the
period opens keeps contributing until it closes. Dropping them mid-period
under-remits and draws a shortfall notice with interest. `computeEsi` takes
`wageAtPeriodStart`, not the current wage, to decide coverage.

**The sheet treats employer PF as a single 12% line.** That 12% is carved
into EPS 8.33% (always capped at the ₹15,000 ceiling) and EPF for the
remainder. On top of it the employer separately owes EDLI 0.5% and PF admin
charges 0.5%. Real outflow at ₹20,000 gross is ₹21,690/month against the
₹21,610 CTC shown to the employee. Whether those ₹80 sit inside CTC is a
policy choice, exposed as `includeEdliInCtc` / `includeAdminChargeInCtc` on
`PayrollSetting`. PF admin charges also carry a monthly minimum that applies
per establishment, not per employee — the ECR challan screen has to floor the
establishment total, and no per-employee calculation can do it.

**The sheet computes in floating point.** `=E2*70%` on ₹11,000 returns
7699.9999999999991. Harmless in Excel, fatal in an ECR filing where twelve
monthly contributions must reconcile to the rupee. All engine arithmetic runs
in integer paise.

**Basic at 40% of gross.** Common practice, but the Code on Wages requires
basic to be at least 50% of remuneration. It is not yet notified. When it is,
change the `value` on the `FT` structure's BASIC component and set an
`effectiveFrom` — no code change, and historical payroll stays reproducible.

## Seeded compliance posture

Deliberately non-uniform, to prove the toggles work:

| Entity | PF | ESI | PT | TDS |
|---|---|---|---|---|
| TheAdzplug | on | on | off | on |
| SnackMedia | on | off | off | on |
| Digi Clickk | off | off | off | on |
| Inloop | on | on | on (MH) | on |
| Dotix | off | off | on (KA) | on |
| AMS Group | on | on | off | on |

## Operational notes

- `FIELD_ENCRYPTION_KEY` is not recoverable. Store it in a secrets manager,
  separate from database backups. A dump plus the key equals a PAN/Aadhaar leak.
- Rotating `JWT_SECRET` invalidates every access token immediately. Refresh
  tokens survive, so users get a fresh token on their next refresh call.
- The audit logger never throws into a business transaction; failures are
  logged loudly instead. Alert on `[audit] FAILED TO WRITE AUDIT LOG`.

## Next: Phase 2

Employee CRUD with entity-scoped code generation, bulk upload with preview and
error reports, departments and designations, employee profile tabs.
````
