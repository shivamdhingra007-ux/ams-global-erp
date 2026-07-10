'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2, Lock, Mail } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const next = useSearchParams().get('next') ?? '/dashboard';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);

    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setError(body?.error?.message ?? 'Could not sign you in. Try again.');
      setBusy(false);
      return;
    }
    router.push(next);
    router.refresh();
  }

  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <p className="font-display text-[30px] font-bold leading-none text-gold-500">AMS</p>
          <p className="mt-1.5 text-[10px] font-medium uppercase tracking-[0.3em] text-muted">
            Global ERP
          </p>
        </div>

        <form
          onSubmit={submit}
          className="rounded-xl border border-ink-700 bg-ink-850 p-6"
          noValidate
        >
          <h1 className="font-display text-[19px] font-semibold">Sign in</h1>
          <p className="mt-1 text-[12px] text-muted">Use your work email address.</p>

          <label className="mt-6 block">
            <span className="text-[12px] font-medium text-muted">Email</span>
            <span className="relative mt-1.5 block">
              <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 w-full rounded-lg border border-ink-700 bg-ink-900 pl-9 pr-3 text-[13px] focus:border-gold-600"
              />
            </span>
          </label>

          <label className="mt-4 block">
            <span className="text-[12px] font-medium text-muted">Password</span>
            <span className="relative mt-1.5 block">
              <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11 w-full rounded-lg border border-ink-700 bg-ink-900 pl-9 pr-3 text-[13px] focus:border-gold-600"
              />
            </span>
          </label>

          {error && (
            <p role="alert" className="mt-4 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2.5 text-[12px] text-danger">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="mt-6 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-gold-500 text-[13px] font-semibold text-ink-950 hover:bg-gold-400 disabled:opacity-60"
          >
            {busy && <Loader2 size={15} className="animate-spin" />}
            {busy ? 'Signing in' : 'Sign in'}
          </button>

          <a href="/forgot-password" className="mt-4 block text-center text-[12px] text-muted hover:text-gold-500">
            Forgot your password?
          </a>
        </form>
      </div>
    </main>
  );
}
