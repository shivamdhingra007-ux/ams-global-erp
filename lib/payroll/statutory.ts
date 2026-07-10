import type { EsiConfig, PfConfig } from '@prisma/client';
import { max, min, pct, round, type Paise, type RoundingMode } from './money';

export interface PfResult {
  /** Wage the contribution was actually computed on, after ceiling. */
  contributionWage: Paise;
  employee: Paise;
  /** Employer's 12% split into pension and provident fund halves. */
  employerEps: Paise;
  employerEpf: Paise;
  employerTotal: Paise;
  /** Employer-only statutory add-ons. Not deducted from the employee. */
  edli: Paise;
  adminCharge: Paise;
}

/**
 * Employer PF is not a single 12% line.
 *
 * The uploaded sheet models employer PF as `MIN(basic*12%, 1800)` and stops
 * there. In reality that 12% is carved: 8.33% goes to the Pension Scheme
 * (EPS), always capped at the ₹15,000 wage ceiling regardless of whether PF
 * itself is uncapped, and the remainder goes to EPF. On top of the 12% the
 * employer separately owes EDLI and administrative charges.
 *
 * For a ₹8,000 PF wage the sheet says the employer pays ₹960. The employer
 * actually remits ₹960 + ₹40 EDLI + ₹40 admin = ₹1,040.
 *
 * PF admin charges also carry a monthly minimum that applies per
 * establishment, not per employee, so it cannot be modelled here. Whoever
 * builds the ECR challan screen must floor the establishment total.
 */
export function computePf(cfg: PfConfig, pfWage: Paise): PfResult {
  const ceiling = Math.round(Number(cfg.wageCeiling) * 100);

  const contributionWage = cfg.capAtCeiling ? min(pfWage, ceiling) : pfWage;
  const epsWage = cfg.capEpsAtCeiling ? min(pfWage, ceiling) : contributionWage;
  const r = cfg.rounding as RoundingMode;

  const employee = round(pct(contributionWage, cfg.employeeRatePct), r);
  const employerTotal = round(pct(contributionWage, cfg.employerRatePct), r);

  // EPS is bounded by both its own rate and the employer's total share; the
  // EPF half is whatever the employer share has left. Deriving EPF by
  // subtraction (not by its own percentage) guarantees the two halves sum
  // back to the remitted employer contribution after rounding.
  const employerEps = min(round(pct(epsWage, cfg.epsRatePct), r), employerTotal);
  const employerEpf = employerTotal - employerEps;

  const edli = round(pct(min(pfWage, ceiling), cfg.edliRatePct), r);
  const adminCharge = round(pct(min(pfWage, ceiling), cfg.adminChargePct), r);

  return { contributionWage, employee, employerEps, employerEpf, employerTotal, edli, adminCharge };
}

export interface EsiResult {
  applicable: boolean;
  contributionWage: Paise;
  employee: Paise;
  employer: Paise;
}

/**
 * ESI eligibility is sticky within a contribution period.
 *
 * A naive `IF(gross <= 21000, ...)` re-tests the ceiling every month. The Act
 * does not work that way: contribution periods run April–September and
 * October–March, and an employee who is covered on the first day of a period
 * keeps contributing until that period ends, even if a mid-year raise pushes
 * them past ₹21,000. Re-testing monthly under-remits and shows up as a
 * shortfall notice from the ESIC branch office, with interest.
 *
 * `wageAtPeriodStart` is the gross the employee was on when the current
 * period opened — for a mid-period joiner, their joining gross.
 */
export function computeEsi(
  cfg: EsiConfig,
  esiWage: Paise,
  wageAtPeriodStart: Paise,
): EsiResult {
  const ceiling = Math.round(Number(cfg.wageCeiling) * 100);
  const applicable = wageAtPeriodStart <= ceiling;

  if (!applicable) {
    return { applicable: false, contributionWage: 0, employee: 0, employer: 0 };
  }

  // Once covered, contribution is on actual wages, not the capped wage.
  const r = cfg.rounding as RoundingMode; // statutorily CEIL_RUPEE
  return {
    applicable: true,
    contributionWage: esiWage,
    employee: round(pct(esiWage, cfg.employeeRatePct), r),
    employer: round(pct(esiWage, cfg.employerRatePct), r),
  };
}

/**
 * The contribution period a date falls in, and when that period opened.
 * Used to look up `wageAtPeriodStart` from salary history.
 */
export function esiPeriodStart(cfg: EsiConfig, d: Date): Date {
  const m = d.getUTCMonth() + 1;
  const y = d.getUTCFullYear();
  const p1 = cfg.contributionPeriod1Start; // 4
  const p2 = cfg.contributionPeriod2Start; // 10

  if (m >= p1 && m < p2) return new Date(Date.UTC(y, p1 - 1, 1));
  if (m >= p2) return new Date(Date.UTC(y, p2 - 1, 1));
  return new Date(Date.UTC(y - 1, p2 - 1, 1)); // Jan–Mar belongs to last Oct
}

/** Two-gate applicability, re-stated here so callers cannot forget a gate. */
export function statuteApplies(
  entityEnabled: boolean,
  employeeOverride: boolean | null,
): boolean {
  return employeeOverride ?? entityEnabled;
}

export const _internal = { max };
