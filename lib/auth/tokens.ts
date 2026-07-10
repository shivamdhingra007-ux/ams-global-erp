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
