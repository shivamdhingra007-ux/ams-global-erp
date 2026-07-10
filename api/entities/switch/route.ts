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
