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
