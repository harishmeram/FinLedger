import { getCalculatorById } from './catalog';
import { formatCurrency } from './format';
import {
  CalculationResult,
  CalculatorDefinition,
  CurrencyCode,
  InputValues,
  SeriesPoint,
  TableRow,
} from './types';

// Palette for breakdown charts (high contrast, cohesive institutional finance tones)
const COLOR_PRIMARY = '#0F766E'; // Deep Teal-Emerald (Principal / Invested / Base)
const COLOR_SECONDARY = '#334155'; // Slate Ink (Interest / Returns / Tax)
const COLOR_TERTIARY = '#D97706'; // Amber (Fees / Extra / Annuity)
const COLOR_POSITIVE = '#059669'; // Emerald (Wealth Gain / Savings)
const COLOR_NEGATIVE = '#DC2626'; // Crimson (Loss / Cost / Erosion)

function num(inputs: InputValues, key: string): number {
  const v = inputs[key];
  if (typeof v === 'number') return v;
  if (typeof v === 'string' && v.trim() !== '') return Number(v);
  return NaN;
}

function str(inputs: InputValues, key: string, fallback: string): string {
  const v = inputs[key];
  return typeof v === 'string' && v.length > 0 ? v : fallback;
}

export function validateInputs(
  calc: CalculatorDefinition,
  inputs: InputValues
): Record<string, string> {
  const errors: Record<string, string> = {};

  for (const field of calc.fields) {
    if (field.type === 'number') {
      const val = num(inputs, field.id);
      if (Number.isNaN(val) || !Number.isFinite(val)) {
        errors[field.id] = `Enter a valid number for ${field.label}.`;
        continue;
      }
      if (field.min !== undefined && val < field.min) {
        errors[field.id] = `Minimum value is ${field.min.toLocaleString()}.`;
        continue;
      }
      if (field.max !== undefined && val > field.max) {
        errors[field.id] = `Maximum value is ${field.max.toLocaleString()}.`;
      }
    }
  }

  // Cross-field domain validations
  if (calc.id === 'car-loan') {
    const price = num(inputs, 'vehiclePrice');
    const down = num(inputs, 'downPayment');
    const trade = num(inputs, 'tradeIn');
    if (!errors.vehiclePrice && !errors.downPayment && !errors.tradeIn && down + trade >= price) {
      errors.downPayment = 'Down payment plus trade-in must be less than vehicle price.';
    }
  }

  if (calc.id === 'epf' || calc.id === 'nps') {
    const cur = num(inputs, 'currentAge');
    const ret = num(inputs, 'retirementAge');
    if (!errors.currentAge && !errors.retirementAge && ret <= cur) {
      errors.retirementAge = 'Retirement age must be greater than current age.';
    }
  }

  if (calc.id === 'fire') {
    const cur = num(inputs, 'currentAge');
    const ret = num(inputs, 'retirementAge');
    const life = num(inputs, 'lifeExpectancy');
    if (!errors.currentAge && !errors.retirementAge && ret <= cur) {
      errors.retirementAge = 'Target retirement age must be greater than current age.';
    }
    if (!errors.retirementAge && !errors.lifeExpectancy && life <= ret) {
      errors.lifeExpectancy = 'Plan-until age must be greater than retirement age.';
    }
  }

  if (calc.id === 'compound-interest') {
    const p = num(inputs, 'principal');
    const m = num(inputs, 'monthlyContribution');
    if (!errors.principal && !errors.monthlyContribution && p <= 0 && m <= 0) {
      errors.principal = 'Enter an initial principal or a monthly addition greater than 0.';
    }
  }

  return errors;
}

function standardEmi(principal: number, annualRatePct: number, months: number): number {
  if (months <= 0 || principal <= 0) return 0;
  const r = annualRatePct / 100 / 12;
  if (r === 0) return principal / months;
  const factor = Math.pow(1 + r, months);
  return (principal * r * factor) / (factor - 1);
}

interface LoanScheduleOutput {
  baseEmi: number;
  actualMonths: number;
  totalInterest: number;
  totalPaid: number;
  baseTotalInterest: number;
  series: SeriesPoint[];
  rows: TableRow[];
}

function simulateLoanAmortization(
  principal: number,
  annualRatePct: number,
  tenureMonths: number,
  extraMonthly = 0,
  annualPrepayment = 0
): LoanScheduleOutput {
  const baseEmi = standardEmi(principal, annualRatePct, tenureMonths);
  const baseTotalInterest = Math.max(0, baseEmi * tenureMonths - principal);
  const r = annualRatePct / 100 / 12;

  let balance = principal;
  let totalInterest = 0;
  let totalPaid = 0;
  let month = 0;
  const maxMonths = tenureMonths + 12;

  const series: SeriesPoint[] = [];
  const rows: TableRow[] = [];

  let yearPrincipal = 0;
  let yearInterest = 0;

  while (balance > 0.01 && month < maxMonths) {
    month += 1;
    const interest = balance * r;
    let principalPart = baseEmi + extraMonthly - interest;
    if (principalPart < 0) principalPart = 0;

    if (
      principalPart >= balance ||
      (extraMonthly === 0 && annualPrepayment === 0 && month === tenureMonths && balance - principalPart < 1)
    ) {
      principalPart = balance;
    }

    balance -= principalPart;
    totalInterest += interest;
    totalPaid += principalPart + interest;
    yearPrincipal += principalPart;
    yearInterest += interest;

    // Apply annual lump-sum prepayment at year end
    if (annualPrepayment > 0 && month % 12 === 0 && balance > 0.01) {
      const prepay = Math.min(balance, annualPrepayment);
      balance -= prepay;
      totalPaid += prepay;
      yearPrincipal += prepay;
    }

    if (month % 12 === 0 || balance <= 0.01) {
      const yearNum = Math.ceil(month / 12);
      series.push({
        label: `Yr ${yearNum}`,
        primary: Math.round(yearPrincipal),
        secondary: Math.round(yearInterest),
        total: Math.round(Math.max(0, balance)),
      });
      rows.push({
        year: `Year ${yearNum}`,
        principalPaid: Math.round(yearPrincipal),
        interestPaid: Math.round(yearInterest),
        totalPayment: Math.round(yearPrincipal + yearInterest),
        endingBalance: Math.round(Math.max(0, balance)),
      });
      yearPrincipal = 0;
      yearInterest = 0;
    }
  }

  return {
    baseEmi,
    actualMonths: month,
    totalInterest,
    totalPaid,
    baseTotalInterest,
    series,
    rows,
  };
}

function solveBondYtm(
  faceValue: number,
  couponRatePct: number,
  marketPrice: number,
  years: number,
  freq: number
): number {
  const periods = Math.round(years * freq);
  const coupon = (faceValue * (couponRatePct / 100)) / freq;

  // Closed-form exact solution for zero-coupon bonds
  if (coupon === 0 && marketPrice > 0 && faceValue > 0 && periods > 0) {
    const perPeriodYield = Math.pow(faceValue / marketPrice, 1 / periods) - 1;
    return perPeriodYield * freq * 100;
  }

  const priceAtYield = (annualY: number) => {
    const y = annualY / freq;
    let pv = 0;
    for (let t = 1; t <= periods; t++) {
      pv += coupon / Math.pow(1 + y, t);
    }
    pv += faceValue / Math.pow(1 + y, periods);
    return pv;
  };

  // Dynamically bracket the root: priceAtYield is strictly decreasing for annualY > -freq
  const minYield = -freq * (1 - 1e-6);
  let low = -0.5;
  while (low > minYield && priceAtYield(low) < marketPrice) {
    low = (low + minYield) / 2;
    if (Math.abs(low - minYield) < 1e-7) break;
  }

  let high = 2.0;
  while (high < 100000 && priceAtYield(high) > marketPrice) {
    high *= 2;
  }

  for (let i = 0; i < 120; i++) {
    const mid = (low + high) / 2;
    const p = priceAtYield(mid);
    if (Math.abs(p - marketPrice) < 1e-7 * Math.max(1, marketPrice)) return mid * 100;
    if (p > marketPrice) {
      low = mid;
    } else {
      high = mid;
    }
  }
  return ((low + high) / 2) * 100;
}

function solveIrr(cashFlows: number[]): number | null {
  const npvAt = (rate: number) =>
    cashFlows.reduce((acc, cf, t) => acc + cf / Math.pow(1 + rate, t), 0);

  let low = -0.95;
  while (low > -0.999999 && npvAt(low) < 0) {
    low = (low - 1) / 2;
  }

  let high = 5.0;
  while (high < 100000 && npvAt(high) > 0) {
    high *= 2;
  }

  const npvLow = npvAt(low);
  const npvHigh = npvAt(high);
  if (!Number.isFinite(npvLow) || !Number.isFinite(npvHigh) || npvLow * npvHigh > 0) {
    return null;
  }

  const scale = Math.max(1, Math.abs(cashFlows[0] ?? 1));
  for (let i = 0; i < 120; i++) {
    const mid = (low + high) / 2;
    const val = npvAt(mid);
    if (Math.abs(val) < 1e-7 * scale) return mid * 100;
    if (val > 0) {
      low = mid;
    } else {
      high = mid;
    }
  }
  return ((low + high) / 2) * 100;
}

function computeNewRegimeTaxFY26(grossIncome: number): {
  stdDeduction: number;
  taxableIncome: number;
  slabTax: number;
  rebate: number;
  cess: number;
  totalTax: number;
} {
  const stdDeduction = Math.min(75000, grossIncome);
  const taxableIncome = Math.max(0, grossIncome - stdDeduction);

  // FY 2025-26 Revised New Regime Slabs
  const slabs: [number, number][] = [
    [400000, 0],
    [800000, 0.05],
    [1200000, 0.1],
    [1600000, 0.15],
    [2000000, 0.2],
    [2400000, 0.25],
    [Infinity, 0.3],
  ];

  let prev = 0;
  let slabTax = 0;
  for (const [limit, rate] of slabs) {
    if (taxableIncome > prev) {
      const taxableSlice = Math.min(taxableIncome, limit) - prev;
      slabTax += taxableSlice * rate;
      prev = limit;
    } else {
      break;
    }
  }

  let rebate = 0;
  let taxAfterRebate = slabTax;
  if (taxableIncome <= 1200000) {
    rebate = slabTax;
    taxAfterRebate = 0;
  } else {
    // Section 87A Marginal relief for taxable income slightly above 12,00,000
    const excessIncome = taxableIncome - 1200000;
    if (taxAfterRebate > excessIncome) {
      rebate = taxAfterRebate - excessIncome;
      taxAfterRebate = excessIncome;
    }
  }

  const cess = taxAfterRebate * 0.04;
  return {
    stdDeduction,
    taxableIncome,
    slabTax,
    rebate,
    cess,
    totalTax: taxAfterRebate + cess,
  };
}

function computeOldRegimeTax(
  grossIncome: number,
  deduction80C: number,
  deduction80D: number,
  hraAndOther: number
): {
  stdDeduction: number;
  totalDeductions: number;
  taxableIncome: number;
  slabTax: number;
  rebate: number;
  cess: number;
  totalTax: number;
} {
  const stdDeduction = Math.min(50000, grossIncome);
  const totalDeductions =
    stdDeduction + Math.min(150000, deduction80C) + deduction80D + hraAndOther;
  const taxableIncome = Math.max(0, grossIncome - totalDeductions);

  const slabs: [number, number][] = [
    [250000, 0],
    [500000, 0.05],
    [1000000, 0.2],
    [Infinity, 0.3],
  ];

  let prev = 0;
  let slabTax = 0;
  for (const [limit, rate] of slabs) {
    if (taxableIncome > prev) {
      const slice = Math.min(taxableIncome, limit) - prev;
      slabTax += slice * rate;
      prev = limit;
    } else {
      break;
    }
  }

  let rebate = 0;
  let taxAfterRebate = slabTax;
  if (taxableIncome <= 500000) {
    rebate = Math.min(12500, slabTax);
    taxAfterRebate = Math.max(0, slabTax - rebate);
  }

  const cess = taxAfterRebate * 0.04;
  return {
    stdDeduction,
    totalDeductions,
    taxableIncome,
    slabTax,
    rebate,
    cess,
    totalTax: taxAfterRebate + cess,
  };
}

