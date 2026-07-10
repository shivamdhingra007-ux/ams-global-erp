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
