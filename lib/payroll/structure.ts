import type {
  ComponentCalcType,
  ComponentType,
  SalaryStructure,
  SalaryStructureComponent,
} from '@prisma/client';
import { max, min, pct, round, sum, type Paise, type RoundingMode } from './money';

export interface ResolvedComponent {
  code: string;
  name: string;
  type: ComponentType;
  amount: Paise;
  isTaxable: boolean;
  partOfPfBase: boolean;
  partOfEsiBase: boolean;
  proRateOnLop: boolean;
}

export interface Breakup {
  structureCode: string;
  gross: Paise;
  components: ResolvedComponent[];
  /** Sum of components flagged into the PF wage base (usually Basic + DA). */
  pfBase: Paise;
  /** Sum of components flagged into the ESI wage base (usually full gross). */
  esiBase: Paise;
}

/**
 * Turn a driver amount into a component breakup.
 *
 * BASIC must be computed before anything that is a percentage of it, and
 * BALANCE must be computed last. `displayOrder` controls presentation, not
 * evaluation order — relying on it would let a bad ordering silently produce
 * an HRA of zero.
 */
export function computeBreakup(
  structure: SalaryStructure & { components: SalaryStructureComponent[] },
  driverMonthly: Paise,
): Breakup {
  const earnings = structure.components.filter((c) => c.type === 'EARNING');
  const resolved = new Map<string, Paise>();

  const evaluate = (c: SalaryStructureComponent): Paise => {
    let amount: Paise;
    switch (c.calcType as ComponentCalcType) {
      case 'FLAT':
        amount = c.value ? Math.round(Number(c.value) * 100) : 0;
        break;
      case 'PCT_OF_GROSS':
      case 'PCT_OF_CTC':
        amount = pct(driverMonthly, c.value ?? 0);
        break;
      case 'PCT_OF_BASIC': {
        const basic = resolved.get('BASIC');
        if (basic === undefined) {
          throw new Error(`Component ${c.code} depends on BASIC, which is not defined in structure ${structure.code}.`);
        }
        amount = pct(basic, c.value ?? 0);
        break;
      }
      case 'BALANCE':
        amount = max(0, driverMonthly - sum([...resolved.values()]));
        break;
    }
    if (c.capAmount) amount = min(amount, Math.round(Number(c.capAmount) * 100));
    return round(amount, c.rounding as RoundingMode);
  };

  const order: SalaryStructureComponent[] = [
    ...earnings.filter((c) => c.code === 'BASIC'),
    ...earnings.filter((c) => c.code !== 'BASIC' && c.calcType !== 'BALANCE'),
    ...earnings.filter((c) => c.calcType === 'BALANCE'),
  ];

  for (const c of order) resolved.set(c.code, evaluate(c));

  const components: ResolvedComponent[] = order.map((c) => ({
    code: c.code,
    name: c.name,
    type: c.type,
    amount: resolved.get(c.code)!,
    isTaxable: c.isTaxable,
    partOfPfBase: c.partOfPfBase,
    partOfEsiBase: c.partOfEsiBase,
    proRateOnLop: c.proRateOnLop,
  }));

  const gross = sum(components.map((c) => c.amount));

  // A rounded BALANCE plus rounded siblings can miss the driver by a rupee.
  // Absorb the drift into BALANCE rather than shipping a gross that does not
  // equal the number on the employee's offer letter.
  const balance = components.find((c) => {
    const src = order.find((o) => o.code === c.code);
    return src?.calcType === 'BALANCE';
  });
  if (balance && gross !== driverMonthly) {
    balance.amount += driverMonthly - gross;
  }

  const finalGross = sum(components.map((c) => c.amount));

  return {
    structureCode: structure.code,
    gross: finalGross,
    components,
    pfBase: sum(components.filter((c) => c.partOfPfBase).map((c) => c.amount)),
    esiBase: sum(components.filter((c) => c.partOfEsiBase).map((c) => c.amount)),
  };
}