export function runCalculation(
  calculatorId: string,
  inputs: InputValues,
  currency: CurrencyCode = 'INR'
): CalculationResult {
  const calc = getCalculatorById(calculatorId);
  const errors = validateInputs(calc, inputs);

  if (Object.keys(errors).length > 0) {
    return {
      primaryMetric: { label: 'Check Inputs', value: '—', format: 'text' },
      secondaryMetrics: [],
      breakdown: [],
      breakdownTitle: 'Composition',
      errors,
    };
  }

  switch (calculatorId) {
    // =========================================================================
    // 1. LOANS & CREDIT
    // =========================================================================
    case 'personal-loan': {
      const principal = num(inputs, 'principal');
      const rate = num(inputs, 'rate');
      const years = num(inputs, 'tenureYears');
      const feePct = num(inputs, 'processingFeePct');
      const annualPrepay = num(inputs, 'annualPrepayment');
      const processingFee = principal * (feePct / 100);

      const sched = simulateLoanAmortization(principal, rate, Math.round(years * 12), 0, annualPrepay);
      const interestSaved = Math.max(0, sched.baseTotalInterest - sched.totalInterest);
      const monthsSaved = Math.max(0, Math.round(years * 12) - sched.actualMonths);

      return {
        primaryMetric: {
          label: 'Monthly EMI',
          value: sched.baseEmi,
          format: 'currency',
          sublabel:
            monthsSaved > 0
              ? `Paid off in ${(sched.actualMonths / 12).toFixed(1)} yrs (${monthsSaved} mos earlier)`
              : `For ${Math.round(years * 12)} monthly installments`,
        },
        secondaryMetrics: [
          { label: 'Total Interest', value: sched.totalInterest, format: 'currency' },
          { label: 'Processing Fee', value: processingFee, format: 'currency' },
          { label: 'Total Outflow', value: sched.totalPaid + processingFee, format: 'currency' },
          {
            label: annualPrepay > 0 ? 'Interest Saved' : 'Interest-to-Principal',
            value: annualPrepay > 0 ? interestSaved : (sched.totalInterest / principal) * 100,
            format: annualPrepay > 0 ? 'currency' : 'percent',
            tone: annualPrepay > 0 ? 'positive' : 'neutral',
          },
        ],
        breakdownTitle: 'Total Cost Breakdown',
        breakdown: [
          { label: 'Loan Principal', value: principal, color: COLOR_PRIMARY },
          { label: 'Total Interest', value: sched.totalInterest, color: COLOR_SECONDARY },
          ...(processingFee > 0 ? [{ label: 'Processing Fee', value: processingFee, color: COLOR_TERTIARY }] : []),
        ],
        series: sched.series,
        seriesLabels: {
          title: 'Yearly Amortization Schedule',
          primary: 'Principal Paid',
          secondary: 'Interest Paid',
          total: 'Remaining Balance',
        },
        table: {
          title: 'Year-by-Year Repayment Schedule',
          columns: [
            { key: 'year', label: 'Year', align: 'left', format: 'text' },
            { key: 'principalPaid', label: 'Principal Paid', align: 'right', format: 'currency' },
            { key: 'interestPaid', label: 'Interest Paid', align: 'right', format: 'currency' },
            { key: 'totalPayment', label: 'Total Payment', align: 'right', format: 'currency' },
            { key: 'endingBalance', label: 'Ending Balance', align: 'right', format: 'currency' },
          ],
          rows: sched.rows,
        },
        errors: {},
      };
    }

    case 'home-loan': {
      const propertyValue = num(inputs, 'propertyValue');
      const downPct = num(inputs, 'downPaymentPct');
      const rate = num(inputs, 'rate');
      const years = num(inputs, 'tenureYears');
      const extraMonthly = num(inputs, 'extraMonthly');

      const downPayment = propertyValue * (downPct / 100);
      const principal = propertyValue - downPayment;
      const ltv = 100 - downPct;

      const sched = simulateLoanAmortization(principal, rate, Math.round(years * 12), extraMonthly, 0);
      const interestSaved = Math.max(0, sched.baseTotalInterest - sched.totalInterest);
      const monthsSaved = Math.max(0, Math.round(years * 12) - sched.actualMonths);

      return {
        primaryMetric: {
          label: 'Monthly Mortgage EMI',
          value: sched.baseEmi,
          format: 'currency',
          sublabel:
            extraMonthly > 0
              ? monthsSaved > 0
                ? `With extra payment: ${Math.floor(sched.actualMonths / 12)}y ${sched.actualMonths % 12}m payoff (${monthsSaved} mos saved)`
                : 'With extra payment: reduces final installment and total interest'
              : `Loan amount ${ltv.toFixed(0)}% LTV over ${years} years`,
        },
        secondaryMetrics: [
          { label: 'Loan Principal', value: principal, format: 'currency' },
          { label: 'Down Payment', value: downPayment, format: 'currency' },
          { label: 'Total Interest', value: sched.totalInterest, format: 'currency' },
          {
            label: extraMonthly > 0 ? 'Interest Saved' : 'Total Repayment',
            value: extraMonthly > 0 ? interestSaved : sched.totalPaid,
            format: 'currency',
            tone: extraMonthly > 0 ? 'positive' : 'neutral',
          },
        ],
        breakdownTitle: 'Total Property Acquisition Outflow',
        breakdown: [
          { label: 'Down Payment', value: downPayment, color: COLOR_TERTIARY },
          { label: 'Loan Principal', value: principal, color: COLOR_PRIMARY },
          { label: 'Total Interest', value: sched.totalInterest, color: COLOR_SECONDARY },
        ],
        series: sched.series,
        seriesLabels: {
          title: 'Mortgage Amortization by Year',
          primary: 'Principal Paid',
          secondary: 'Interest Paid',
          total: 'Outstanding Loan',
        },
        table: {
          title: 'Annual Mortgage Schedule',
          columns: [
            { key: 'year', label: 'Year', align: 'left', format: 'text' },
            { key: 'principalPaid', label: 'Principal', align: 'right', format: 'currency' },
            { key: 'interestPaid', label: 'Interest', align: 'right', format: 'currency' },
            { key: 'totalPayment', label: 'Total Paid', align: 'right', format: 'currency' },
            { key: 'endingBalance', label: 'Closing Balance', align: 'right', format: 'currency' },
          ],
          rows: sched.rows,
        },
        errors: {},
      };
    }

    case 'car-loan': {
      const price = num(inputs, 'vehiclePrice');
      const down = num(inputs, 'downPayment');
      const tradeIn = num(inputs, 'tradeIn');
      const rate = num(inputs, 'rate');
      const years = num(inputs, 'tenureYears');

      const financed = price - down - tradeIn;
      const sched = simulateLoanAmortization(financed, rate, Math.round(years * 12));

      return {
        primaryMetric: {
          label: 'Monthly Auto EMI',
          value: sched.baseEmi,
          format: 'currency',
          sublabel: `Financed ${((financed / price) * 100).toFixed(0)}% of on-road price`,
        },
        secondaryMetrics: [
          { label: 'Financed Amount', value: financed, format: 'currency' },
          { label: 'Total Interest', value: sched.totalInterest, format: 'currency' },
          { label: 'Total Loan Outflow', value: sched.totalPaid, format: 'currency' },
          { label: 'Effective Vehicle Cost', value: down + tradeIn + sched.totalPaid, format: 'currency' },
        ],
        breakdownTitle: 'Vehicle Financing Split',
        breakdown: [
          { label: 'Upfront (Down + Trade-In)', value: down + tradeIn, color: COLOR_TERTIARY },
          { label: 'Loan Principal', value: financed, color: COLOR_PRIMARY },
          { label: 'Total Interest', value: sched.totalInterest, color: COLOR_SECONDARY },
        ],
        series: sched.series,
        seriesLabels: {
          title: 'Yearly Auto Loan Repayment',
          primary: 'Principal Paid',
          secondary: 'Interest Paid',
          total: 'Remaining Balance',
        },
        table: {
          title: 'Year-by-Year Auto Loan Schedule',
          columns: [
            { key: 'year', label: 'Year', align: 'left', format: 'text' },
            { key: 'principalPaid', label: 'Principal', align: 'right', format: 'currency' },
            { key: 'interestPaid', label: 'Interest', align: 'right', format: 'currency' },
            { key: 'totalPayment', label: 'Yearly Payment', align: 'right', format: 'currency' },
            { key: 'endingBalance', label: 'Ending Balance', align: 'right', format: 'currency' },
          ],
          rows: sched.rows,
        },
        errors: {},
      };
    }

    case 'education-loan': {
      const principal = num(inputs, 'principal');
      const rate = num(inputs, 'rate');
      const moratoriumMonths = num(inputs, 'moratoriumMonths');
      const repaymentYears = num(inputs, 'repaymentYears');
      const mode = str(inputs, 'moratoriumMode', 'capitalized');

      const moratoriumInterest = principal * (rate / 100) * (moratoriumMonths / 12);
      const emiPrincipal = mode === 'capitalized' ? principal + moratoriumInterest : principal;
      const sched = simulateLoanAmortization(emiPrincipal, rate, Math.round(repaymentYears * 12));

      // Compare against capitalized to show savings if paying simple interest
      const capSched = simulateLoanAmortization(principal + moratoriumInterest, rate, Math.round(repaymentYears * 12));
      const totalInterestAll = moratoriumInterest + sched.totalInterest;
      const totalOutflow = principal + totalInterestAll;
      const capTotalOutflow = principal + moratoriumInterest + capSched.totalInterest;
      const savedBySimple = Math.max(0, capTotalOutflow - totalOutflow);

      return {
        primaryMetric: {
          label: 'Post-Moratorium Monthly EMI',
          value: sched.baseEmi,
          format: 'currency',
          sublabel:
            moratoriumMonths <= 0
              ? 'No moratorium — standard EMI repayment starts immediately'
              : mode === 'simple'
              ? `Monthly simple interest during moratorium: ${formatCurrency((principal * (rate / 100)) / 12, currency)}`
              : `Starts after ${moratoriumMonths} months on capitalized principal`,
        },
        secondaryMetrics: [
          { label: 'Moratorium Accrued Interest', value: moratoriumInterest, format: 'currency' },
          { label: 'Repayment Principal', value: emiPrincipal, format: 'currency' },
          { label: 'Total Lifetime Interest', value: totalInterestAll, format: 'currency' },
          {
            label: mode === 'simple' ? 'Interest Saved vs Capitalized' : 'Total Repayment',
            value: mode === 'simple' ? savedBySimple : totalOutflow,
            format: 'currency',
            tone: mode === 'simple' ? 'positive' : 'neutral',
          },
        ],
        breakdownTitle: 'Education Loan Cost Structure',
        breakdown: [
          { label: 'Original Principal', value: principal, color: COLOR_PRIMARY },
          { label: 'Moratorium Interest', value: moratoriumInterest, color: COLOR_TERTIARY },
          { label: 'Repayment Interest', value: sched.totalInterest, color: COLOR_SECONDARY },
        ],
        series: sched.series,
        seriesLabels: {
          title: 'Repayment Phase Schedule',
          primary: 'Principal Paid',
          secondary: 'Interest Paid',
          total: 'Remaining Balance',
        },
        table: {
          title: 'Post-Moratorium Repayment Schedule',
          columns: [
            { key: 'year', label: 'Repayment Year', align: 'left', format: 'text' },
            { key: 'principalPaid', label: 'Principal', align: 'right', format: 'currency' },
            { key: 'interestPaid', label: 'Interest', align: 'right', format: 'currency' },
            { key: 'totalPayment', label: 'Total Paid', align: 'right', format: 'currency' },
            { key: 'endingBalance', label: 'Ending Balance', align: 'right', format: 'currency' },
          ],
          rows: sched.rows,
        },
        errors: {},
      };
    }

    case 'loan-eligibility': {
      const income = num(inputs, 'monthlyIncome');
      const existingEmi = num(inputs, 'existingEmi');
      const foirPct = num(inputs, 'foirPct');
      const rate = num(inputs, 'rate');
      const years = num(inputs, 'tenureYears');

      const maxTotalEmi = income * (foirPct / 100);
      const eligibleEmi = Math.max(0, maxTotalEmi - existingEmi);
      const n = Math.round(years * 12);
      const r = rate / 100 / 12;
      const maxLoan =
        eligibleEmi <= 0
          ? 0
          : r === 0
          ? eligibleEmi * n
          : (eligibleEmi * (Math.pow(1 + r, n) - 1)) / (r * Math.pow(1 + r, n));

      const currentDti = (existingEmi / income) * 100;
      const remainingIncome = Math.max(0, income - existingEmi - eligibleEmi);

      // Sensitivity table across 5 rate/tenure points
      const rows: TableRow[] = [-1, -0.5, 0, 0.5, 1].map((delta) => {
        const testRate = Math.max(1, rate + delta);
        const tr = testRate / 100 / 12;
        const loanAmt =
          eligibleEmi <= 0
            ? 0
            : (eligibleEmi * (Math.pow(1 + tr, n) - 1)) / (tr * Math.pow(1 + tr, n));
        return {
          scenario: delta === 0 ? `${testRate.toFixed(2)}% (Selected)` : `${testRate.toFixed(2)}%`,
          eligibleEmi: Math.round(eligibleEmi),
          maxLoan: Math.round(loanAmt),
          totalInterest: Math.round(Math.max(0, eligibleEmi * n - loanAmt)),
        };
      });

      return {
        primaryMetric: {
          label: 'Maximum Eligible Loan',
          value: maxLoan,
          format: 'currency',
          sublabel:
            eligibleEmi > 0
              ? `Based on ${foirPct}% FOIR ceiling over ${years} years`
              : 'Existing EMIs already meet or exceed your FOIR limit',
          tone: eligibleEmi > 0 ? 'positive' : 'warning',
        },
        secondaryMetrics: [
          { label: 'Eligible New EMI', value: eligibleEmi, format: 'currency' },
          { label: 'Current DTI Ratio', value: currentDti, format: 'percent' },
          { label: 'Max Combined EMIs', value: maxTotalEmi, format: 'currency' },
          { label: 'Post-EMI Monthly Cushion', value: remainingIncome, format: 'currency' },
        ],
        breakdownTitle: 'Monthly Income Allocation at Max Loan',
        breakdown: [
          { label: 'Existing EMIs', value: existingEmi, color: COLOR_TERTIARY },
          { label: 'New Eligible EMI', value: eligibleEmi, color: COLOR_PRIMARY },
          { label: 'Living & Savings Cushion', value: remainingIncome, color: COLOR_SECONDARY },
        ],
        table: {
          title: 'Interest Rate Sensitivity on Borrowing Power',
          columns: [
            { key: 'scenario', label: 'Loan Interest Rate', align: 'left', format: 'text' },
            { key: 'eligibleEmi', label: 'Max Monthly EMI', align: 'right', format: 'currency' },
            { key: 'maxLoan', label: 'Eligible Principal', align: 'right', format: 'currency' },
            { key: 'totalInterest', label: 'Est. Total Interest', align: 'right', format: 'currency' },
          ],
          rows,
        },
        errors: {},
      };
    }

    // =========================================================================
    // 2. MUTUAL FUNDS & INVESTING
    // =========================================================================
    case 'sip': {
      const monthlySip = num(inputs, 'monthlySip');
      const rate = num(inputs, 'rate');
      const years = Math.round(num(inputs, 'years'));
      const stepUpPct = num(inputs, 'stepUpPct');
      const inflationPct = num(inputs, 'inflationPct');

      const monthlyRate = rate / 100 / 12;
      let balance = 0;
      let totalInvested = 0;
      let currentMonthly = monthlySip;

      const series: SeriesPoint[] = [];
      const rows: TableRow[] = [];

      for (let y = 1; y <= years; y++) {
        for (let m = 1; m <= 12; m++) {
          totalInvested += currentMonthly;
          balance = (balance + currentMonthly) * (1 + monthlyRate);
        }
        const returns = balance - totalInvested;
        series.push({
          label: `Yr ${y}`,
          primary: Math.round(totalInvested),
          secondary: Math.round(returns),
          total: Math.round(balance),
        });
        rows.push({
          year: `Year ${y}`,
          monthlySip: Math.round(currentMonthly),
          invested: Math.round(totalInvested),
          returns: Math.round(returns),
          corpus: Math.round(balance),
        });
        currentMonthly = currentMonthly * (1 + stepUpPct / 100);
      }

      const estReturns = balance - totalInvested;
      const realValue = balance / Math.pow(1 + inflationPct / 100, years);
      const multiplier = totalInvested > 0 ? balance / totalInvested : 0;

      return {
        primaryMetric: {
          label: 'Estimated Total Corpus',
          value: balance,
          format: 'currency',
          sublabel: stepUpPct > 0 ? `Includes ${stepUpPct}% annual SIP step-up` : `Fixed monthly SIP for ${years} years`,
          tone: 'positive',
        },
        secondaryMetrics: [
          { label: 'Total Invested', value: totalInvested, format: 'currency' },
          { label: 'Est. Wealth Gain', value: estReturns, format: 'currency', tone: 'positive' },
          { label: 'Inflation-Adjusted Value', value: realValue, format: 'currency' },
          { label: 'Wealth Multiplier', value: multiplier, format: 'multiplier' },
        ],
        breakdownTitle: 'Corpus Composition',
        breakdown: [
          { label: 'Total Invested', value: totalInvested, color: COLOR_PRIMARY },
          { label: 'Compounded Returns', value: estReturns, color: COLOR_POSITIVE },
        ],
        series,
        seriesLabels: {
          title: 'SIP Wealth Compounding Trajectory',
          primary: 'Cumulative Invested',
          secondary: 'Estimated Returns',
          total: 'Total Corpus',
        },
        table: {
          title: 'Year-by-Year SIP Growth Table',
          columns: [
            { key: 'year', label: 'Year', align: 'left', format: 'text' },
            { key: 'monthlySip', label: 'Monthly SIP', align: 'right', format: 'currency' },
            { key: 'invested', label: 'Total Invested', align: 'right', format: 'currency' },
            { key: 'returns', label: 'Est. Returns', align: 'right', format: 'currency' },
            { key: 'corpus', label: 'Year-End Corpus', align: 'right', format: 'currency' },
          ],
          rows,
        },
        errors: {},
      };
    }

    case 'lumpsum': {
      const principal = num(inputs, 'principal');
      const rate = num(inputs, 'rate');
      const years = Math.round(num(inputs, 'years'));
      const inflationPct = num(inputs, 'inflationPct');

      const series: SeriesPoint[] = [];
      const rows: TableRow[] = [];

      for (let y = 1; y <= years; y++) {
        const val = principal * Math.pow(1 + rate / 100, y);
        const gain = val - principal;
        series.push({
          label: `Yr ${y}`,
          primary: Math.round(principal),
          secondary: Math.round(gain),
          total: Math.round(val),
        });
        rows.push({
          year: `Year ${y}`,
          principal: Math.round(principal),
          gain: Math.round(gain),
          total: Math.round(val),
          realValue: Math.round(val / Math.pow(1 + inflationPct / 100, y)),
        });
      }

      const finalValue = principal * Math.pow(1 + rate / 100, years);
      const gain = finalValue - principal;
      const realValue = finalValue / Math.pow(1 + inflationPct / 100, years);

      return {
        primaryMetric: {
          label: 'Future Portfolio Value',
          value: finalValue,
          format: 'currency',
          sublabel: `Grows ${(finalValue / principal).toFixed(2)}× over ${years} years`,
          tone: 'positive',
        },
        secondaryMetrics: [
          { label: 'Invested Amount', value: principal, format: 'currency' },
          { label: 'Est. Capital Gain', value: gain, format: 'currency', tone: 'positive' },
          { label: 'Inflation-Adjusted Value', value: realValue, format: 'currency' },
          { label: 'Absolute Return', value: (gain / principal) * 100, format: 'percent' },
        ],
        breakdownTitle: 'Principal vs Capital Appreciation',
        breakdown: [
          { label: 'Initial Investment', value: principal, color: COLOR_PRIMARY },
          { label: 'Wealth Gained', value: gain, color: COLOR_POSITIVE },
        ],
        series,
        seriesLabels: {
          title: 'Lumpsum Compounding Curve',
          primary: 'Initial Principal',
          secondary: 'Cumulative Gain',
          total: 'Portfolio Value',
        },
        table: {
          title: 'Yearly Lumpsum Compounding Schedule',
          columns: [
            { key: 'year', label: 'Year', align: 'left', format: 'text' },
            { key: 'principal', label: 'Principal', align: 'right', format: 'currency' },
            { key: 'gain', label: 'Est. Gain', align: 'right', format: 'currency' },
            { key: 'total', label: 'Nominal Value', align: 'right', format: 'currency' },
            { key: 'realValue', label: 'Real Value (Today’s Money)', align: 'right', format: 'currency' },
          ],
          rows,
        },
        errors: {},
      };
    }

    case 'swp': {
      const corpus = num(inputs, 'corpus');
      const monthlyWithdrawal = num(inputs, 'monthlyWithdrawal');
      const rate = num(inputs, 'rate');
      const years = Math.round(num(inputs, 'years'));

      const monthlyRate = rate / 100 / 12;
      let balance = corpus;
      let totalWithdrawn = 0;
      let totalReturnsEarned = 0;
      let depletedMonth: number | null = null;

      const series: SeriesPoint[] = [];
      const rows: TableRow[] = [];

      for (let y = 1; y <= years; y++) {
        let yrWithdrawn = 0;
        let yrReturn = 0;
        for (let m = 1; m <= 12; m++) {
          if (balance <= 0) break;
          const growth = balance * monthlyRate;
          balance += growth;
          yrReturn += growth;
          totalReturnsEarned += growth;

          const draw = Math.min(balance, monthlyWithdrawal);
          balance -= draw;
          yrWithdrawn += draw;
          totalWithdrawn += draw;

          if (balance <= 0.01 && depletedMonth === null) {
            balance = 0;
            depletedMonth = (y - 1) * 12 + m;
          }
        }
        series.push({
          label: `Yr ${y}`,
          primary: Math.round(balance),
          secondary: Math.round(totalWithdrawn),
          total: Math.round(balance + totalWithdrawn),
        });
        rows.push({
          year: `Year ${y}`,
          withdrawn: Math.round(yrWithdrawn),
          returnsEarned: Math.round(yrReturn),
          cumulativeWithdrawn: Math.round(totalWithdrawn),
          remainingCorpus: Math.round(balance),
        });
      }

      const annualWithdrawalRate = ((monthlyWithdrawal * 12) / corpus) * 100;

      return {
        primaryMetric: {
          label: 'Final Remaining Corpus',
          value: balance,
          format: 'currency',
          sublabel:
            depletedMonth !== null
              ? `Corpus depleted in Year ${Math.ceil(depletedMonth / 12)} (Month ${depletedMonth})`
              : `Sustainable for all ${years} years at ${annualWithdrawalRate.toFixed(1)}% withdrawal rate`,
          tone: depletedMonth !== null ? 'warning' : 'positive',
        },
        secondaryMetrics: [
          { label: 'Total Withdrawn', value: totalWithdrawn, format: 'currency' },
          { label: 'Returns Generated', value: totalReturnsEarned, format: 'currency', tone: 'positive' },
          { label: 'Annual Withdrawal Rate', value: annualWithdrawalRate, format: 'percent' },
          { label: 'Total Value Realized', value: totalWithdrawn + balance, format: 'currency' },
        ],
        breakdownTitle: 'SWP Value Realization',
        breakdown: [
          { label: 'Total Cash Withdrawn', value: totalWithdrawn, color: COLOR_PRIMARY },
          { label: 'Remaining Corpus', value: Math.max(0, balance), color: COLOR_POSITIVE },
        ],
        series,
        seriesLabels: {
          title: 'Remaining Balance vs Cumulative Withdrawals',
          primary: 'Remaining Corpus',
          secondary: 'Cumulative Withdrawn',
          total: 'Total Value',
        },
        table: {
          title: 'Year-by-Year SWP Drawdown Schedule',
          columns: [
            { key: 'year', label: 'Year', align: 'left', format: 'text' },
            { key: 'withdrawn', label: 'Yearly Withdrawal', align: 'right', format: 'currency' },
            { key: 'returnsEarned', label: 'Returns Earned', align: 'right', format: 'currency' },
            { key: 'cumulativeWithdrawn', label: 'Cumulative Drawn', align: 'right', format: 'currency' },
            { key: 'remainingCorpus', label: 'Closing Corpus', align: 'right', format: 'currency' },
          ],
          rows,
        },
        callout:
          depletedMonth !== null
            ? {
                label: 'Depletion Warning',
                text: `At this withdrawal level, funds run out after ${(depletedMonth / 12).toFixed(1)} years. Lower monthly withdrawal or increase initial corpus for full ${years}-year longevity.`,
                tone: 'warning',
              }
            : undefined,
        errors: {},
      };
    }

    case 'cagr': {
      const initial = num(inputs, 'initialValue');
      const finalVal = num(inputs, 'finalValue');
      const years = num(inputs, 'years');

      const cagr = (Math.pow(finalVal / initial, 1 / years) - 1) * 100;
      const absReturn = ((finalVal - initial) / initial) * 100;
      const netGain = finalVal - initial;
      const doublingYears = cagr > 0 ? Math.log(2) / Math.log(1 + cagr / 100) : 0;

      const wholeYears = Math.max(1, Math.ceil(years));
      const series: SeriesPoint[] = [];
      const rows: TableRow[] = [];
      for (let y = 1; y <= wholeYears; y++) {
        const t = Math.min(y, years);
        const val = initial * Math.pow(1 + cagr / 100, t);
        const gain = val - initial;
        series.push(
          netGain >= 0
            ? {
                label: `Yr ${t}`,
                primary: Math.round(initial),
                secondary: Math.round(Math.max(0, gain)),
                total: Math.round(val),
              }
            : {
                label: `Yr ${t}`,
                primary: Math.round(val),
                secondary: Math.round(Math.max(0, initial - val)),
                total: Math.round(val),
              }
        );
        rows.push({
          year: `Year ${t}`,
          impliedValue: Math.round(val),
          cumulativeGain: Math.round(gain),
          absPct: ((val - initial) / initial) * 100,
        });
      }

      const isFlat = Math.abs(cagr) < 1e-9;

      return {
        primaryMetric: {
          label: 'Compound Annual Growth Rate (CAGR)',
          value: isFlat ? 0 : cagr,
          format: 'percent',
          sublabel: isFlat
            ? 'Break-even — no net gain or loss over holding period'
            : cagr > 0
            ? `Implied money doubling time: ${doublingYears.toFixed(1)} years`
            : 'Negative annualized return over holding period',
          tone: isFlat ? 'neutral' : cagr > 0 ? 'positive' : 'negative',
        },
        secondaryMetrics: [
          { label: 'Net Gain / Loss', value: netGain, format: 'currency', tone: isFlat ? 'neutral' : netGain > 0 ? 'positive' : 'negative' },
          { label: 'Absolute Return', value: absReturn, format: 'percent' },
          { label: 'Wealth Multiplier', value: finalVal / initial, format: 'multiplier' },
          { label: 'Doubling Time', value: cagr > 0 ? doublingYears : 'N/A', format: cagr > 0 ? 'years' : 'text' },
        ],
        breakdownTitle: 'Capital vs Net Gain',
        breakdown:
          netGain >= 0
            ? [
                { label: 'Initial Capital', value: initial, color: COLOR_PRIMARY },
                { label: 'Net Capital Gain', value: netGain, color: COLOR_POSITIVE },
              ]
            : [
                { label: 'Remaining Value', value: finalVal, color: COLOR_PRIMARY },
                { label: 'Capital Erosion', value: Math.abs(netGain), color: COLOR_NEGATIVE },
              ],
        series,
        seriesLabels:
          netGain >= 0
            ? {
                title: 'Smoothed Annualized Growth Path',
                primary: 'Initial Capital',
                secondary: 'Implied Gain',
                total: 'Implied Value',
              }
            : {
                title: 'Smoothed Annualized Drawdown Path',
                primary: 'Remaining Value',
                secondary: 'Capital Erosion',
                total: 'Implied Value',
              },
        table: {
          title: 'Implied Annualized Trajectory',
          columns: [
            { key: 'year', label: 'Milestone', align: 'left', format: 'text' },
            { key: 'impliedValue', label: 'Implied Value', align: 'right', format: 'currency' },
            { key: 'cumulativeGain', label: 'Cumulative Gain', align: 'right', format: 'currency' },
            { key: 'absPct', label: 'Cumulative Return', align: 'right', format: 'percent' },
          ],
          rows,
        },
        errors: {},
      };
    }

    case 'goal-sip': {
      const targetToday = num(inputs, 'targetToday');
      const inflationPct = num(inputs, 'inflationPct');
      const years = Math.round(num(inputs, 'years'));
      const rate = num(inputs, 'rate');

      const futureGoal = targetToday * Math.pow(1 + inflationPct / 100, years);
      const n = years * 12;
      const i = rate / 100 / 12;
      const sipFactor = i === 0 ? n : ((Math.pow(1 + i, n) - 1) / i) * (1 + i);
      const requiredSip = futureGoal / sipFactor;
      const totalSipInvested = requiredSip * n;
      const requiredLumpsum = futureGoal / Math.pow(1 + rate / 100, years);

      const series: SeriesPoint[] = [];
      const rows: TableRow[] = [];
      let bal = 0;
      let inv = 0;
      for (let y = 1; y <= years; y++) {
        for (let m = 1; m <= 12; m++) {
          inv += requiredSip;
          bal = (bal + requiredSip) * (1 + i);
        }
        const inflatedCost = targetToday * Math.pow(1 + inflationPct / 100, y);
        series.push({
          label: `Yr ${y}`,
          primary: Math.round(inv),
          secondary: Math.round(bal - inv),
          total: Math.round(bal),
        });
        rows.push({
          year: `Year ${y}`,
          invested: Math.round(inv),
          corpus: Math.round(bal),
          goalCost: Math.round(inflatedCost),
          progressPct: (bal / futureGoal) * 100,
        });
      }

      return {
        primaryMetric: {
          label: 'Required Monthly SIP',
          value: requiredSip,
          format: 'currency',
          sublabel: `To reach inflation-adjusted target in ${years} years`,
        },
        secondaryMetrics: [
          { label: 'Inflation-Adjusted Target', value: futureGoal, format: 'currency' },
          { label: 'Total SIP Outlay', value: totalSipInvested, format: 'currency' },
          { label: 'Returns Funding Goal', value: futureGoal - totalSipInvested, format: 'currency', tone: 'positive' },
          { label: 'Or One-Time Lumpsum Today', value: requiredLumpsum, format: 'currency' },
        ],
        breakdownTitle: 'How Your Goal Gets Funded',
        breakdown: [
          { label: 'Your SIP Contributions', value: totalSipInvested, color: COLOR_PRIMARY },
          { label: 'Compounded Investment Gains', value: futureGoal - totalSipInvested, color: COLOR_POSITIVE },
        ],
        series,
        seriesLabels: {
          title: 'Goal Corpus Accumulation',
          primary: 'Your Contributions',
          secondary: 'Investment Returns',
          total: 'Accumulated Corpus',
        },
        table: {
          title: 'Year-by-Year Goal Progress',
          columns: [
            { key: 'year', label: 'Year', align: 'left', format: 'text' },
            { key: 'invested', label: 'Total Contributed', align: 'right', format: 'currency' },
            { key: 'corpus', label: 'Projected Corpus', align: 'right', format: 'currency' },
            { key: 'goalCost', label: 'Inflated Goal Cost', align: 'right', format: 'currency' },
            { key: 'progressPct', label: 'Target Funded', align: 'right', format: 'percent' },
          ],
          rows,
        },
        errors: {},
      };
    }

    // =========================================================================
    // 3. GOVERNMENT & TAX-SAVING SCHEMES
    // =========================================================================
    case 'ssy': {
      const girlAge = Math.round(num(inputs, 'girlAge'));
      const yearlyDeposit = num(inputs, 'yearlyDeposit');
      const rate = num(inputs, 'rate');

      const startYear = new Date().getFullYear();
      let balance = 0;
      let totalDeposited = 0;
      const series: SeriesPoint[] = [];
      const rows: TableRow[] = [];

      for (let y = 1; y <= 21; y++) {
        const deposit = y <= 15 ? yearlyDeposit : 0;
        const opening = balance;
        totalDeposited += deposit;
        const interest = (opening + deposit) * (rate / 100);
        balance = opening + deposit + interest;

        series.push({
          label: `Yr ${y}`,
          primary: Math.round(totalDeposited),
          secondary: Math.round(balance - totalDeposited),
          total: Math.round(balance),
        });
        rows.push({
          year: `${startYear + y - 1} (Yr ${y})`,
          age: `${girlAge + y} yrs`,
          deposit: Math.round(deposit),
          interest: Math.round(interest),
          balance: Math.round(balance),
        });
      }

      const totalInterest = balance - totalDeposited;
      const maturityYear = startYear + 21;
      const ageAtMaturity = girlAge + 21;

      return {
        primaryMetric: {
          label: 'SSY Maturity Value (Year 21)',
          value: balance,
          format: 'currency',
          sublabel: `Matures in ${maturityYear} when daughter turns ${ageAtMaturity} (100% tax-free EEE)`,
          tone: 'positive',
        },
        secondaryMetrics: [
          { label: 'Total Deposited (15 Yrs)', value: totalDeposited, format: 'currency' },
          { label: 'Tax-Free Interest', value: totalInterest, format: 'currency', tone: 'positive' },
          { label: 'Wealth Multiplier', value: balance / totalDeposited, format: 'multiplier' },
          { label: 'Deposit / Maturity', value: '15 / 21 yrs', format: 'text' },
        ],
        breakdownTitle: 'SSY Maturity Composition',
        breakdown: [
          { label: '15-Year Deposits', value: totalDeposited, color: COLOR_PRIMARY },
          { label: 'Tax-Free Interest', value: totalInterest, color: COLOR_POSITIVE },
        ],
        series,
        seriesLabels: {
          title: '21-Year Sukanya Samriddhi Growth Curve',
          primary: 'Cumulative Deposits',
          secondary: 'Compounded Interest',
          total: 'Account Balance',
        },
        table: {
          title: 'Complete 21-Year SSY Ledger (Deposits Years 1–15, Compounding Years 16–21)',
          columns: [
            { key: 'year', label: 'Year', align: 'left', format: 'text' },
            { key: 'age', label: 'Daughter’s Age', align: 'left', format: 'text' },
            { key: 'deposit', label: 'Annual Deposit', align: 'right', format: 'currency' },
            { key: 'interest', label: 'Interest Earned', align: 'right', format: 'currency' },
            { key: 'balance', label: 'Closing Balance', align: 'right', format: 'currency' },
          ],
          rows,
        },
        errors: {},
      };
    }

    case 'ppf': {
      const yearlyDeposit = num(inputs, 'yearlyDeposit');
      const rate = num(inputs, 'rate');
      const years = Math.round(num(inputs, 'years'));

      let balance = 0;
      let totalDeposited = 0;
      const series: SeriesPoint[] = [];
      const rows: TableRow[] = [];

      for (let y = 1; y <= years; y++) {
        totalDeposited += yearlyDeposit;
        const interest = (balance + yearlyDeposit) * (rate / 100);
        balance = balance + yearlyDeposit + interest;
        series.push({
          label: `Yr ${y}`,
          primary: Math.round(totalDeposited),
          secondary: Math.round(balance - totalDeposited),
          total: Math.round(balance),
        });
        rows.push({
          year: `Year ${y}`,
          deposit: Math.round(yearlyDeposit),
          interest: Math.round(interest),
          totalDeposited: Math.round(totalDeposited),
          balance: Math.round(balance),
        });
      }

      const totalInterest = balance - totalDeposited;

      return {
        primaryMetric: {
          label: `PPF Maturity Value (${years} Years)`,
          value: balance,
          format: 'currency',
          sublabel: 'Sovereign guaranteed · Exempt-Exempt-Exempt (EEE) tax status',
          tone: 'positive',
        },
        secondaryMetrics: [
          { label: 'Total Invested', value: totalDeposited, format: 'currency' },
          { label: 'Tax-Free Interest', value: totalInterest, format: 'currency', tone: 'positive' },
          { label: 'Interest Share of Corpus', value: (totalInterest / balance) * 100, format: 'percent' },
          { label: 'Wealth Multiplier', value: balance / totalDeposited, format: 'multiplier' },
        ],
        breakdownTitle: 'PPF Principal vs Tax-Free Interest',
        breakdown: [
          { label: 'Total Deposits', value: totalDeposited, color: COLOR_PRIMARY },
          { label: 'Tax-Free Interest', value: totalInterest, color: COLOR_POSITIVE },
        ],
        series,
        seriesLabels: {
          title: 'PPF Compounding Schedule',
          primary: 'Cumulative Deposits',
          secondary: 'Cumulative Interest',
          total: 'Account Balance',
        },
        table: {
          title: 'Year-by-Year PPF Ledger',
          columns: [
            { key: 'year', label: 'Year', align: 'left', format: 'text' },
            { key: 'deposit', label: 'Yearly Deposit', align: 'right', format: 'currency' },
            { key: 'interest', label: 'Interest Earned', align: 'right', format: 'currency' },
            { key: 'totalDeposited', label: 'Cumulative Invested', align: 'right', format: 'currency' },
            { key: 'balance', label: 'Closing Balance', align: 'right', format: 'currency' },
          ],
          rows,
        },
        errors: {},
      };
    }

    case 'epf': {
      const monthlyBasic = num(inputs, 'monthlyBasic');
      const currentAge = Math.round(num(inputs, 'currentAge'));
      const retirementAge = Math.round(num(inputs, 'retirementAge'));
      const empPct = num(inputs, 'employeePct');
      const emprPct = num(inputs, 'employerPct');
      const hikePct = num(inputs, 'salaryHikePct');
      const rate = num(inputs, 'rate');

      const years = retirementAge - currentAge;
      let balance = 0;
      let totalEmployee = 0;
      let totalEmployer = 0;
      let currentBasic = monthlyBasic;

      const series: SeriesPoint[] = [];
      const rows: TableRow[] = [];

      for (let y = 1; y <= years; y++) {
        const monthlyEmp = currentBasic * (empPct / 100);
        const monthlyEmpr = currentBasic * (emprPct / 100);
        const monthlyTotal = monthlyEmp + monthlyEmpr;

        let yearlyInterest = 0;
        let runningBal = balance;
        for (let m = 1; m <= 12; m++) {
          runningBal += monthlyTotal;
          yearlyInterest += runningBal * (rate / 100 / 12);
        }

        totalEmployee += monthlyEmp * 12;
        totalEmployer += monthlyEmpr * 12;
        balance = runningBal + yearlyInterest;

        const contrib = totalEmployee + totalEmployer;
        series.push({
          label: `Age ${currentAge + y}`,
          primary: Math.round(contrib),
          secondary: Math.round(balance - contrib),
          total: Math.round(balance),
        });
        rows.push({
          age: `Age ${currentAge + y}`,
          basicSalary: Math.round(currentBasic),
          yearlyContrib: Math.round(monthlyTotal * 12),
          interest: Math.round(yearlyInterest),
          balance: Math.round(balance),
        });

        currentBasic = currentBasic * (1 + hikePct / 100);
      }

      const totalContrib = totalEmployee + totalEmployer;
      const totalInterest = balance - totalContrib;

      return {
        primaryMetric: {
          label: `EPF Corpus at Age ${retirementAge}`,
          value: balance,
          format: 'currency',
          sublabel: `Over ${years} working years with ${hikePct}% annual salary growth`,
          tone: 'positive',
        },
        secondaryMetrics: [
          { label: 'Employee Contribution', value: totalEmployee, format: 'currency' },
          { label: 'Employer EPF Share', value: totalEmployer, format: 'currency' },
          { label: 'Interest Accumulated', value: totalInterest, format: 'currency', tone: 'positive' },
          { label: 'Wealth Multiplier', value: balance / totalContrib, format: 'multiplier' },
        ],
        breakdownTitle: 'EPF Corpus Breakdown',
        breakdown: [
          { label: 'Employee Contribution', value: totalEmployee, color: COLOR_PRIMARY },
          { label: 'Employer EPF Share', value: totalEmployer, color: COLOR_TERTIARY },
          { label: 'Compounded Interest', value: totalInterest, color: COLOR_POSITIVE },
        ],
        series,
        seriesLabels: {
          title: 'EPF Accumulation Until Retirement',
          primary: 'Total Contributions',
          secondary: 'Interest Earned',
          total: 'EPF Corpus',
        },
        table: {
          title: 'Annual EPF Growth Projection',
          columns: [
            { key: 'age', label: 'Age', align: 'left', format: 'text' },
            { key: 'basicSalary', label: 'Monthly Basic+DA', align: 'right', format: 'currency' },
            { key: 'yearlyContrib', label: 'Annual Contribution', align: 'right', format: 'currency' },
            { key: 'interest', label: 'Interest Accrued', align: 'right', format: 'currency' },
            { key: 'balance', label: 'Closing EPF Balance', align: 'right', format: 'currency' },
          ],
          rows,
        },
        errors: {},
      };
    }

    case 'nsc': {
      const principal = num(inputs, 'principal');
      const rate = num(inputs, 'rate');

      let balance = principal;
      const series: SeriesPoint[] = [];
      const rows: TableRow[] = [];

      for (let y = 1; y <= 5; y++) {
        const interest = balance * (rate / 100);
        balance += interest;
        series.push({
          label: `Yr ${y}`,
          primary: Math.round(principal),
          secondary: Math.round(balance - principal),
          total: Math.round(balance),
        });
        rows.push({
          year: `Year ${y}`,
          opening: Math.round(balance - interest),
          interest: Math.round(interest),
          sec80c: y <= 4 ? 'Reinvested (80C Eligible)' : 'Paid at Maturity',
          closing: Math.round(balance),
        });
      }

      const totalInterest = balance - principal;

      return {
        primaryMetric: {
          label: '5-Year NSC Maturity Value',
          value: balance,
          format: 'currency',
          sublabel: `Fixed sovereign return at ${rate}% p.a. compounded annually`,
          tone: 'positive',
        },
        secondaryMetrics: [
          { label: 'Invested Principal', value: principal, format: 'currency' },
          { label: 'Total Interest Earned', value: totalInterest, format: 'currency', tone: 'positive' },
          { label: 'Absolute Gain', value: (totalInterest / principal) * 100, format: 'percent' },
          { label: 'Lock-In Period', value: 5, format: 'years' },
        ],
        breakdownTitle: 'NSC Principal vs Interest',
        breakdown: [
          { label: 'Initial Principal', value: principal, color: COLOR_PRIMARY },
          { label: '5-Year Interest', value: totalInterest, color: COLOR_POSITIVE },
        ],
        series,
        seriesLabels: {
          title: '5-Year NSC Compounding Schedule',
          primary: 'Principal',
          secondary: 'Accrued Interest',
          total: 'Certificate Value',
        },
        table: {
          title: 'Year-by-Year NSC Interest Accrual',
          columns: [
            { key: 'year', label: 'Year', align: 'left', format: 'text' },
            { key: 'opening', label: 'Opening Balance', align: 'right', format: 'currency' },
            { key: 'interest', label: 'Annual Interest', align: 'right', format: 'currency' },
            { key: 'sec80c', label: 'Tax Treatment', align: 'left', format: 'text' },
            { key: 'closing', label: 'Closing Value', align: 'right', format: 'currency' },
          ],
          rows,
        },
        errors: {},
      };
    }

    case 'scss': {
      const principal = num(inputs, 'principal');
      const rate = num(inputs, 'rate');

      const quarterlyInterest = (principal * (rate / 100)) / 4;
      const annualInterest = quarterlyInterest * 4;
      const totalInterest5Yr = annualInterest * 5;
      const totalReceipts = principal + totalInterest5Yr;

      const series: SeriesPoint[] = [];
      const rows: TableRow[] = [];
      for (let y = 1; y <= 5; y++) {
        series.push({
          label: `Yr ${y}`,
          primary: Math.round(principal),
          secondary: Math.round(annualInterest * y),
          total: Math.round(principal + annualInterest * y),
        });
        rows.push({
          year: `Year ${y}`,
          quarterlyPayout: Math.round(quarterlyInterest),
          annualPayout: Math.round(annualInterest),
          cumulativeInterest: Math.round(annualInterest * y),
          principalHeld: Math.round(principal),
        });
      }

      return {
        primaryMetric: {
          label: 'Quarterly Interest Payout',
          value: quarterlyInterest,
          format: 'currency',
          sublabel: `Credited every quarter for 5 years (20 payouts)`,
          tone: 'positive',
        },
        secondaryMetrics: [
          { label: 'Annual Interest Income', value: annualInterest, format: 'currency' },
          { label: 'Total 5-Year Interest', value: totalInterest5Yr, format: 'currency', tone: 'positive' },
          { label: 'Principal Returned (Yr 5)', value: principal, format: 'currency' },
          { label: 'Total Cash Received', value: totalReceipts, format: 'currency' },
        ],
        breakdownTitle: '5-Year Total Cash Receipts',
        breakdown: [
          { label: 'Principal Returned', value: principal, color: COLOR_PRIMARY },
          { label: 'Total Quarterly Payouts', value: totalInterest5Yr, color: COLOR_POSITIVE },
        ],
        series,
        seriesLabels: {
          title: 'Cumulative SCSS Interest Payouts',
          primary: 'Principal Held',
          secondary: 'Cumulative Interest Paid',
          total: 'Total Value',
        },
        table: {
          title: '5-Year SCSS Payout Ledger',
          columns: [
            { key: 'year', label: 'Year', align: 'left', format: 'text' },
            { key: 'quarterlyPayout', label: 'Quarterly Payout', align: 'right', format: 'currency' },
            { key: 'annualPayout', label: 'Annual Interest', align: 'right', format: 'currency' },
            { key: 'cumulativeInterest', label: 'Cumulative Interest', align: 'right', format: 'currency' },
            { key: 'principalHeld', label: 'Principal Balance', align: 'right', format: 'currency' },
          ],
          rows,
        },
        errors: {},
      };
    }

    // =========================================================================
    // 4. DEPOSITS & FIXED INCOME
    // =========================================================================
    case 'fd': {
      const principal = num(inputs, 'principal');
      const rate = num(inputs, 'rate');
      const years = Math.round(num(inputs, 'years'));
      const freq = Number(str(inputs, 'compounding', '4'));

      const maturity = principal * Math.pow(1 + rate / 100 / freq, freq * years);
      const totalInterest = maturity - principal;
      const apy = (Math.pow(1 + rate / 100 / freq, freq) - 1) * 100;

      const series: SeriesPoint[] = [];
      const rows: TableRow[] = [];
      for (let y = 1; y <= years; y++) {
        const val = principal * Math.pow(1 + rate / 100 / freq, freq * y);
        const prevVal = principal * Math.pow(1 + rate / 100 / freq, freq * (y - 1));
        series.push({
          label: `Yr ${y}`,
          primary: Math.round(principal),
          secondary: Math.round(val - principal),
          total: Math.round(val),
        });
        rows.push({
          year: `Year ${y}`,
          opening: Math.round(prevVal),
          interest: Math.round(val - prevVal),
          closing: Math.round(val),
        });
      }

      return {
        primaryMetric: {
          label: 'FD Maturity Amount',
          value: maturity,
          format: 'currency',
          sublabel: `Effective Annual Yield (APY): ${apy.toFixed(2)}%`,
          tone: 'positive',
        },
        secondaryMetrics: [
          { label: 'Deposit Principal', value: principal, format: 'currency' },
          { label: 'Total Interest Earned', value: totalInterest, format: 'currency', tone: 'positive' },
          { label: 'Effective APY', value: apy, format: 'percent' },
          { label: 'Absolute Return', value: (totalInterest / principal) * 100, format: 'percent' },
        ],
        breakdownTitle: 'FD Maturity Split',
        breakdown: [
          { label: 'Principal Deposit', value: principal, color: COLOR_PRIMARY },
          { label: 'Compounded Interest', value: totalInterest, color: COLOR_POSITIVE },
        ],
        series,
        seriesLabels: {
          title: 'Fixed Deposit Growth Over Tenure',
          primary: 'Principal',
          secondary: 'Accrued Interest',
          total: 'Deposit Value',
        },
        table: {
          title: 'Year-by-Year FD Compounding Table',
          columns: [
            { key: 'year', label: 'Year', align: 'left', format: 'text' },
            { key: 'opening', label: 'Opening Balance', align: 'right', format: 'currency' },
            { key: 'interest', label: 'Interest Accrued', align: 'right', format: 'currency' },
            { key: 'closing', label: 'Closing Balance', align: 'right', format: 'currency' },
          ],
          rows,
        },
        errors: {},
      };
    }

    case 'rd': {
      const monthly = num(inputs, 'monthlyDeposit');
      const rate = num(inputs, 'rate');
      const years = Math.round(num(inputs, 'years'));

      const calcRdValue = (months: number) => {
        let total = 0;
        for (let k = 1; k <= months; k++) {
          total += monthly * Math.pow(1 + rate / 100 / 4, (4 * k) / 12);
        }
        return total;
      };

      const series: SeriesPoint[] = [];
      const rows: TableRow[] = [];
      for (let y = 1; y <= years; y++) {
        const val = calcRdValue(y * 12);
        const dep = monthly * y * 12;
        series.push({
          label: `Yr ${y}`,
          primary: Math.round(dep),
          secondary: Math.round(val - dep),
          total: Math.round(val),
        });
        rows.push({
          year: `Year ${y}`,
          deposited: Math.round(dep),
          interest: Math.round(val - dep),
          balance: Math.round(val),
        });
      }

      const maturity = calcRdValue(years * 12);
      const totalDeposited = monthly * years * 12;
      const totalInterest = maturity - totalDeposited;

      return {
        primaryMetric: {
          label: 'RD Maturity Value',
          value: maturity,
          format: 'currency',
          sublabel: `Quarterly compounding across ${years * 12} monthly installments`,
          tone: 'positive',
        },
        secondaryMetrics: [
          { label: 'Total Deposited', value: totalDeposited, format: 'currency' },
          { label: 'Total Interest Earned', value: totalInterest, format: 'currency', tone: 'positive' },
          { label: 'Absolute Gain', value: (totalInterest / totalDeposited) * 100, format: 'percent' },
          { label: 'Total Installments', value: years * 12, format: 'months' },
        ],
        breakdownTitle: 'Recurring Deposit Split',
        breakdown: [
          { label: 'Total Deposits', value: totalDeposited, color: COLOR_PRIMARY },
          { label: 'Interest Earned', value: totalInterest, color: COLOR_POSITIVE },
        ],
        series,
        seriesLabels: {
          title: 'Recurring Deposit Accumulation',
          primary: 'Cumulative Deposits',
          secondary: 'Interest Earned',
          total: 'RD Value',
        },
        table: {
          title: 'Yearly RD Balance Progression',
          columns: [
            { key: 'year', label: 'Year', align: 'left', format: 'text' },
            { key: 'deposited', label: 'Cumulative Deposits', align: 'right', format: 'currency' },
            { key: 'interest', label: 'Cumulative Interest', align: 'right', format: 'currency' },
            { key: 'balance', label: 'Year-End Value', align: 'right', format: 'currency' },
          ],
          rows,
        },
        errors: {},
      };
    }

    case 'compound-interest': {
      const principal = num(inputs, 'principal');
      const monthlyAdd = num(inputs, 'monthlyContribution');
      const rate = num(inputs, 'rate');
      const years = Math.round(num(inputs, 'years'));
      const freq = Number(str(inputs, 'compounding', '12'));

      const effAnnual = Math.pow(1 + rate / 100 / freq, freq) - 1;
      const effMonthly = Math.pow(1 + effAnnual, 1 / 12) - 1;

      let balance = principal;
      let totalContrib = principal;
      const series: SeriesPoint[] = [];
      const rows: TableRow[] = [];

      for (let y = 1; y <= years; y++) {
        let yrInterest = 0;
        for (let m = 1; m <= 12; m++) {
          const interest = balance * effMonthly;
          yrInterest += interest;
          balance += interest + monthlyAdd;
          totalContrib += monthlyAdd;
        }
        series.push({
          label: `Yr ${y}`,
          primary: Math.round(totalContrib),
          secondary: Math.round(balance - totalContrib),
          total: Math.round(balance),
        });
        rows.push({
          year: `Year ${y}`,
          contributions: Math.round(totalContrib),
          yrInterest: Math.round(yrInterest),
          totalInterest: Math.round(balance - totalContrib),
          balance: Math.round(balance),
        });
      }

      const totalInterest = balance - totalContrib;

      return {
        primaryMetric: {
          label: 'Future Compounded Balance',
          value: balance,
          format: 'currency',
          sublabel: `Effective Annual Yield (APY): ${(effAnnual * 100).toFixed(2)}%`,
          tone: 'positive',
        },
        secondaryMetrics: [
          { label: 'Principal + Additions', value: totalContrib, format: 'currency' },
          { label: 'Compound Interest Earned', value: totalInterest, format: 'currency', tone: 'positive' },
          { label: 'Effective APY', value: effAnnual * 100, format: 'percent' },
          { label: 'Growth Multiplier', value: totalContrib > 0 ? balance / totalContrib : 0, format: 'multiplier' },
        ],
        breakdownTitle: 'Contributions vs Compound Interest',
        breakdown: [
          { label: 'Principal & Additions', value: totalContrib, color: COLOR_PRIMARY },
          { label: 'Compound Interest', value: totalInterest, color: COLOR_POSITIVE },
        ],
        series,
        seriesLabels: {
          title: 'Compound Growth Over Time',
          primary: 'Total Contributed',
          secondary: 'Compound Interest',
          total: 'Total Balance',
        },
        table: {
          title: 'Annual Compound Interest Schedule',
          columns: [
            { key: 'year', label: 'Year', align: 'left', format: 'text' },
            { key: 'contributions', label: 'Total Contributed', align: 'right', format: 'currency' },
            { key: 'yrInterest', label: 'Interest This Year', align: 'right', format: 'currency' },
            { key: 'totalInterest', label: 'Cumulative Interest', align: 'right', format: 'currency' },
            { key: 'balance', label: 'Closing Balance', align: 'right', format: 'currency' },
          ],
          rows,
        },
        errors: {},
      };
    }

    case 'bond-ytm': {
      const faceValue = num(inputs, 'faceValue');
      const couponRate = num(inputs, 'couponRate');
      const marketPrice = num(inputs, 'marketPrice');
      const years = Math.round(num(inputs, 'years'));
      const freq = Number(str(inputs, 'frequency', '2'));

      const annualCoupon = faceValue * (couponRate / 100);
      const currentYield = (annualCoupon / marketPrice) * 100;
      const ytm = solveBondYtm(faceValue, couponRate, marketPrice, years, freq);
      const totalCoupons = annualCoupon * years;
      const capitalGain = faceValue - marketPrice;
      const status =
        Math.abs(capitalGain) < 0.01
          ? 'Trading at Par'
          : capitalGain > 0
          ? 'Trading at Discount'
          : 'Trading at Premium';

      const rows: TableRow[] = [];
      let cumCash = 0;
      for (let y = 1; y <= years; y++) {
        const redemption = y === years ? faceValue : 0;
        const cf = annualCoupon + redemption;
        cumCash += cf;
        rows.push({
          year: `Year ${y}`,
          coupon: Math.round(annualCoupon),
          redemption: Math.round(redemption),
          totalCf: Math.round(cf),
          cumCash: Math.round(cumCash),
        });
      }

      return {
        primaryMetric: {
          label: 'Yield to Maturity (YTM)',
          value: ytm,
          format: 'percent',
          sublabel: `${status} · ${freq === 2 ? 'Semi-annual' : 'Annual'} coupon convention`,
          tone: ytm < 0 ? 'negative' : ytm >= couponRate ? 'positive' : 'neutral',
        },
        secondaryMetrics: [
          { label: 'Current Yield', value: currentYield, format: 'percent' },
          { label: 'Annual Coupon Income', value: annualCoupon, format: 'currency' },
          { label: 'Capital Gain / Loss at Maturity', value: capitalGain, format: 'currency', tone: capitalGain >= 0 ? 'positive' : 'warning' },
          { label: 'Total Cash Inflows', value: totalCoupons + faceValue, format: 'currency' },
        ],
        breakdownTitle: 'Total Bond Return Sources',
        breakdown: [
          { label: 'Purchase Cost', value: marketPrice, color: COLOR_PRIMARY },
          { label: 'Total Coupon Cashflows', value: totalCoupons, color: COLOR_POSITIVE },
          ...(capitalGain > 0 ? [{ label: 'Discount Gain at Par', value: capitalGain, color: COLOR_TERTIARY }] : []),
        ],
        table: {
          title: 'Bond Cash Flow Schedule',
          columns: [
            { key: 'year', label: 'Year', align: 'left', format: 'text' },
            { key: 'coupon', label: 'Annual Coupon', align: 'right', format: 'currency' },
            { key: 'redemption', label: 'Face Redemption', align: 'right', format: 'currency' },
            { key: 'totalCf', label: 'Total Cash Flow', align: 'right', format: 'currency' },
            { key: 'cumCash', label: 'Cumulative Inflow', align: 'right', format: 'currency' },
          ],
          rows,
        },
        errors: {},
      };
    }

    // =========================================================================
    // 5. RETIREMENT & WEALTH PLANNING
    // =========================================================================
    case 'nps': {
      const monthly = num(inputs, 'monthlyContribution');
      const currentAge = Math.round(num(inputs, 'currentAge'));
      const retirementAge = Math.round(num(inputs, 'retirementAge'));
      const rate = num(inputs, 'rate');
      const annuityPct = num(inputs, 'annuityPct');
      const annuityRate = num(inputs, 'annuityRate');

      const years = retirementAge - currentAge;
      const monthlyRate = rate / 100 / 12;

      let balance = 0;
      let totalInvested = 0;
      const series: SeriesPoint[] = [];
      const rows: TableRow[] = [];

      for (let y = 1; y <= years; y++) {
        for (let m = 1; m <= 12; m++) {
          totalInvested += monthly;
          balance = (balance + monthly) * (1 + monthlyRate);
        }
        series.push({
          label: `Age ${currentAge + y}`,
          primary: Math.round(totalInvested),
          secondary: Math.round(balance - totalInvested),
          total: Math.round(balance),
        });
        rows.push({
          age: `Age ${currentAge + y}`,
          invested: Math.round(totalInvested),
          gains: Math.round(balance - totalInvested),
          corpus: Math.round(balance),
        });
      }

      const annuityCorpus = balance * (annuityPct / 100);
      const lumpsumWithdrawal = balance - annuityCorpus;
      const monthlyPension = (annuityCorpus * (annuityRate / 100)) / 12;

      return {
        primaryMetric: {
          label: 'Estimated Monthly Pension',
          value: monthlyPension,
          format: 'currency',
          sublabel: `From ${annuityPct}% annuity corpus at ${annuityRate}% p.a. starting Age ${retirementAge}`,
          tone: 'positive',
        },
        secondaryMetrics: [
          { label: 'Total Retirement Corpus', value: balance, format: 'currency' },
          { label: 'Tax-Free Lumpsum Withdrawal', value: lumpsumWithdrawal, format: 'currency', tone: 'positive' },
          { label: 'Annuity Reinvestment', value: annuityCorpus, format: 'currency' },
          { label: 'Total Contributed', value: totalInvested, format: 'currency' },
        ],
        breakdownTitle: 'Retirement Corpus Allocation',
        breakdown: [
          { label: `Lumpsum Withdrawal (${100 - annuityPct}%)`, value: lumpsumWithdrawal, color: COLOR_POSITIVE },
          { label: `Annuity Corpus (${annuityPct}%)`, value: annuityCorpus, color: COLOR_PRIMARY },
        ],
        series,
        seriesLabels: {
          title: 'NPS Tier-I Accumulation Until Retirement',
          primary: 'Total Contributed',
          secondary: 'Investment Returns',
          total: 'NPS Corpus',
        },
        table: {
          title: 'Age-by-Age NPS Corpus Projection',
          columns: [
            { key: 'age', label: 'Age', align: 'left', format: 'text' },
            { key: 'invested', label: 'Cumulative Invested', align: 'right', format: 'currency' },
            { key: 'gains', label: 'Estimated Gains', align: 'right', format: 'currency' },
            { key: 'corpus', label: 'NPS Balance', align: 'right', format: 'currency' },
          ],
          rows,
        },
        errors: {},
      };
    }

    case 'fire': {
      const annualExpenses = num(inputs, 'annualExpenses');
      const currentAge = Math.round(num(inputs, 'currentAge'));
      const retirementAge = Math.round(num(inputs, 'retirementAge'));
      const lifeExpectancy = Math.round(num(inputs, 'lifeExpectancy'));
      const inflationPct = num(inputs, 'inflationPct');
      const postReturnPct = num(inputs, 'postReturnPct');
      const swrPct = num(inputs, 'swrPct');

      const yearsToRetire = retirementAge - currentAge;
      const retirementDuration = lifeExpectancy - retirementAge;
      const futureAnnualExpense = annualExpenses * Math.pow(1 + inflationPct / 100, yearsToRetire);

      const standardFire = futureAnnualExpense / (swrPct / 100);
      const leanFire = standardFire * 0.75;
      const fatFire = standardFire * 1.5;

      // Simulate drawdown starting from Standard FIRE corpus at retirementAge
      let bal = standardFire;
      let expense = futureAnnualExpense;
      let depletedAge: number | null = null;
      const series: SeriesPoint[] = [];
      const rows: TableRow[] = [];

      for (let i = 1; i <= retirementDuration; i++) {
        const age = retirementAge + i;
        const startBal = bal;
        const growth = startBal * (postReturnPct / 100);
        const draw = Math.min(startBal + growth, expense);
        bal = Math.max(0, startBal + growth - draw);
        if (bal <= 0.01 && depletedAge === null) depletedAge = age;

        series.push({
          label: `Age ${age}`,
          primary: Math.round(bal),
          secondary: Math.round(draw),
          total: Math.round(bal + draw),
        });
        rows.push({
          age: `Age ${age}`,
          annualExpense: Math.round(expense),
          portfolioGrowth: Math.round(growth),
          endingCorpus: Math.round(bal),
        });
        expense = expense * (1 + inflationPct / 100);
      }

      return {
        primaryMetric: {
          label: 'Standard FIRE Target Corpus',
          value: standardFire,
          format: 'currency',
          sublabel: `${(100 / swrPct).toFixed(1)}× future annual expenses at Age ${retirementAge}`,
          tone: depletedAge === null ? 'positive' : 'warning',
        },
        secondaryMetrics: [
          { label: 'Future Annual Expense', value: futureAnnualExpense, format: 'currency' },
          { label: 'Lean FIRE (75%)', value: leanFire, format: 'currency' },
          { label: 'Fat FIRE (150%)', value: fatFire, format: 'currency' },
          {
            label: 'Corpus Runway',
            value: depletedAge === null ? `Lasts past Age ${lifeExpectancy}` : `Depletes at Age ${depletedAge}`,
            format: 'text',
            tone: depletedAge === null ? 'positive' : 'warning',
          },
        ],
        breakdownTitle: 'FIRE Lifestyle Tiers Comparison',
        breakdown: [
          { label: 'Lean FIRE Baseline', value: leanFire, color: COLOR_SECONDARY },
          { label: 'Standard FIRE Buffer', value: standardFire - leanFire, color: COLOR_PRIMARY },
          { label: 'Fat FIRE Upgrade', value: fatFire - standardFire, color: COLOR_TERTIARY },
        ],
        series,
        seriesLabels: {
          title: 'Post-Retirement Corpus Drawdown Projection',
          primary: 'Remaining Corpus',
          secondary: 'Annual Expense Drawn',
          total: 'Corpus + Draw',
        },
        table: {
          title: 'Post-Retirement Drawdown Ledger (Starting with Standard FIRE)',
          columns: [
            { key: 'age', label: 'Age', align: 'left', format: 'text' },
            { key: 'annualExpense', label: 'Inflation-Adj. Expense', align: 'right', format: 'currency' },
            { key: 'portfolioGrowth', label: 'Portfolio Return', align: 'right', format: 'currency' },
            { key: 'endingCorpus', label: 'Ending Corpus', align: 'right', format: 'currency' },
          ],
          rows,
        },
        callout:
          depletedAge !== null
            ? {
                label: 'Longevity Risk Detected',
                text: `At ${inflationPct}% inflation and ${postReturnPct}% post-retirement return, a ${swrPct}% SWR depletes by Age ${depletedAge}. Consider lowering SWR to 3%–3.5%.`,
                tone: 'warning',
              }
            : undefined,
        errors: {},
      };
    }

    case 'gratuity': {
      const basic = num(inputs, 'monthlyBasic');
      const years = Math.round(num(inputs, 'yearsOfService'));
      const coverage = str(inputs, 'coverage', 'covered');

      const divisor = coverage === 'covered' ? 26 : 30;
      const gratuity = (15 * basic * years) / divisor;
      const taxExemptLimit = 2000000;
      const exemptPortion = Math.min(gratuity, taxExemptLimit);
      const taxablePortion = Math.max(0, gratuity - taxExemptLimit);

      const rows: TableRow[] = [5, 10, 15, 20, 25, 30].map((yr) => {
        const g = (15 * basic * yr) / divisor;
        return {
          tenure: `${yr} Years${yr === years ? ' (Selected)' : ''}`,
          payout: Math.round(g),
          exempt: Math.round(Math.min(g, taxExemptLimit)),
          taxable: Math.round(Math.max(0, g - taxExemptLimit)),
        };
      });

      return {
        primaryMetric: {
          label: 'Total Gratuity Payable',
          value: gratuity,
          format: 'currency',
          sublabel: `Calculated as (15 × Basic+DA × ${years}) ÷ ${divisor}`,
          tone: 'positive',
        },
        secondaryMetrics: [
          { label: 'Tax-Exempt Portion', value: exemptPortion, format: 'currency', tone: 'positive' },
          { label: 'Taxable Portion (> ₹20L)', value: taxablePortion, format: 'currency', tone: taxablePortion > 0 ? 'warning' : 'neutral' },
          { label: 'Gratuity per Service Year', value: gratuity / years, format: 'currency' },
          { label: 'Eligible Tenure', value: years, format: 'years' },
        ],
        breakdownTitle: 'Tax Exemption Breakdown',
        breakdown: [
          { label: 'Tax-Exempt Gratuity', value: exemptPortion, color: COLOR_POSITIVE },
          ...(taxablePortion > 0 ? [{ label: 'Taxable Excess', value: taxablePortion, color: COLOR_TERTIARY }] : []),
        ],
        table: {
          title: 'Gratuity Progression Across Service Milestones',
          columns: [
            { key: 'tenure', label: 'Service Tenure', align: 'left', format: 'text' },
            { key: 'payout', label: 'Total Gratuity', align: 'right', format: 'currency' },
            { key: 'exempt', label: 'Tax Exempt', align: 'right', format: 'currency' },
            { key: 'taxable', label: 'Taxable Excess', align: 'right', format: 'currency' },
          ],
          rows,
        },
        errors: {},
      };
    }

    // =========================================================================
    // 6. TAX, SALARY & PERSONAL FINANCE
    // =========================================================================
    case 'income-tax': {
      const gross = num(inputs, 'grossIncome');
      const d80c = num(inputs, 'deduction80C');
      const d80d = num(inputs, 'deduction80D');
      const hraOther = num(inputs, 'hraAndOther');

      const newReg = computeNewRegimeTaxFY26(gross);
      const oldReg = computeOldRegimeTax(gross, d80c, d80d, hraOther);

      const isTie = Math.abs(oldReg.totalTax - newReg.totalTax) < 0.01;
      const newIsBetter = newReg.totalTax <= oldReg.totalTax;
      const bestTax = newIsBetter ? newReg.totalTax : oldReg.totalTax;
      const savings = isTie ? 0 : Math.abs(oldReg.totalTax - newReg.totalTax);
      const effectiveRate = gross > 0 ? (bestTax / gross) * 100 : 0;
      const monthlyTakeHome = (gross - bestTax) / 12;

      return {
        primaryMetric: {
          label: isTie
            ? 'Income Tax Payable (Both Regimes Equal)'
            : newIsBetter
            ? 'New Regime Tax (Recommended)'
            : 'Old Regime Tax (Recommended)',
          value: bestTax,
          format: 'currency',
          sublabel:
            savings > 0
              ? `Saves ${formatCurrency(savings, currency)} compared to ${newIsBetter ? 'Old' : 'New'} Regime`
              : 'Both regimes yield identical tax liability',
          tone: bestTax === 0 ? 'positive' : 'neutral',
        },
        secondaryMetrics: [
          { label: 'New Regime Tax (FY25-26)', value: newReg.totalTax, format: 'currency' },
          { label: 'Old Regime Tax', value: oldReg.totalTax, format: 'currency' },
          { label: 'Effective Tax Rate', value: effectiveRate, format: 'percent' },
          { label: 'Est. Monthly In-Hand', value: monthlyTakeHome, format: 'currency', tone: 'positive' },
        ],
        breakdownTitle: isTie
          ? 'Gross Income Split'
          : `Gross Income Split (${newIsBetter ? 'New' : 'Old'} Regime)`,
        breakdown: [
          { label: 'Net Post-Tax Income', value: Math.max(0, gross - bestTax), color: COLOR_PRIMARY },
          { label: 'Total Income Tax + Cess', value: bestTax, color: COLOR_TERTIARY },
        ],
        table: {
          title: 'Side-by-Side Regime Comparison (FY 2025-26)',
          columns: [
            { key: 'component', label: 'Component', align: 'left', format: 'text' },
            { key: 'newRegime', label: 'New Tax Regime', align: 'right', format: 'currency' },
            { key: 'oldRegime', label: 'Old Tax Regime', align: 'right', format: 'currency' },
          ],
          rows: [
            { component: 'Gross Annual Income', newRegime: gross, oldRegime: gross },
            { component: 'Standard Deduction', newRegime: newReg.stdDeduction, oldRegime: oldReg.stdDeduction },
            { component: 'Chapter VI-A & HRA Deductions', newRegime: 0, oldRegime: oldReg.totalDeductions - oldReg.stdDeduction },
            { component: 'Net Taxable Income', newRegime: newReg.taxableIncome, oldRegime: oldReg.taxableIncome },
            { component: 'Tax Before Rebate', newRegime: Math.round(newReg.slabTax), oldRegime: Math.round(oldReg.slabTax) },
            { component: 'Section 87A Rebate / Relief', newRegime: Math.round(newReg.rebate), oldRegime: Math.round(oldReg.rebate) },
            { component: 'Health & Education Cess (4%)', newRegime: Math.round(newReg.cess), oldRegime: Math.round(oldReg.cess) },
            { component: 'Total Tax Payable', newRegime: Math.round(newReg.totalTax), oldRegime: Math.round(oldReg.totalTax) },
          ],
        },
        callout: {
          label: isTie
            ? 'Equal Tax Liability'
            : newIsBetter
            ? 'Recommendation: New Regime'
            : 'Recommendation: Old Regime',
          text:
            savings === 0
              ? 'Both tax regimes result in the exact same liability for this income and deduction profile.'
              : newIsBetter
              ? `New Regime lowers your annual tax bill without requiring lock-in deductions.`
              : `Your combined deductions exceed the breakeven threshold, making Old Regime more tax-efficient.`,
          tone: 'positive',
        },
        errors: {},
      };
    }

    case 'hra': {
      const basic = num(inputs, 'basicSalary');
      const hraReceived = num(inputs, 'hraReceived');
      const rentPaid = num(inputs, 'rentPaid');
      const cityType = str(inputs, 'cityType', 'metro');

      const rule1 = hraReceived;
      const rule2 = Math.max(0, rentPaid - 0.1 * basic);
      const cityPct = cityType === 'metro' ? 0.5 : 0.4;
      const rule3 = basic * cityPct;

      const exemptHra = Math.min(rule1, rule2, rule3);
      const taxableHra = Math.max(0, hraReceived - exemptHra);

      const limitingRule =
        exemptHra === rule2
          ? 'Rent Paid minus 10% of Basic'
          : exemptHra === rule1
          ? 'Actual HRA Received'
          : `${cityPct * 100}% of Basic Salary (${cityType === 'metro' ? 'Metro' : 'Non-Metro'})`;

      return {
        primaryMetric: {
          label: 'Tax-Exempt HRA (Annual)',
          value: exemptHra,
          format: 'currency',
          sublabel: `Capped by: ${limitingRule}`,
          tone: 'positive',
        },
        secondaryMetrics: [
          { label: 'Taxable HRA (Annual)', value: taxableHra, format: 'currency', tone: taxableHra > 0 ? 'warning' : 'positive' },
          { label: 'Monthly Exempt HRA', value: exemptHra / 12, format: 'currency' },
          { label: 'Exemption Ratio', value: hraReceived > 0 ? (exemptHra / hraReceived) * 100 : 0, format: 'percent' },
          { label: '10% Basic Rent Threshold', value: 0.1 * basic, format: 'currency' },
        ],
        breakdownTitle: 'HRA Taxability Split',
        breakdown: [
          { label: 'Exempt HRA', value: exemptHra, color: COLOR_POSITIVE },
          { label: 'Taxable HRA', value: taxableHra, color: COLOR_TERTIARY },
        ],
        table: {
          title: 'Section 10(13A) Three-Rule Evaluation (Lowest Applies)',
          columns: [
            { key: 'rule', label: 'Statutory Condition', align: 'left', format: 'text' },
            { key: 'computed', label: 'Computed Limit', align: 'right', format: 'currency' },
            { key: 'status', label: 'Result', align: 'left', format: 'text' },
          ],
          rows: [
            {
              rule: '1. Actual HRA Received from Employer',
              computed: Math.round(rule1),
              status: exemptHra === rule1 ? 'Binding Minimum' : 'Exceeds Minimum',
            },
            {
              rule: '2. Actual Rent Paid − 10% of Basic + DA',
              computed: Math.round(rule2),
              status: exemptHra === rule2 ? 'Binding Minimum' : 'Exceeds Minimum',
            },
            {
              rule: `3. ${cityPct * 100}% of Basic + DA (${cityType === 'metro' ? 'Metro' : 'Non-Metro'})`,
              computed: Math.round(rule3),
              status: exemptHra === rule3 ? 'Binding Minimum' : 'Exceeds Minimum',
            },
          ],
        },
        errors: {},
      };
    }

    case 'inflation': {
      const currentCost = num(inputs, 'currentCost');
      const inflationPct = num(inputs, 'inflationPct');
      const years = Math.round(num(inputs, 'years'));

      const futureCost = currentCost * Math.pow(1 + inflationPct / 100, years);
      const realValue = currentCost / Math.pow(1 + inflationPct / 100, years);
      const purchasingPowerLost = currentCost - realValue;
      const cumulativeInflation = ((futureCost - currentCost) / currentCost) * 100;

      const series: SeriesPoint[] = [];
      const rows: TableRow[] = [];
      for (let y = 1; y <= years; y++) {
        const fc = currentCost * Math.pow(1 + inflationPct / 100, y);
        const rv = currentCost / Math.pow(1 + inflationPct / 100, y);
        series.push({
          label: `Yr ${y}`,
          primary: Math.round(currentCost),
          secondary: Math.round(fc - currentCost),
          total: Math.round(fc),
        });
        rows.push({
          year: `Year ${y}`,
          futureCost: Math.round(fc),
          costIncrease: Math.round(fc - currentCost),
          realPower: Math.round(rv),
        });
      }

      return {
        primaryMetric: {
          label: `Future Cost After ${years} Years`,
          value: futureCost,
          format: 'currency',
          sublabel: `Cumulative price increase of ${cumulativeInflation.toFixed(1)}%`,
          tone: 'warning',
        },
        secondaryMetrics: [
          { label: 'Today’s Cost', value: currentCost, format: 'currency' },
          { label: 'Real Value of Same Cash', value: realValue, format: 'currency' },
          { label: 'Purchasing Power Eroded', value: purchasingPowerLost, format: 'currency', tone: 'negative' },
          { label: 'Cost Multiplier', value: futureCost / currentCost, format: 'multiplier' },
        ],
        breakdownTitle: 'Purchasing Power Retention vs Erosion',
        breakdown: [
          { label: 'Retained Purchasing Power', value: realValue, color: COLOR_PRIMARY },
          { label: 'Eroded by Inflation', value: purchasingPowerLost, color: COLOR_NEGATIVE },
        ],
        series,
        seriesLabels: {
          title: 'Future Cost Escalation Over Time',
          primary: 'Today’s Base Cost',
          secondary: 'Inflation Addition',
          total: 'Future Equivalent Cost',
        },
        table: {
          title: 'Year-by-Year Inflation Impact',
          columns: [
            { key: 'year', label: 'Year', align: 'left', format: 'text' },
            { key: 'futureCost', label: 'Future Equivalent Cost', align: 'right', format: 'currency' },
            { key: 'costIncrease', label: 'Inflation Added', align: 'right', format: 'currency' },
            { key: 'realPower', label: 'Real Value of Original Cash', align: 'right', format: 'currency' },
          ],
          rows,
        },
        errors: {},
      };
    }

    // =========================================================================
    // 7. BUSINESS & CORPORATE FINANCE
    // =========================================================================
    case 'gst': {
      const amount = num(inputs, 'amount');
      const taxRate = num(inputs, 'taxRate');
      const mode = str(inputs, 'mode', 'exclusive');

      let baseAmount = amount;
      let totalTax = 0;
      let grossAmount = amount;

      if (mode === 'exclusive') {
        baseAmount = amount;
        totalTax = amount * (taxRate / 100);
        grossAmount = baseAmount + totalTax;
      } else {
        grossAmount = amount;
        baseAmount = amount / (1 + taxRate / 100);
        totalTax = grossAmount - baseAmount;
      }

      const cgst = totalTax / 2;
      const sgst = totalTax / 2;

      return {
        primaryMetric: {
          label: mode === 'exclusive' ? 'Gross Invoice Total' : 'Net Base Price (Excl. GST)',
          value: mode === 'exclusive' ? grossAmount : baseAmount,
          format: 'currency',
          sublabel: `${taxRate}% GST (${(taxRate / 2).toFixed(1)}% CGST + ${(taxRate / 2).toFixed(1)}% SGST)`,
        },
        secondaryMetrics: [
          { label: 'Net Base Price', value: baseAmount, format: 'currency' },
          { label: 'Total GST / Tax', value: totalTax, format: 'currency' },
          { label: `CGST (${(taxRate / 2).toFixed(1)}%)`, value: cgst, format: 'currency' },
          { label: `SGST (${(taxRate / 2).toFixed(1)}%)`, value: sgst, format: 'currency' },
        ],
        breakdownTitle: 'Invoice Composition',
        breakdown: [
          { label: 'Taxable Base Value', value: baseAmount, color: COLOR_PRIMARY },
          { label: 'CGST', value: cgst, color: COLOR_SECONDARY },
          { label: 'SGST', value: sgst, color: COLOR_TERTIARY },
        ],
        table: {
          title: 'Invoice Tax Summary Across Standard GST Slabs',
          columns: [
            { key: 'slab', label: 'GST Slab', align: 'left', format: 'text' },
            { key: 'base', label: 'Base Price', align: 'right', format: 'currency' },
            { key: 'cgst', label: 'CGST', align: 'right', format: 'currency' },
            { key: 'sgst', label: 'SGST', align: 'right', format: 'currency' },
            { key: 'gross', label: 'Total Invoice', align: 'right', format: 'currency' },
          ],
          rows: [5, 12, 18, 28].map((r) => {
            const b = mode === 'exclusive' ? amount : amount / (1 + r / 100);
            const t = mode === 'exclusive' ? amount * (r / 100) : amount - b;
            return {
              slab: `${r}% GST${r === taxRate ? ' (Selected)' : ''}`,
              base: Math.round(b),
              cgst: Math.round(t / 2),
              sgst: Math.round(t / 2),
              gross: Math.round(b + t),
            };
          }),
        },
        errors: {},
      };
    }

    case 'margin-breakeven': {
      const unitCost = num(inputs, 'unitCost');
      const sellingPrice = num(inputs, 'sellingPrice');
      const fixedCosts = num(inputs, 'fixedCosts');
      const monthlyUnits = num(inputs, 'monthlyUnits');

      const unitProfit = sellingPrice - unitCost;
      const marginPct = (unitProfit / sellingPrice) * 100;
      const markupPct = (unitProfit / unitCost) * 100;

      const breakevenUnits = unitProfit > 0 ? Math.ceil(fixedCosts / unitProfit) : Infinity;
      const breakevenRevenue = Number.isFinite(breakevenUnits) ? breakevenUnits * sellingPrice : Infinity;

      const monthlyRevenue = sellingPrice * monthlyUnits;
      const monthlyVarCost = unitCost * monthlyUnits;
      const monthlyNetProfit = monthlyRevenue - monthlyVarCost - fixedCosts;

      const volumeMultipliers = [0.5, 0.75, 1, 1.25, 1.5, 2];
      const rows: TableRow[] = volumeMultipliers.map((mult) => {
        const u = Math.max(1, Math.round(monthlyUnits * mult));
        const rev = u * sellingPrice;
        const totCost = fixedCosts + u * unitCost;
        const profit = rev - totCost;
        return {
          volume: `${u.toLocaleString()} units${mult === 1 ? ' (Target)' : ''}`,
          revenue: Math.round(rev),
          totalCost: Math.round(totCost),
          netProfit: Math.round(profit),
          netMargin: rev > 0 ? (profit / rev) * 100 : 0,
        };
      });

      return {
        primaryMetric: {
          label: 'Gross Profit Margin',
          value: marginPct,
          format: 'percent',
          sublabel:
            unitProfit > 0
              ? `Markup: ${markupPct.toFixed(1)}% · Breakeven at ${breakevenUnits.toLocaleString()} units/mo`
              : 'Selling price is at or below unit variable cost',
          tone: unitProfit > 0 ? 'positive' : 'negative',
        },
        secondaryMetrics: [
          { label: 'Unit Contribution', value: unitProfit, format: 'currency', tone: unitProfit > 0 ? 'positive' : 'negative' },
          { label: 'Markup on Cost', value: markupPct, format: 'percent' },
          {
            label: 'Breakeven Revenue',
            value: Number.isFinite(breakevenRevenue) ? breakevenRevenue : 'Unreachable',
            format: Number.isFinite(breakevenRevenue) ? 'currency' : 'text',
          },
          {
            label: 'Monthly Net Profit',
            value: monthlyNetProfit,
            format: 'currency',
            tone: monthlyNetProfit >= 0 ? 'positive' : 'negative',
          },
        ],
        breakdownTitle: 'Monthly Revenue Breakdown',
        breakdown: [
          { label: 'Variable Costs', value: monthlyVarCost, color: COLOR_SECONDARY },
          { label: 'Fixed Overheads', value: fixedCosts, color: COLOR_TERTIARY },
          ...(monthlyNetProfit > 0
            ? [{ label: 'Operating Net Profit', value: monthlyNetProfit, color: COLOR_POSITIVE }]
            : []),
        ],
        table: {
          title: 'Operating Leverage & Volume Sensitivity',
          columns: [
            { key: 'volume', label: 'Monthly Volume', align: 'left', format: 'text' },
            { key: 'revenue', label: 'Revenue', align: 'right', format: 'currency' },
            { key: 'totalCost', label: 'Total Costs', align: 'right', format: 'currency' },
            { key: 'netProfit', label: 'Net Profit / Loss', align: 'right', format: 'currency' },
            { key: 'netMargin', label: 'Net Margin', align: 'right', format: 'percent' },
          ],
          rows,
        },
        errors: {},
      };
    }

    case 'npv-irr': {
      const initialOutlay = num(inputs, 'initialOutlay');
      const discountRate = num(inputs, 'discountRate');
      const year1Cf = num(inputs, 'year1CashFlow');
      const growthPct = num(inputs, 'growthPct');
      const years = Math.round(num(inputs, 'years'));

      const cashFlows: number[] = [-initialOutlay];
      let pvInflows = 0;
      let cumUndiscounted = -initialOutlay;
      let cumDiscounted = -initialOutlay;
      let simplePayback: number | null = null;
      let discountedPayback: number | null = null;

      const series: SeriesPoint[] = [];
      const rows: TableRow[] = [];

      for (let t = 1; t <= years; t++) {
        const cf = year1Cf * Math.pow(1 + growthPct / 100, t - 1);
        cashFlows.push(cf);
        const pv = cf / Math.pow(1 + discountRate / 100, t);
        pvInflows += pv;

        const prevUndisc = cumUndiscounted;
        cumUndiscounted += cf;
        if (prevUndisc < 0 && cumUndiscounted >= 0 && simplePayback === null) {
          simplePayback = t - 1 + Math.abs(prevUndisc) / cf;
        }

        const prevDisc = cumDiscounted;
        cumDiscounted += pv;
        if (prevDisc < 0 && cumDiscounted >= 0 && discountedPayback === null) {
          discountedPayback = t - 1 + Math.abs(prevDisc) / pv;
        }

        series.push({
          label: `Yr ${t}`,
          primary: Math.round(pv),
          secondary: Math.round(Math.max(0, cf - pv)),
          total: Math.round(cf),
        });
        rows.push({
          year: `Year ${t}`,
          cashFlow: Math.round(cf),
          pvCashFlow: Math.round(pv),
          cumPv: Math.round(cumDiscounted),
        });
      }

      const npv = pvInflows - initialOutlay;
      const pi = pvInflows / initialOutlay;
      const irr = solveIrr(cashFlows);

      return {
        primaryMetric: {
          label: 'Net Present Value (NPV)',
          value: npv,
          format: 'currency',
          sublabel:
            npv >= 0
              ? `Accept Project · Creates positive value above ${discountRate}% WACC`
              : `Reject Project · Falls short of ${discountRate}% required hurdle rate`,
          tone: npv >= 0 ? 'positive' : 'negative',
        },
        secondaryMetrics: [
          {
            label: 'Internal Rate of Return (IRR)',
            value: irr !== null ? irr : 'N/A',
            format: irr !== null ? 'percent' : 'text',
            tone: irr !== null && irr >= discountRate ? 'positive' : 'warning',
          },
          { label: 'Profitability Index (PI)', value: pi, format: 'multiplier' },
          {
            label: 'Simple Payback',
            value: simplePayback !== null ? simplePayback : `> ${years} yrs`,
            format: simplePayback !== null ? 'years' : 'text',
          },
          { label: 'PV of Cash Inflows', value: pvInflows, format: 'currency' },
        ],
        breakdownTitle: 'Outlay vs Present Value of Inflows',
        breakdown: [
          { label: 'Initial Capital Outlay', value: initialOutlay, color: COLOR_SECONDARY },
          { label: 'PV of Future Inflows', value: pvInflows, color: npv >= 0 ? COLOR_POSITIVE : COLOR_NEGATIVE },
        ],
        series,
        seriesLabels: {
          title: 'Nominal vs Discounted Present Value Cash Flows',
          primary: 'Present Value (PV)',
          secondary: 'Time Discount Effect',
          total: 'Nominal Cash Flow',
        },
        table: {
          title: 'Discounted Cash Flow (DCF) Valuation Schedule',
          columns: [
            { key: 'year', label: 'Period', align: 'left', format: 'text' },
            { key: 'cashFlow', label: 'Nominal Cash Flow', align: 'right', format: 'currency' },
            { key: 'pvCashFlow', label: 'Discounted PV', align: 'right', format: 'currency' },
            { key: 'cumPv', label: 'Cumulative Net PV', align: 'right', format: 'currency' },
          ],
          rows,
        },
        callout: {
          label: npv >= 0 ? 'Decision: Value Accretive' : 'Decision: Value Dilutive',
          text:
            npv >= 0
              ? `Discounted inflows exceed capital outlay with a Profitability Index of ${pi.toFixed(2)}×${discountedPayback ? ` and discounted payback in ${discountedPayback.toFixed(1)} years` : ''}.`
              : `Present value of cash flows does not recover the initial capital outlay at a ${discountRate}% hurdle rate.`,
          tone: npv >= 0 ? 'positive' : 'negative',
        },
        errors: {},
      };
    }

    default:
      return {
        primaryMetric: { label: 'Unsupported Calculator', value: '—', format: 'text' },
        secondaryMetrics: [],
        breakdown: [],
        breakdownTitle: 'Breakdown',
        errors: { general: `Unknown calculator: ${calculatorId}` },
      };
  }
}
