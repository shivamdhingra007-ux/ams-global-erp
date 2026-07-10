import { prisma } from '@/lib/db/prisma';
import type { StatutoryKind } from '@prisma/client';

export type AlertTone = 'critical' | 'warning' | 'info';

export interface ComplianceAlert {
  kind: StatutoryKind | 'HOLIDAY';
  entityId: string;
  entityName: string;
  label: string;
  dueDate: Date;
  daysRemaining: number;
  tone: AlertTone;
}

/**
 * Alerts are derived, never stored. Each entity declares which statutes apply
 * (ComplianceSetting) and when they fall due (StatutoryDueDate). If an entity
 * has PF disabled, no PF alert is ever produced for it — that is the whole
 * point of the entity-wise toggle.
 */
export async function buildComplianceAlerts(entityIds: string[]): Promise<ComplianceAlert[]> {
  const entities = await prisma.entity.findMany({
    where: { id: { in: entityIds }, isActive: true },
    select: {
      id: true,
      brandName: true,
      complianceSetting: true,
      statutoryDueDates: { where: { isActive: true } },
      holidays: {
        where: { date: { gte: new Date() } },
        orderBy: { date: 'asc' },
        take: 1,
      },
    },
  });

  const alerts: ComplianceAlert[] = [];
  const today = startOfDay(new Date());

  for (const entity of entities) {
    const cs = entity.complianceSetting;
    if (!cs) continue;

    const enabled: Record<string, boolean> = {
      PF: cs.pfEnabled,
      ESI: cs.esiEnabled,
      TDS: cs.tdsEnabled,
      PT: cs.ptEnabled,
      LWF: cs.lwfEnabled,
      GRATUITY: cs.gratuityEnabled,
      BONUS: cs.bonusEnabled,
    };

    for (const due of entity.statutoryDueDates) {
      if (!enabled[due.kind]) continue;

      const dueDate = nextDueDate(today, due.dueDayOfMonth, due.monthOffset);
      const daysRemaining = daysBetween(today, dueDate);
      if (daysRemaining > cs.alertLeadDays) continue;

      alerts.push({
        kind: due.kind,
        entityId: entity.id,
        entityName: entity.brandName,
        label: due.label,
        dueDate,
        daysRemaining,
        tone: daysRemaining < 0 ? 'critical' : daysRemaining <= 2 ? 'critical' : 'warning',
      });
    }

    const holiday = entity.holidays[0];
    if (holiday && daysBetween(today, holiday.date) <= 14) {
      alerts.push({
        kind: 'HOLIDAY',
        entityId: entity.id,
        entityName: entity.brandName,
        label: holiday.name,
        dueDate: holiday.date,
        daysRemaining: daysBetween(today, holiday.date),
        tone: 'info',
      });
    }
  }

  return alerts.sort((a, b) => a.daysRemaining - b.daysRemaining);
}

/**
 * PF for May payroll is due in June. monthOffset=1 means "the month after the
 * payroll month". If that day has already passed this month we roll forward,
 * so an overdue item shows as negative daysRemaining rather than disappearing.
 */
function nextDueDate(today: Date, dayOfMonth: number, monthOffset: number): Date {
  const candidate = new Date(today.getFullYear(), today.getMonth(), dayOfMonth);
  if (candidate >= addDays(today, -7)) return candidate;
  return new Date(today.getFullYear(), today.getMonth() + monthOffset, dayOfMonth);
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000);
const daysBetween = (a: Date, b: Date) =>
  Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / 86_400_000);
