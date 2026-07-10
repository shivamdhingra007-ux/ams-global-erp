import * as Icons from 'lucide-react';
import { cn } from '@/lib/cn';

type Tone = 'gold' | 'success' | 'info' | 'violet' | 'danger';

const TONES: Record<Tone, string> = {
  gold: 'bg-gold-950 text-gold-400',
  success: 'bg-success/10 text-success',
  info: 'bg-info/10 text-info',
  violet: 'bg-violet-500/10 text-violet-400',
  danger: 'bg-danger/10 text-danger',
};

export interface StatCardProps {
  label: string;
  value: string;
  icon: keyof typeof Icons;
  tone?: Tone;
  /** Small line under the value: a delta, a period, or a link label. */
  footnote?: string;
  trend?: 'up' | 'down' | null;
  href?: string;
}

export function StatCard({ label, value, icon, tone = 'gold', footnote, trend }: StatCardProps) {
  const Icon = Icons[icon] as Icons.LucideIcon;

  return (
    <div className="rounded-xl border border-ink-700 bg-ink-850 p-5 transition-colors hover:border-ink-700/60 hover:bg-ink-800">
      <div className="flex items-start gap-4">
        <span className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-xl', TONES[tone])}>
          <Icon size={20} strokeWidth={1.9} />
        </span>
        <div className="min-w-0">
          <p className="text-[12px] font-medium text-muted">{label}</p>
          <p className="tabular mt-1 font-display text-[26px] font-semibold leading-none">{value}</p>
          {footnote && (
            <p
              className={cn(
                'mt-2 flex items-center gap-1 text-[11px]',
                trend === 'up' && 'text-success',
                trend === 'down' && 'text-danger',
                !trend && 'text-muted',
              )}
            >
              {trend === 'up' && <Icons.ArrowUp size={11} />}
              {trend === 'down' && <Icons.ArrowDown size={11} />}
              {footnote}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
