import Link from 'next/link';
import { ChevronRight, AlertCircle, CalendarCheck, Landmark, ReceiptIndianRupee } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { ComplianceAlert } from '@/lib/compliance/alerts';

const ICONS: Record<string, React.ElementType> = {
  PF: Landmark, ESI: Landmark, TDS: ReceiptIndianRupee,
  PT: ReceiptIndianRupee, LWF: Landmark, HOLIDAY: CalendarCheck,
};

const TONE_CLASS = {
  critical: 'border-danger/30 bg-danger/10 text-danger',
  warning: 'border-warning/30 bg-warning/10 text-warning',
  info: 'border-info/30 bg-info/10 text-info',
};

export function AlertStrip({ alerts }: { alerts: ComplianceAlert[] }) {
  if (alerts.length === 0) {
    return (
      <div className="rounded-xl border border-ink-700 bg-ink-850 p-5">
        <h2 className="text-[14px] font-semibold">Important alerts</h2>
        <p className="mt-3 flex items-center gap-2 text-[13px] text-muted">
          <AlertCircle size={15} />
          Nothing due in the next few days. Compliance due dates are set per company in
          <Link href="/settings/compliance" className="text-gold-500 hover:underline">Compliance settings</Link>.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-ink-700 bg-ink-850 p-5">
      <h2 className="text-[14px] font-semibold">Important alerts</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {alerts.map((a) => {
          const Icon = ICONS[a.kind] ?? AlertCircle;
          return (
            <Link
              key={`${a.entityId}-${a.kind}-${a.label}`}
              href={a.kind === 'HOLIDAY' ? '/holidays' : '/compliance'}
              className={cn(
                'group flex items-center gap-3 rounded-lg border px-4 py-3.5 transition-opacity hover:opacity-90',
                TONE_CLASS[a.tone],
              )}
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-black/25">
                <Icon size={17} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-semibold">{a.label}</span>
                <span className="block truncate text-[11px] opacity-80">
                  {a.daysRemaining < 0
                    ? `Overdue by ${Math.abs(a.daysRemaining)} days`
                    : a.daysRemaining === 0
                      ? 'Due today'
                      : `Due in ${a.daysRemaining} days`}
                  {' · '}{a.entityName}
                </span>
              </span>
              <ChevronRight size={15} className="shrink-0 opacity-60 group-hover:opacity-100" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
