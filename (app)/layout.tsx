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
