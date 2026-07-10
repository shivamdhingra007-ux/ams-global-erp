'use client';

import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { num } from '@/lib/format';

const PALETTE = ['#e0b23c', '#34c77b', '#8b5cf6', '#4a8ef0', '#f97316', '#6b7280'];

export function DepartmentDonut({
  data, total,
}: {
  data: { department: string; count: number; pct: number }[];
  total: number;
}) {
  if (total === 0) {
    return (
      <EmptyChart
        title="Employees by department"
        message="No active employees yet. Add your first employee to see this split."
      />
    );
  }

  return (
    <section className="rounded-xl border border-ink-700 bg-ink-850 p-5">
      <h2 className="text-[14px] font-semibold">Employees by department</h2>

      <div className="mt-4 flex flex-col items-center gap-6 sm:flex-row">
        <div className="relative h-[190px] w-[190px] shrink-0">
          <ResponsiveContainer>
            <PieChart>
              <Pie
                data={data}
                dataKey="count"
                innerRadius={62}
                outerRadius={92}
                paddingAngle={2}
                stroke="none"
                isAnimationActive={false}
              >
                {data.map((_, i) => (
                  <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
            <div>
              <p className="tabular font-display text-[22px] font-semibold leading-none">{num(total)}</p>
              <p className="text-[11px] text-muted">Total</p>
            </div>
          </div>
        </div>

        <ul className="w-full space-y-2.5">
          {data.map((d, i) => (
            <li key={d.department} className="flex items-center gap-2.5 text-[12px]">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ background: PALETTE[i % PALETTE.length] }}
              />
              <span className="flex-1 truncate">{d.department}</span>
              <span className="tabular text-muted">{d.pct}%</span>
              <span className="tabular w-12 text-right text-muted">({num(d.count)})</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function EmptyChart({ title, message }: { title: string; message: string }) {
  return (
    <section className="rounded-xl border border-ink-700 bg-ink-850 p-5">
      <h2 className="text-[14px] font-semibold">{title}</h2>
      <div className="mt-6 grid h-[190px] place-items-center rounded-lg border border-dashed border-ink-700 px-6">
        <p className="max-w-[240px] text-center text-[12px] text-muted">{message}</p>
      </div>
    </section>
  );
}
