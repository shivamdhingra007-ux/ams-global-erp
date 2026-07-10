/** Indian numbering: 4.82 Cr, 12.5 L, 45,600 */
export function inr(amount: number | null | undefined, opts: { compact?: boolean } = {}): string {
  if (amount == null) return '—';
  if (opts.compact) {
    if (Math.abs(amount) >= 1e7) return `₹ ${(amount / 1e7).toFixed(2)} Cr`;
    if (Math.abs(amount) >= 1e5) return `₹ ${(amount / 1e5).toFixed(2)} L`;
  }
  return `₹ ${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(amount)}`;
}

export const num = (n: number) => new Intl.NumberFormat('en-IN').format(n);

export const shortDate = (d: Date | string) =>
  new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
