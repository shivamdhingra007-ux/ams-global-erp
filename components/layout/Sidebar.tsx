'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import * as Icons from 'lucide-react';
import { visibleNavigation } from '@/lib/navigation';
import { cn } from '@/lib/cn';

interface Props {
  permissions: string[];
  isSuperAdmin: boolean;
}

export function Sidebar({ permissions, isSuperAdmin }: Props) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const sections = visibleNavigation(permissions, isSuperAdmin);

  return (
    <aside
      className={cn(
        'hidden lg:flex flex-col shrink-0 border-r border-ink-700 bg-ink-900 transition-[width] duration-200',
        collapsed ? 'w-[76px]' : 'w-[248px]',
      )}
    >
      <div className="flex h-16 items-center gap-3 px-5 border-b border-ink-700">
        <span className="font-display text-[22px] font-bold leading-none tracking-tight text-gold-500">
          AMS
        </span>
        {!collapsed && (
          <span className="text-[10px] font-medium uppercase tracking-[0.22em] text-muted">
            Global ERP
          </span>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        {sections.map((section) => (
          <div key={section.heading ?? 'root'} className="mb-5">
            {section.heading && !collapsed && (
              <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted/70">
                {section.heading}
              </p>
            )}
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = (Icons[item.icon as keyof typeof Icons] ?? Icons.Circle) as Icons.LucideIcon;
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      title={collapsed ? item.label : undefined}
                      className={cn(
                        'group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-colors',
                        active
                          ? 'bg-gold-950 text-gold-400'
                          : 'text-muted hover:bg-ink-800 hover:text-fg',
                      )}
                    >
                      {active && (
                        <span className="absolute inset-y-1.5 left-0 w-[3px] rounded-r bg-gold-500" />
                      )}
                      <Icon size={17} strokeWidth={1.9} className="shrink-0" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <button
        onClick={() => setCollapsed((c) => !c)}
        className="flex items-center gap-3 border-t border-ink-700 px-5 py-4 text-[11px] font-semibold uppercase tracking-wider text-muted hover:text-fg"
      >
        <Icons.ChevronsLeft
          size={16}
          className={cn('transition-transform', collapsed && 'rotate-180')}
        />
        {!collapsed && 'Collapse'}
      </button>
    </aside>
  );
}
