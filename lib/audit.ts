import { prisma } from '@/lib/db/prisma';
import type { AuditAction } from '@prisma/client';
import { headers } from 'next/headers';

/** Never write these into audit JSON, even encrypted. */
const REDACT = new Set([
  'passwordHash', 'panEnc', 'aadhaarEnc', 'accountNumberEnc',
  'twoFactorSecret', 'refreshTokenHash',
]);

function redact(obj: Record<string, unknown> | null | undefined) {
  if (!obj) return null;
  return Object.fromEntries(
    Object.entries(obj).map(([k, v]) => [k, REDACT.has(k) ? '***' : v]),
  );
}

/** Diff two records and keep only keys that actually changed. */
export function diff<T extends Record<string, any>>(before: T, after: Partial<T>) {
  const b: Record<string, unknown> = {};
  const a: Record<string, unknown> = {};
  for (const key of Object.keys(after)) {
    const bv = before?.[key];
    const av = after[key];
    if (JSON.stringify(bv) !== JSON.stringify(av)) {
      b[key] = bv;
      a[key] = av;
    }
  }
  return { before: b, after: a, changed: Object.keys(a).length > 0 };
}

export interface AuditInput {
  entityId?: string | null;
  userId?: string | null;
  action: AuditAction;
  module: string;
  recordType?: string;
  recordId?: string;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
}

/**
 * Fire-and-forget. Audit failures must never break the business transaction,
 * but they must be loud in logs — a silently missing trail is worse than none.
 */
export async function writeAudit(input: AuditInput): Promise<void> {
  try {
    const h = await headers();
    await prisma.auditLog.create({
      data: {
        entityId: input.entityId ?? null,
        userId: input.userId ?? null,
        action: input.action,
        module: input.module,
        recordType: input.recordType,
        recordId: input.recordId,
        before: redact(input.before) as any,
        after: redact(input.after) as any,
        ipAddress: h.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null,
        userAgent: h.get('user-agent') ?? null,
      },
    });
  } catch (err) {
    console.error('[audit] FAILED TO WRITE AUDIT LOG', input.module, input.action, err);
  }
}
