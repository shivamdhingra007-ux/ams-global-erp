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
