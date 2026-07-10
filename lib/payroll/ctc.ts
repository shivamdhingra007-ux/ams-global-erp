import type { EsiConfig, PayrollSetting, PfConfig } from '@prisma/client';
import { sum, toRupees, type Paise } from './money';
import type { Breakup } from './structure';
import { computeEsi, computePf, statuteApplies, type EsiResult, type PfResult } from './statutory';

export interface CtcInput {
  breakup: Breakup;
  payrollSetting: Pick<
    PayrollSetting,
    'includeEdliInCtc' | 'includeAdminChargeInCtc' | 'includeGratuityInCtc'
  >;
  pf: { config: PfConfig; entityEnabled: boolean; employeeOverride: boolean | null } | null;
  esi: {
    config: EsiConfig;
    entityEnabled: boolean;
    employeeOverride: boolean | null;
    /** Gross the employee was on when the current ESI period opened. */
    wageAtPeriodStart: Paise;
  } | null;
}

export interface CtcResult {
  grossMonthly: Paise;
  /** What leaves the company per month for this employee. */
  ctcMonthly: Paise;
  ctcAnnual: Paise;
  /** Gross less employee-side statutory deductions. Before income tax. */
  takeHomeMonthly: Paise;
  employerCost: {
    pfEmployer: Paise;
    edli: Paise;
    adminCharge: Paise;
    esiEmployer: Paise;
  };
  employeeDeductions: {
    pf: Paise;
    esi: Paise;
  };
  pf: PfResult | null;
  esi: EsiResult | null;
  notes: string[];
}

/**
 * Assemble CTC from a breakup plus whichever statutes are switched on.
 *
 * Deliberately does not include income tax. TDS depends on regime election,
 * declared investments, and prior-employer income — none of which belong in
 * an offer-stage CTC number. Anything labelled "take home" here is pre-tax
 * and is labelled as such wherever it surfaces in the UI.
 */
export function computeCtc(input: CtcInput): CtcResult {
  const { breakup, payrollSetting } = input;
  const notes: string[] = [];

  let pfResult: PfResult | null = null;
  if (input.pf && statuteApplies(input.pf.entityEnabled, input.pf.employeeOverride)) {
    pfResult = computePf(input.pf.config, breakup.pfBase);
  }

  let esiResult: EsiResult | null = null;
  if (input.esi && statuteApplies(input.esi.entityEnabled, input.esi.employeeOverride)) {
    esiResult = computeEsi(input.esi.config, breakup.esiBase, input.esi.wageAtPeriodStart);
    if (esiResult.applicable && breakup.esiBase > Math.round(Number(input.esi.config.wageCeiling) * 100)) {
      notes.push(
        'ESI continues this month because the employee was covered when the contribution period opened, even though current wages exceed the ceiling.',
      );
    }
  }

  const pfEmployer = pfResult?.employerTotal ?? 0;
  const edli = pfResult?.edli ?? 0;
  const adminCharge = pfResult?.adminCharge ?? 0;
  const esiEmployer = esiResult?.employer ?? 0;

  const ctcAdditions = sum([
    pfEmployer,
    esiEmployer,
    payrollSetting.includeEdliInCtc ? edli : 0,
    payrollSetting.includeAdminChargeInCtc ? adminCharge : 0,
  ]);

  if (!payrollSetting.includeEdliInCtc && edli > 0) {
    notes.push(
      `EDLI of ₹${toRupees(edli).toFixed(2)}/month is payable by the entity but excluded from the employee's CTC by policy.`,
    );
  }
  if (!payrollSetting.includeAdminChargeInCtc && adminCharge > 0) {
    notes.push(
      `PF admin charge of ₹${toRupees(adminCharge).toFixed(2)}/month is payable by the entity but excluded from CTC by policy.`,
    );
  }

  const ctcMonthly = breakup.gross + ctcAdditions;
  const employeeDeductions = { pf: pfResult?.employee ?? 0, esi: esiResult?.employee ?? 0 };

  return {
    grossMonthly: breakup.gross,
    ctcMonthly,
    ctcAnnual: ctcMonthly * 12,
    takeHomeMonthly: breakup.gross - employeeDeductions.pf - employeeDeductions.esi,
    employerCost: { pfEmployer, edli, adminCharge, esiEmployer },
    employeeDeductions,
    pf: pfResult,
    esi: esiResult,
    notes,
  };
}
