import { prisma } from '@/lib/db/prisma';

/**
 * Resolves the config version that was in force on a given date.
 *
 * Why this matters: if EPFO changes the wage ceiling in October and someone
 * reruns March payroll in November, the March run must still use the March
 * ceiling. Resolving "the current config" would silently rewrite history and
 * break the audit trail. Always pass the payroll period start, never new Date().
 */

const asOf = (date: Date) => ({
  effectiveFrom: { lte: date },
  OR: [{ effectiveTo: null }, { effectiveTo: { gte: date } }],
});

export async function resolvePfConfig(entityId: string, periodStart: Date) {
  const setting = await prisma.complianceSetting.findUnique({ where: { entityId } });
  if (!setting?.pfEnabled) return null;

  const config = await prisma.pfConfig.findFirst({
    where: { entityId, ...asOf(periodStart) },
    orderBy: { effectiveFrom: 'desc' },
  });
  if (!config) {
    throw new Error(
      `PF is enabled for entity ${entityId} but no PF config is effective on ${periodStart.toISOString().slice(0, 10)}.`,
    );
  }
  return config;
}

export async function resolveEsiConfig(entityId: string, periodStart: Date) {
  const setting = await prisma.complianceSetting.findUnique({ where: { entityId } });
  if (!setting?.esiEnabled) return null;

  const config = await prisma.esiConfig.findFirst({
    where: { entityId, ...asOf(periodStart) },
    orderBy: { effectiveFrom: 'desc' },
  });
  if (!config) {
    throw new Error(
      `ESI is enabled for entity ${entityId} but no ESI config is effective on ${periodStart.toISOString().slice(0, 10)}.`,
    );
  }
  return config;
}

export async function resolvePtSlabs(entityId: string, stateCode: string, periodStart: Date) {
  const setting = await prisma.complianceSetting.findUnique({ where: { entityId } });
  if (!setting?.ptEnabled) return [];

  return prisma.professionalTaxSlab.findMany({
    where: { entityId, stateCode, ...asOf(periodStart) },
    orderBy: { fromAmount: 'asc' },
  });
}

export async function resolveTdsSlabs(entityId: string, financialYear: string, regime: 'OLD' | 'NEW') {
  const setting = await prisma.complianceSetting.findUnique({ where: { entityId } });
  if (!setting?.tdsEnabled) return [];

  return prisma.tdsSlab.findMany({
    where: { entityId, financialYear, regime },
    orderBy: { fromAmount: 'asc' },
  });
}

/**
 * Two gates decide whether an employee contributes: the entity switch and the
 * employee override. NULL on the employee means "inherit the entity".
 */
export function isPfApplicable(entityEnabled: boolean, employeeOverride: boolean | null) {
  return entityEnabled && (employeeOverride ?? true);
}

export function isEsiApplicable(
  entityEnabled: boolean,
  employeeOverride: boolean | null,
  grossWage: number,
  wageCeiling: number,
) {
  if (!entityEnabled) return false;
  if (employeeOverride === false) return false;
  if (employeeOverride === true) return true;
  return grossWage <= wageCeiling;
}
