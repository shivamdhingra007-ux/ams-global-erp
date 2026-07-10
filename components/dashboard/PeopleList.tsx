import Link from 'next/link';
import { shortDate } from '@/lib/format';

interface Person {
  id: string;
  name: string;
  subtitle: string;
  meta: string;
}

export function PeopleList({
  title, href, people, emptyMessage,
}: {
  title: string;
  href: string;
  people: Person[];
  emptyMessage: string;
}) {
  return (
    <section className="rounded-xl border border-ink-700 bg-ink-850 p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-[14px] font-semibold">{title}</h2>
        {people.length > 0 && (
          <Link href={href} className="text-[11px] font-medium text-gold-500 hover:underline">
            View all
          </Link>
        )}
      </div>

      {people.length === 0 ? (
        <p className="mt-6 text-[12px] text-muted">{emptyMessage}</p>
      ) : (
        <ul className="mt-4 space-y-3.5">
          {people.map((p) => (
            <li key={p.id} className="flex items-center gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink-800 text-[11px] font-semibold text-muted">
                {p.name.split(' ').slice(0, 2).map((n) => n[0]).join('')}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium">{p.name}</span>
                <span className="block truncate text-[11px] text-muted">{p.subtitle}</span>
              </span>
              <span className="tabular shrink-0 text-[11px] text-muted">{p.meta}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export const joinerMeta = (d: Date | string) => shortDate(d);
