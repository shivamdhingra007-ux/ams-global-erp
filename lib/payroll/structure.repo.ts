import type { SalaryStructure, SalaryStructureComponent } from '@prisma/client';
import { prisma } from '@/lib/db/prisma';

/**
 * Pick the structure that governs an employee on a given date.
 *
 * `appliesTo` is an array of employment types. A structure with an empty
 * array applies to nobody; the entity default catches the remainder.
 */
export async function resolveStructure(
  entityId: string,
  employmentType: string,
  asOf: Date,
): Promise<(SalaryStructure & { components: SalaryStructureComponent[] }) | null> {
  const candidates = await prisma.salaryStructure.findMany({
    where: {
      entityId,
      effectiveFrom: { lte: asOf },
      OR: [{ effectiveTo: null }, { effectiveTo: { gte: asOf } }],
    },
    include: { components: { where: { isActive: true }, orderBy: { displayOrder: 'asc' } } },
    orderBy: { effectiveFrom: 'desc' },
  });

  const specific = candidates.find((s) => s.appliesTo.includes(employmentType as never));
  return specific ?? candidates.find((s) => s.isDefault) ?? null;
}
