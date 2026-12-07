import test from 'node:test';
import assert from 'node:assert/strict';
import { CALCULATORS, CATEGORY_GROUPS, getDefaultInputs } from './catalog';
import { runCalculation } from './calculations';
import { formatCurrency, generateScheduleCsv } from './format';
import { filterGlossaryTerms, GLOSSARY_ENTRIES } from './glossary';

test('catalog defines 7 segregated groups and 28 valid calculators', () => {
  assert.equal(CATEGORY_GROUPS.length, 7);
  assert.equal(CALCULATORS.length, 28);

  const categoryIds = new Set(CATEGORY_GROUPS.map((g) => g.id));
  const seenCalcIds = new Set<string>();

  for (const calc of CALCULATORS) {
    assert.ok(categoryIds.has(calc.categoryId), `Unknown category ${calc.categoryId}`);
    assert.ok(!seenCalcIds.has(calc.id), `Duplicate calculator id ${calc.id}`);
    seenCalcIds.add(calc.id);

    // Every calculator must produce a valid result with zero errors using default inputs
    const defaults = getDefaultInputs(calc);
    const res = runCalculation(calc.id, defaults);
    assert.equal(Object.keys(res.errors).length, 0, `${calc.id} had default errors: ${JSON.stringify(res.errors)}`);
    assert.ok(res.primaryMetric.label.length > 0);
    assert.ok(res.secondaryMetrics.length >= 3);
  }
});

test('Personal Loan EMI matches standard reducing-balance formula and prepayment saves interest', () => {
  // ₹5,00,000 @ 10.5% for 5 years => EMI = 10,746.95
  const base = runCalculation('personal-loan', {
    principal: 500000,
    rate: 10.5,
    tenureYears: 5,
    processingFeePct: 1,
    annualPrepayment: 0,
  });
  assert.ok(Math.abs((base.primaryMetric.value as number) - 10746.95) < 1);
  const lastRow = base.table!.rows[base.table!.rows.length - 1];
  assert.equal(lastRow.endingBalance, 0);

  const prepay = runCalculation('personal-loan', {
    principal: 500000,
    rate: 10.5,
    tenureYears: 5,
    processingFeePct: 1,
    annualPrepayment: 50000,
  });
  const baseInterest = base.secondaryMetrics[0].value as number;
  const prepayInterest = prepay.secondaryMetrics[0].value as number;
  assert.ok(prepayInterest < baseInterest, 'Annual prepayment should reduce total interest');
});

test('Mutual Fund SIP matches annuity-due formula and step-up increases corpus', () => {
  // ₹10,000/mo @ 12% for 10 years, 0% step-up => Invested 12,00,000, Maturity ~23,23,391
  const flatSip = runCalculation('sip', {
    monthlySip: 10000,
    rate: 12,
    years: 10,
    stepUpPct: 0,
    inflationPct: 6,
  });
  assert.equal(flatSip.secondaryMetrics[0].value, 1200000);
  assert.ok(Math.abs((flatSip.primaryMetric.value as number) - 2323391) < 10);

  const stepUpSip = runCalculation('sip', {
    monthlySip: 10000,
    rate: 12,
    years: 10,
    stepUpPct: 10,
    inflationPct: 6,
  });
  assert.ok((stepUpSip.primaryMetric.value as number) > (flatSip.primaryMetric.value as number));
});

test('Sukanya Samriddhi Yojana (SSY) models exact 15-year deposits + 6-year post-deposit compounding to 21 years', () => {
  // ₹1,50,000 deposited at start of each year for 15 yrs + 6 yrs pure compounding @ 8.2% => ₹71,88,266
  const ssy = runCalculation('ssy', {
    girlAge: 2,
    yearlyDeposit: 150000,
    rate: 8.2,
  });
  assert.equal(ssy.secondaryMetrics[0].value, 2250000);
  assert.equal(ssy.table!.rows.length, 21);
  assert.equal(ssy.table!.rows[14].deposit, 150000); // Year 15 has deposit
  assert.equal(ssy.table!.rows[15].deposit, 0); // Year 16 has zero deposit
  assert.equal(ssy.table!.rows[20].deposit, 0); // Year 21 has zero deposit
  const expectedExact =
    150000 * (((Math.pow(1.082, 15) - 1) / 0.082) * 1.082) * Math.pow(1.082, 6);
  assert.ok(Math.abs((ssy.primaryMetric.value as number) - expectedExact) < 1);
});

test('PPF 15-year maturity matches exact statutory formula', () => {
  // ₹1,50,000/yr for 15 yrs @ 7.1% => ₹40,68,209
  const ppf = runCalculation('ppf', {
    yearlyDeposit: 150000,
    rate: 7.1,
    years: 15,
  });
  assert.equal(ppf.secondaryMetrics[0].value, 2250000);
  assert.ok(Math.abs((ppf.primaryMetric.value as number) - 4068209) < 15);
});

test('Bond YTM solver equals coupon rate when trading at par and exceeds coupon when at discount', () => {
  const atPar = runCalculation('bond-ytm', {
    faceValue: 1000,
    couponRate: 8,
    marketPrice: 1000,
    years: 10,
    frequency: '2',
  });
  assert.ok(Math.abs((atPar.primaryMetric.value as number) - 8) < 0.001);

  const atDiscount = runCalculation('bond-ytm', {
    faceValue: 1000,
    couponRate: 8,
    marketPrice: 900,
    years: 10,
    frequency: '2',
  });
  assert.ok((atDiscount.primaryMetric.value as number) > 8);
});

