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
