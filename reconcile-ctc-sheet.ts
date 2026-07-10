/**
 * Reconciles the payroll engine against CTC_Calculator_PF.xlsx.
 *
 * Run: npx tsx scripts/reconcile-ctc-sheet.ts
 *
 * Every row the engine disagrees with is a decision someone has to make,
 * not a bug to paper over. Differences are printed with the reason.
 */
import { toPaise, toRupees } from '../src/lib/payroll/money';
import { computeBreakup } from '../src/lib/payroll/structure';
import { computeCtc } from '../src/lib/payroll/ctc';

const r = (p: number) => `₹${toRupees(p).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;

const PF: any = {
  employeeRatePct: 12, employerRatePct: 12, epsRatePct: 8.33,
  edliRatePct: 0.5, adminChargePct: 0.5,
  wageCeiling: 15000, capAtCeiling: true, capEpsAtCeiling: true,
  rounding: 'NEAREST_RUPEE',
};
const ESI: any = {
  employeeRatePct: 0.75, employerRatePct: 3.25, wageCeiling: 21000,
  rounding: 'CEIL_RUPEE', contributionPeriod1Start: 4, contributionPeriod2Start: 10,
};
const SETTING = { includeEdliInCtc: false, includeAdminChargeInCtc: false, includeGratuityInCtc: false };

const comp = (o: any) => ({
  isTaxable: true, partOfPfBase: false, partOfEsiBase: true,
  proRateOnLop: true, rounding: 'NEAREST_RUPEE', isActive: true,
  type: 'EARNING', capAmount: null, ...o,
});

const FULL_TIME: any = {
  code: 'FT', name: 'Full Time', drivenBy: 'GROSS', appliesTo: ['FULL_TIME'], isDefault: true,
  components: [
    comp({ code: 'BASIC', name: 'Basic', calcType: 'PCT_OF_GROSS', value: 40, partOfPfBase: true, displayOrder: 1 }),
    comp({ code: 'SPECIAL', name: 'Special Allowance', calcType: 'BALANCE', displayOrder: 2 }),
  ],
};

const INTERN: any = {
  code: 'INT', name: 'Intern', drivenBy: 'GROSS', appliesTo: ['INTERN'], isDefault: false,
  components: [
    comp({ code: 'BASIC', name: 'Basic', calcType: 'PCT_OF_GROSS', value: 70, partOfPfBase: true, displayOrder: 1 }),
    comp({ code: 'SPECIAL', name: 'Special Allowance', calcType: 'PCT_OF_GROSS', value: 30, displayOrder: 2 }),
  ],
};

function run(label: string, structure: any, grossRupees: number, sheet: Record<string, number>) {
  const gross = toPaise(grossRupees);
  const breakup = computeBreakup(structure, gross);
  const res = computeCtc({
    breakup,
    payrollSetting: SETTING,
    pf: { config: PF, entityEnabled: true, employeeOverride: null },
    esi: { config: ESI, entityEnabled: true, employeeOverride: null, wageAtPeriodStart: gross },
  });

  console.log(`\n${'='.repeat(72)}\n${label} — gross ${r(gross)}/month\n${'='.repeat(72)}`);
  for (const c of breakup.components) console.log(`  ${c.code.padEnd(10)} ${r(c.amount)}`);
  console.log(`  ${'—'.repeat(30)}`);
  console.log(`  PF wage base            ${r(breakup.pfBase)}`);
  console.log(`  Employee PF             ${r(res.employeeDeductions.pf)}`);
  console.log(`  Employer PF (total)     ${r(res.employerCost.pfEmployer)}`);
  console.log(`     ├─ EPS  (8.33%)      ${r(res.pf?.employerEps ?? 0)}`);
  console.log(`     └─ EPF  (balance)    ${r(res.pf?.employerEpf ?? 0)}`);
  console.log(`  EDLI (0.50%)            ${r(res.employerCost.edli)}   [employer only]`);
  console.log(`  PF admin (0.50%)        ${r(res.employerCost.adminCharge)}   [employer only]`);
  console.log(`  Employee ESI            ${r(res.employeeDeductions.esi)}`);
  console.log(`  Employer ESI            ${r(res.employerCost.esiEmployer)}`);
  console.log(`  Monthly CTC             ${r(res.ctcMonthly)}`);
  console.log(`  Annual CTC              ${r(res.ctcAnnual)}`);
  console.log(`  Take home (pre-tax)     ${r(res.takeHomeMonthly)}`);

  const engine: Record<string, number> = {
    'Employee PF': res.employeeDeductions.pf,
    'Employer PF': res.employerCost.pfEmployer,
    'Employee ESI': res.employeeDeductions.esi,
    'Employer ESI': res.employerCost.esiEmployer,
    'Monthly CTC': res.ctcMonthly,
    'Annual CTC': res.ctcAnnual,
    'Take home': res.takeHomeMonthly,
  };

  console.log('\n  Against the sheet:');
  let clean = true;
  for (const [k, sheetVal] of Object.entries(sheet)) {
    const got = engine[k];
    const delta = got - toPaise(sheetVal);
    if (delta === 0) {
      console.log(`    ok    ${k.padEnd(14)} ${r(got)}`);
    } else {
      clean = false;
      const sign = delta > 0 ? '+' : '−';
      console.log(`    DIFF  ${k.padEnd(14)} sheet ${r(toPaise(sheetVal))}  engine ${r(got)}  (${sign}${r(Math.abs(delta))})`);
    }
  }
  if (clean) console.log('    (identical)');
  if (res.notes.length) {
    console.log('\n  Notes:');
    for (const n of res.notes) console.log(`    · ${n}`);
  }
  // Employer total cost, the number the sheet never shows.
  const trueCost = res.grossMonthly + res.employerCost.pfEmployer + res.employerCost.edli +
    res.employerCost.adminCharge + res.employerCost.esiEmployer;
  console.log(`\n  True monthly outflow    ${r(trueCost)}  (CTC shown to employee: ${r(res.ctcMonthly)})`);
  console.log(`  Understated by          ${r(trueCost - res.ctcMonthly)}/month, ${r((trueCost - res.ctcMonthly) * 12)}/year`);
}

run('FULL-TIME (sheet column A/B)', FULL_TIME, 20000, {
  'Employee PF': 960,
  'Employer PF': 960,
  'Employee ESI': 0,      // sheet omits ESI in this column entirely
  'Employer ESI': 0,
  'Monthly CTC': 20960,
  'Annual CTC': 251520,
  'Take home': 19040,
});

run('INTERN (sheet column D/E)', INTERN, 11000, {
  'Employee PF': 924,     // sheet: 923.9999999999999
  'Employer PF': 924,
  'Employee ESI': 83,
  'Employer ESI': 358,
  'Monthly CTC': 12282,
  'Annual CTC': 147384,
  'Take home': 9993,
});

// The case the sheet's monthly IF() gets wrong: covered at period start,
// raised past the ceiling mid-period.
console.log(`\n${'='.repeat(72)}\nESI STICKINESS — covered in April at ₹20,000, raised to ₹24,000 in July\n${'='.repeat(72)}`);
const raised = computeCtc({
  breakup: computeBreakup(FULL_TIME, toPaise(24000)),
  payrollSetting: SETTING,
  pf: { config: PF, entityEnabled: true, employeeOverride: null },
  esi: { config: ESI, entityEnabled: true, employeeOverride: null, wageAtPeriodStart: toPaise(20000) },
});
console.log(`  Sheet (IF gross<=21000)  Employee ESI ₹0.00`);
console.log(`  Engine                   Employee ESI ${r(raised.employeeDeductions.esi)}, Employer ESI ${r(raised.employerCost.esiEmployer)}`);
console.log(`  ${raised.notes[0] ?? ''}`);