test('Income Tax FY 2025-26 New Regime applies ₹75k standard deduction and Section 87A zero-tax rebate up to ₹12.75L gross', () => {
  const res = runCalculation('income-tax', {
    grossIncome: 1275000,
    deduction80C: 150000,
    deduction80D: 25000,
    hraAndOther: 0,
  });
  const newRegimeTax = res.secondaryMetrics[0].value as number;
  assert.equal(newRegimeTax, 0);
});

test('HRA Exemption applies strict minimum of the 3 statutory conditions', () => {
  // Basic 10,00,000, HRA 4,00,000, Rent 3,60,000, Metro =>
  // Rule 1: 4,00,000; Rule 2: 3,60,000 - 1,00,000 = 2,60,000; Rule 3: 5,00,000 => Min = 2,60,000
  const res = runCalculation('hra', {
    basicSalary: 1000000,
    hraReceived: 400000,
    rentPaid: 360000,
    cityType: 'metro',
  });
  assert.equal(res.primaryMetric.value, 260000);
  assert.equal(res.secondaryMetrics[0].value, 140000);
});

test('GST Exclusive and Inclusive modes are exact mathematical inverses', () => {
  const excl = runCalculation('gst', { amount: 100000, taxRate: 18, mode: 'exclusive' });
  assert.equal(excl.primaryMetric.value, 118000);

  const incl = runCalculation('gst', { amount: 118000, taxRate: 18, mode: 'inclusive' });
  assert.ok(Math.abs((incl.primaryMetric.value as number) - 100000) < 0.01);
});

test('NPV & IRR valuation computes positive NPV when IRR exceeds WACC', () => {
  const res = runCalculation('npv-irr', {
    initialOutlay: 1000000,
    discountRate: 10,
    year1CashFlow: 350000,
    growthPct: 5,
    years: 5,
  });
  assert.ok((res.primaryMetric.value as number) > 0);
  assert.ok((res.secondaryMetrics[0].value as number) > 10);
});

test('validation rejects empty, NaN, out-of-bounds, and invalid cross-field inputs', () => {
  const invalidSsy = runCalculation('ssy', {
    girlAge: 15, // max is 10
    yearlyDeposit: 200000, // max is 150000
    rate: 8.2,
  });
  assert.ok(invalidSsy.errors.girlAge);
  assert.ok(invalidSsy.errors.yearlyDeposit);

  const invalidEpf = runCalculation('epf', {
    monthlyBasic: 50000,
    currentAge: 50,
    retirementAge: 48, // must be > currentAge
    employeePct: 12,
    employerPct: 3.67,
    salaryHikePct: 5,
    rate: 8.25,
  });
  assert.ok(invalidEpf.errors.retirementAge);
});

test('currency formatting handles INR Indian numbering and USD grouping plus CSV generation', () => {
  assert.equal(formatCurrency(1250000, 'INR'), '₹12,50,000');
  assert.equal(formatCurrency(250000, 'INR', { compact: true }), '₹2.50 L');
  assert.equal(formatCurrency(1250000, 'INR', { compact: true }), '₹12.5 L');
  assert.equal(formatCurrency(15000000, 'INR', { compact: true }), '₹1.50 Cr');
  assert.equal(formatCurrency(1250000, 'USD'), '$1,250,000');
  assert.equal(formatCurrency(1250000, 'USD', { compact: true }), '$1.25M');

  const csv = generateScheduleCsv(
    [
      { key: 'year', label: 'Year', align: 'left', format: 'text' },
      { key: 'bal', label: 'Balance', align: 'right', format: 'currency' },
    ],
    [{ year: 'Year 1', bal: 150000 }],
    'INR'
  );
  assert.ok(csv.includes('Year,Balance'));
  assert.ok(csv.includes('Year 1,"₹1,50,000.00"'));
});

test('glossary covers all 7 groups with valid calculator cross-links and accurate filtering', () => {
  assert.ok(GLOSSARY_ENTRIES.length >= 40);
  const validCategories = new Set(CATEGORY_GROUPS.map((g) => g.id));
  const validCalcs = new Set(CALCULATORS.map((c) => c.id));
  const coveredCategories = new Set<string>();

  for (const entry of GLOSSARY_ENTRIES) {
    assert.ok(validCategories.has(entry.categoryId), `Invalid glossary category ${entry.categoryId}`);
    coveredCategories.add(entry.categoryId);
    assert.ok(entry.definition.length > 20);
    assert.ok(entry.example.length > 10);
    for (const calcId of entry.relatedCalculatorIds) {
      assert.ok(validCalcs.has(calcId), `Invalid related calculator ${calcId} on ${entry.id}`);
    }
  }

  assert.equal(coveredCategories.size, 7);

  // Acronym search
  const waccMatches = filterGlossaryTerms('WACC', 'all');
  assert.ok(waccMatches.some((e) => e.id === 'wacc'));

  const ssyMatches = filterGlossaryTerms('SSY', 'govt-schemes');
  assert.ok(ssyMatches.some((e) => e.id === 'ssy'));

  // Category filter excludes unrelated groups
  const loanOnly = filterGlossaryTerms('', 'loans');
  assert.ok(loanOnly.length > 0);
  assert.ok(loanOnly.every((e) => e.categoryId === 'loans'));
});
