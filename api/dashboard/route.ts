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
