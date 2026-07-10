'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, Check, ChevronDown, Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface EntityOption {
  id: string;
  code: string;
  brandName: string;
  legalName: string;
}

/**
 * Switching entity is a server round-trip, not a client filter. The API re-mints
 * the token with the role held in the target entity, then we refresh so every
 * server component re-reads the new scope. Optimistic UI would be a lie here:
 * the user's permissions genuinely change.
 */
export function EntitySwitcher({
  entities,
  activeEntityId,
}: {
  entities: EntityOption[];
  activeEntityId: string;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const active = entities.find((e) => e.id === activeEntityId);

  async function switchTo(entityId: string) {
    if (entityId === activeEntityId) return setOpen(false);
    setError(null);

    const res = await fetch('/api/entities/switch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entityId }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setError(body?.error?.message ?? 'Could not switch company.');
      return;
    }

    setOpen(false);
    startTransition(() => {
      router.refresh();
      router.push('/dashboard');
    });
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        disabled={pending}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex h-10 w-full min-w-[240px] items-center gap-2.5 rounded-lg border border-ink-700 bg-ink-850 px-3 text-left text-[13px] hover:border-ink-700/80 hover:bg-ink-800 disabled:opacity-60"
      >
        {pending ? (
          <Loader2 size={15} className="animate-spin text-gold-500" />
        ) : (
          <Building2 size={15} className="shrink-0 text-gold-500" />
        )}
        <span className="flex-1 truncate font-medium">{active?.legalName ?? 'Select company'}</span>
        <ChevronDown size={15} className="shrink-0 text-muted" />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <ul
            role="listbox"
            className="absolute z-20 mt-1.5 w-full overflow-hidden rounded-lg border border-ink-700 bg-ink-850 py-1 shadow-2xl shadow-black/60"
          >
            {entities.map((e) => (
              <li key={e.id}>
                <button
                  role="option"
                  aria-selected={e.id === activeEntityId}
                  onClick={() => switchTo(e.id)}
                  className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-[13px] hover:bg-ink-800"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-ink-800 text-[10px] font-bold text-gold-500">
                    {e.code}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{e.brandName}</span>
                    <span className="block truncate text-[11px] text-muted">{e.legalName}</span>
                  </span>
                  {e.id === activeEntityId && <Check size={15} className="text-gold-500" />}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {error && (
        <p role="alert" className="absolute mt-1 text-[11px] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
