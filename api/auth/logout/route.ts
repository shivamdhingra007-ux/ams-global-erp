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
