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
