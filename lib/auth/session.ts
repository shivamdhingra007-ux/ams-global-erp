import { cookies } from 'next/headers';
import { prisma } from '@/lib/db/prisma';
import { ACCESS_COOKIE, verifyAccessToken, type AccessTokenClaims } from './tokens';
import { ROLE_PERMISSIONS, ROLE_SCOPE, type RoleKey, type PermissionKey } from '@/lib/rbac/permissions';

export class AuthError extends Error {
  constructor(message: string, public status: 401 | 403 = 401) {
    super(message);
  }
}

export interface AppSession extends AccessTokenClaims {}

/** Reads the access token cookie. Returns null when signed out — never throws. */
export async function getSession(): Promise<AppSession | null> {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!token) return null;
  return verifyAccessToken(token);
}

/** Use inside route handlers and server components that must be authenticated. */
export async function requireSession(): Promise<AppSession> {
  const s = await getSession();
  if (!s) throw new AuthError('Sign in to continue.', 401);
  return s;
}

/**
 * The workhorse. Returns the active entityId, guaranteed non-null, after
 * confirming the caller actually has access to it and holds the permission.
 *
 * Every entity-scoped query in the app MUST derive its entityId from here.
 * Never trust an entityId from the request body or query string.
 */
export async function requireEntityAccess(
  permission: PermissionKey,
): Promise<{ session: AppSession; entityId: string }> {
  const session = await requireSession();

  if (!session.entityId) {
    throw new AuthError('Select a company to continue.', 403);
  }
  if (!can(session, permission)) {
    throw new AuthError(`You do not have permission to ${describe(permission)}.`, 403);
  }
  return { session, entityId: session.entityId };
}

export function can(session: AppSession | null, permission: PermissionKey): boolean {
  if (!session) return false;
  if (session.isSuperAdmin) return true;
  return session.perms.includes(permission);
}

export function canAny(session: AppSession | null, perms: PermissionKey[]): boolean {
  return perms.some((p) => can(session, p));
}

function describe(permission: PermissionKey) {
  const [module, action] = permission.split(':');
  return `${action} ${module} records`;
}

/**
 * Builds the claims for a given user + entity. Called on login and on every
 * entity switch, so permissions are re-resolved rather than carried over.
 */
export async function buildClaims(userId: string, entityId: string | null): Promise<AccessTokenClaims> {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { id: true, isSuperAdmin: true },
  });

  if (user.isSuperAdmin) {
    return {
      sub: user.id,
      entityId,
      roleKey: 'SUPER_ADMIN',
      scope: 'all',
      isSuperAdmin: true,
      perms: ROLE_PERMISSIONS.SUPER_ADMIN,
    };
  }

  if (!entityId) throw new AuthError('No company assigned to this account.', 403);

  const access = await prisma.userEntityAccess.findUnique({
    where: { userId_entityId: { userId, entityId } },
    include: { role: true },
  });
  if (!access) throw new AuthError('You do not have access to this company.', 403);

  const roleKey = access.role.key as RoleKey;

  // Read the role's permissions from the DB so runtime edits in
  // Roles & Permissions take effect without a redeploy.
  const rows = await prisma.rolePermission.findMany({
    where: { roleId: access.roleId },
    include: { permission: { select: { key: true } } },
  });

  return {
    sub: user.id,
    entityId,
    roleKey,
    scope: ROLE_SCOPE[roleKey] ?? 'self',
    isSuperAdmin: false,
    perms: rows.map((r) => r.permission.key),
  };
}

/** Entities the user may switch into. Super admins see all active entities. */
export async function listAccessibleEntities(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { isSuperAdmin: true },
  });

  if (user.isSuperAdmin) {
    return prisma.entity.findMany({
      where: { isActive: true, deletedAt: null },
      select: { id: true, code: true, legalName: true, brandName: true, logoUrl: true },
      orderBy: { brandName: 'asc' },
    });
  }

  const access = await prisma.userEntityAccess.findMany({
    where: { userId, entity: { isActive: true, deletedAt: null } },
    select: {
      entity: { select: { id: true, code: true, legalName: true, brandName: true, logoUrl: true } },
    },
    orderBy: { entity: { brandName: 'asc' } },
  });
  return access.map((a) => a.entity);
}
