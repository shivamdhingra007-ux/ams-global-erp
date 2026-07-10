'use client';

import { useRouter } from 'next/navigation';
import { Bell, HelpCircle, Mail, Menu, Search } from 'lucide-react';
import { EntitySwitcher, type EntityOption } from './EntitySwitcher';

interface Props {
  user: { fullName: string; avatarUrl: string | null };
  roleLabel: string;
  entities: EntityOption[];
  activeEntityId: string;
  unreadNotifications?: number;
  unreadMessages?: number;
}

export function Topbar({
  user, roleLabel, entities, activeEntityId,
  unreadNotifications = 0, unreadMessages = 0,
}: Props) {
  const router = useRouter();

  async function signOut() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  }

  return (
    <header className="flex h-16 shrink-0 items-center gap-4 border-b border-ink-700 bg-ink-900 px-4 lg:px-6">
      <button className="lg:hidden text-muted hover:text-fg" aria-label="Open menu">
        <Menu size={20} />
      </button>

      <label className="relative hidden flex-1 max-w-md md:block">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input
          type="search"
          placeholder="Search anything…"
          className="h-10 w-full rounded-lg border border-ink-700 bg-ink-850 pl-9 pr-16 text-[13px] placeholder:text-muted focus:border-gold-600"
        />
        <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-ink-700 px-1.5 py-0.5 text-[10px] text-muted">
          Ctrl K
        </kbd>
      </label>

      <div className="flex-1 md:flex-none">
        <EntitySwitcher entities={entities} activeEntityId={activeEntityId} />
      </div>

      <div className="ml-auto flex items-center gap-1">
        <IconButton icon={Bell} count={unreadNotifications} label="Notifications" />
        <IconButton icon={Mail} count={unreadMessages} label="Messages" />
        <IconButton icon={HelpCircle} label="Help" />

        <div className="mx-2 h-7 w-px bg-ink-700" />

        <button onClick={signOut} className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-ink-800">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-gold-950 text-[12px] font-semibold text-gold-400">
            {initials(user.fullName)}
          </span>
          <span className="hidden text-left leading-tight sm:block">
            <span className="block text-[13px] font-medium">Hi, {user.fullName.split(' ')[0]}</span>
            <span className="block text-[11px] text-muted">{roleLabel}</span>
          </span>
        </button>
      </div>
    </header>
  );
}

function IconButton({
  icon: Icon, count = 0, label,
}: { icon: React.ElementType; count?: number; label: string }) {
  return (
    <button aria-label={label} className="relative rounded-lg p-2.5 text-muted hover:bg-ink-800 hover:text-fg">
      <Icon size={18} strokeWidth={1.9} />
      {count > 0 && (
        <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[9px] font-bold text-white">
          {count > 9 ? '9+' : count}
        </span>
      )}
    </button>
  );
}

const initials = (name: string) =>
  name.split(' ').slice(0, 2).map((n) => n[0]).join('').toUpperCase();
