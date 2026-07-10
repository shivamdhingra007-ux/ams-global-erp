import Link from 'next/link';
import { ShieldOff } from 'lucide-react';

/**
 * Reached when a user holds a session but no role in any entity, or lands on a
 * module their role does not grant. The page is deliberately vague about what
 * exists behind the wall — telling someone "Payroll exists but you can't see
 * it" is itself a disclosure.
 */
export default function NoAccessPage() {
  return (
    <div className="grid min-h-[60vh] place-items-center px-4">
      <div className="max-w-sm text-center">
        <ShieldOff size={26} className="mx-auto text-muted" />
        <h1 className="mt-4 font-display text-[19px] font-semibold">You don&apos;t have access</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-muted">
          Your account isn&apos;t assigned to this company, or your role doesn&apos;t include this
          module. An entity admin can grant it under Roles &amp; permissions.
        </p>
        <Link
          href="/dashboard"
          className="mt-6 inline-flex h-10 items-center rounded-lg bg-ink-800 px-4 text-[13px] font-medium hover:bg-ink-700"
        >
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
