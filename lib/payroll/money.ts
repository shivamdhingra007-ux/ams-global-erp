import type { Decimal } from '@prisma/client/runtime/library';

export type RoundingMode = 'NONE' | 'NEAREST_RUPEE' | 'CEIL_RUPEE' | 'FLOOR_RUPEE';

/**
 * All payroll arithmetic runs in paise as integers.
 *
 * Floating point is not acceptable here. The uploaded CTC sheet has
 * `=E2*70%` returning 7699.9999999999991 for a ₹11,000 gross. That error is
 * invisible in Excel and fatal in a PF return, where the sum of twelve
 * monthly contributions must reconcile to the rupee against the ECR filing.
 */
export type Paise = number;

export function toPaise(v: Decimal | number | string): Paise {
  const s = typeof v === 'object' ? v.toString() : String(v);
  const neg = s.startsWith('-');
  const [whole, frac = ''] = (neg ? s.slice(1) : s).split('.');
  const p = Number(whole) * 100 + Number((frac + '00').slice(0, 2));
  // Third decimal onward rounds the paise, half away from zero.
  const carry = Number(frac[2] ?? '0') >= 5 ? 1 : 0;
  return (neg ? -1 : 1) * (p + carry);
}

export function toRupees(p: Paise): number {
  return p / 100;
}

/** Percentage of a paise amount, kept in paise, half-up at the paise level. */
export function pct(base: Paise, percent: Decimal | number): Paise {
  const bp = toPaise(percent) * base; // percent scaled by 100 → basis-point-ish
  // bp is (percent*100) * paise; divide by 100 (pct) * 100 (scale) = 10_000
  return Math.round(bp / 10_000);
}

export function round(p: Paise, mode: RoundingMode): Paise {
  switch (mode) {
    case 'NONE':
      return p;
    case 'NEAREST_RUPEE':
      return Math.round(p / 100) * 100;
    case 'CEIL_RUPEE':
      return Math.ceil(p / 100) * 100;
    case 'FLOOR_RUPEE':
      return Math.floor(p / 100) * 100;
  }
}

export const min = (a: Paise, b: Paise) => (a < b ? a : b);
export const max = (a: Paise, b: Paise) => (a > b ? a : b);
export const sum = (xs: Paise[]) => xs.reduce((a, b) => a + b, 0);
