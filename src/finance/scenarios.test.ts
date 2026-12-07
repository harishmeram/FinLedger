import test from 'node:test';
import assert from 'node:assert/strict';
import { CALCULATORS, getDefaultInputs } from './catalog';
import { runCalculation } from './calculations';
import { formatCurrency, formatMetricValue } from './format';
import { CalculationResult, InputValues } from './types';

function assertResultWellFormed(calcId: string, res: CalculationResult, scenarioLabel: string) {
  assert.equal(
    Object.keys(res.errors).length,
    0,
    `[${calcId} :: ${scenarioLabel}] Unexpected errors: ${JSON.stringify(res.errors)}`
  );

  const checkMetricVal = (val: number | string, label: string) => {
    if (typeof val === 'number') {
      assert.ok(
        Number.isFinite(val),
        `[${calcId} :: ${scenarioLabel}] Metric "${label}" is not finite: ${val}`
      );
    } else {
      assert.ok(val.length > 0, `[${calcId} :: ${scenarioLabel}] Metric "${label}" is empty string`);
      assert.ok(
        !val.includes('NaN') && !val.includes('Infinity'),
        `[${calcId} :: ${scenarioLabel}] Metric "${label}" contains NaN/Infinity: ${val}`
      );
    }
  };

  checkMetricVal(res.primaryMetric.value, res.primaryMetric.label);
  if (res.primaryMetric.sublabel) {
    assert.ok(
      !res.primaryMetric.sublabel.includes('NaN') && !res.primaryMetric.sublabel.includes('Infinity'),
      `[${calcId} :: ${scenarioLabel}] Sublabel has NaN/Infinity: ${res.primaryMetric.sublabel}`
    );
  }

  for (const m of res.secondaryMetrics) {
    checkMetricVal(m.value, m.label);
  }

  for (const slice of res.breakdown) {
    assert.ok(
      Number.isFinite(slice.value),
      `[${calcId} :: ${scenarioLabel}] Breakdown "${slice.label}" is not finite: ${slice.value}`
    );
    assert.ok(
      slice.value >= -0.01,
      `[${calcId} :: ${scenarioLabel}] Breakdown "${slice.label}" is negative: ${slice.value}`
    );
  }

  if (res.series) {
    for (const pt of res.series) {
      assert.ok(Number.isFinite(pt.primary), `[${calcId} :: ${scenarioLabel}] series.primary non-finite`);
      assert.ok(Number.isFinite(pt.secondary), `[${calcId} :: ${scenarioLabel}] series.secondary non-finite`);
      assert.ok(Number.isFinite(pt.total), `[${calcId} :: ${scenarioLabel}] series.total non-finite`);
    }
  }

  if (res.table) {
    for (const row of res.table.rows) {
      for (const col of res.table.columns) {
        const cell = row[col.key];
        assert.notEqual(
          cell,
          undefined,
          `[${calcId} :: ${scenarioLabel}] Missing table cell "${col.key}"`
        );
        if (typeof cell === 'number') {
          assert.ok(
            Number.isFinite(cell),
            `[${calcId} :: ${scenarioLabel}] Table cell "${col.key}" non-finite: ${cell}`
          );
        } else if (typeof cell === 'string') {
          assert.ok(
            !cell.includes('NaN') && !cell.includes('Infinity'),
            `[${calcId} :: ${scenarioLabel}] Table cell "${col.key}" has NaN/Infinity: ${cell}`
          );
        }
      }
    }
  }
}

function getMetric(res: CalculationResult, labelPrefix: string): number | string {
  if (res.primaryMetric.label.startsWith(labelPrefix)) return res.primaryMetric.value;
  const found = res.secondaryMetrics.find((m) => m.label.startsWith(labelPrefix));
  assert.ok(found, `Metric starting with "${labelPrefix}" not found in result`);
  return found.value;
}

// ============================================================================
// 0. UNIVERSAL BOUNDARY & INVARIANT SWEEP ACROSS ALL 28 CALCULATORS
// ============================================================================
test('ALL 28 calculators handle default, minimum, and maximum valid boundary scenarios without NaN/Infinity', () => {
  for (const calc of CALCULATORS) {
    // 1) Defaults
    const defRes = runCalculation(calc.id, getDefaultInputs(calc));
    assertResultWellFormed(calc.id, defRes, 'defaults');

    // 2) Min boundaries (fixing known cross-field constraints)
    const minInputs: InputValues = {};
    for (const f of calc.fields) {
      minInputs[f.id] = f.type === 'segmented' ? f.options![0].value : (f.min ?? 0);
    }
    if (calc.id === 'compound-interest') {
      // Keep principal min=0, monthlyContribution > 0 for valid scenario
      minInputs.monthlyContribution = 1000;
    }
    if (calc.id === 'epf' || calc.id === 'nps') {
      minInputs.currentAge = 20;
      minInputs.retirementAge = 45;
    }
    if (calc.id === 'fire') {
      minInputs.currentAge = 20;
      minInputs.retirementAge = 25;
      minInputs.lifeExpectancy = 65;
    }
    if (calc.id === 'car-loan') {
      minInputs.vehiclePrice = 100000;
      minInputs.downPayment = 0;
      minInputs.tradeIn = 0;
    }
    const minRes = runCalculation(calc.id, minInputs);
    assertResultWellFormed(calc.id, minRes, 'min-boundary');

    // 3) Max boundaries (fixing known cross-field constraints)
    const maxInputs: InputValues = {};
    for (const f of calc.fields) {
      maxInputs[f.id] =
        f.type === 'segmented' ? f.options![f.options!.length - 1].value : (f.max ?? 100);
    }
    if (calc.id === 'epf') {
      maxInputs.currentAge = 57;
      maxInputs.retirementAge = 65;
    }
    if (calc.id === 'nps') {
      maxInputs.currentAge = 58;
      maxInputs.retirementAge = 70;
    }
    if (calc.id === 'fire') {
      maxInputs.currentAge = 65;
      maxInputs.retirementAge = 75;
      maxInputs.lifeExpectancy = 100;
    }
    if (calc.id === 'car-loan') {
      maxInputs.vehiclePrice = 50000000;
      maxInputs.downPayment = 10000000;
      maxInputs.tradeIn = 5000000;
    }
    const maxRes = runCalculation(calc.id, maxInputs);
    assertResultWellFormed(calc.id, maxRes, 'max-boundary');
  }
});

// ============================================================================
// 1. LOANS & CREDIT (5 Calculators)
// ============================================================================
test('1.1 Personal Loan: exact amortization, decimal tenure, high rate, and massive prepayment', () => {
  // Standard: ₹10,00,000 @ 12% for 10 years => EMI = 14,347.09
  const std = runCalculation('personal-loan', {
    principal: 1000000,
    rate: 12,
    tenureYears: 10,
    processingFeePct: 2,
    annualPrepayment: 0,
  });
  assertResultWellFormed('personal-loan', std, 'standard-10L');
  assert.ok(Math.abs((std.primaryMetric.value as number) - 14347.09) < 0.5);
  assert.equal(std.table!.rows.length, 10, 'Should have exactly 10 yearly rows without phantom Year 11');
  assert.equal(std.table!.rows[9].endingBalance, 0);
  // Accounting identity: sum of principalPaid across all years ≈ principal
  const totalPrincipalScheduled = std.table!.rows.reduce((s, r) => s + Number(r.principalPaid), 0);
  assert.ok(Math.abs(totalPrincipalScheduled - 1000000) <= 15);
  // Total outflow = principal + interest + 2% processing fee (20,000)
  const totalInterest = getMetric(std, 'Total Interest') as number;
  const totalOutflow = getMetric(std, 'Total Outflow') as number;
  assert.ok(Math.abs(totalOutflow - (1000000 + totalInterest + 20000)) < 2);

  // Check across many rate/tenure pairs that NO phantom extra year occurs
  for (const rate of [1, 7.5, 10.5, 18, 24, 36]) {
    for (const tenureYears of [1, 3, 5, 7, 15]) {
      const r = runCalculation('personal-loan', {
        principal: 500000,
        rate,
        tenureYears,
        processingFeePct: 0,
        annualPrepayment: 0,
      });
      assert.equal(
        r.table!.rows.length,
        tenureYears,
        `Phantom year detected for rate=${rate}%, tenure=${tenureYears}yrs (got ${r.table!.rows.length})`
      );
      assert.equal(r.table!.rows[r.table!.rows.length - 1].endingBalance, 0);
    }
  }

  // Massive annual prepayment pays off in Year 1
  const hugePrepay = runCalculation('personal-loan', {
    principal: 500000,
    rate: 12,
    tenureYears: 5,
    processingFeePct: 0,
    annualPrepayment: 1000000,
  });
  assertResultWellFormed('personal-loan', hugePrepay, 'huge-prepay');
  assert.equal(hugePrepay.table!.rows.length, 1);
  assert.equal(hugePrepay.table!.rows[0].endingBalance, 0);
  assert.ok(hugePrepay.primaryMetric.sublabel?.includes('1.0 yrs') && hugePrepay.primaryMetric.sublabel?.includes('48 mos earlier'));
});

test('1.2 Home Loan: LTV ratio, 35-year mortgage accuracy, and extra monthly payment savings', () => {
  // ₹1 Cr property, 20% down => ₹80L loan @ 8.5% for 20 yrs => EMI = 69,425.86
  const base = runCalculation('home-loan', {
    propertyValue: 10000000,
    downPaymentPct: 20,
    rate: 8.5,
    tenureYears: 20,
    extraMonthly: 0,
  });
  assertResultWellFormed('home-loan', base, 'base-20yr');
  assert.ok(Math.abs((base.primaryMetric.value as number) - 69425.86) < 1);
  assert.equal(getMetric(base, 'Loan Principal'), 8000000);
  assert.equal(getMetric(base, 'Down Payment'), 2000000);
  assert.equal(base.table!.rows.length, 20);
  assert.equal(base.table!.rows[19].endingBalance, 0);

  // Extra ₹20,000/mo dramatically cuts tenure and interest
  const extra = runCalculation('home-loan', {
    propertyValue: 10000000,
    downPaymentPct: 20,
    rate: 8.5,
    tenureYears: 20,
    extraMonthly: 20000,
  });
  assertResultWellFormed('home-loan', extra, 'extra-monthly');
  assert.ok((getMetric(extra, 'Total Interest') as number) < (getMetric(base, 'Total Interest') as number));
  assert.ok(extra.table!.rows.length < 20);
  assert.ok(extra.primaryMetric.sublabel?.includes('mos saved'));

  // 35-year long mortgage without phantom Year 36
  const long35 = runCalculation('home-loan', {
    propertyValue: 20000000,
    downPaymentPct: 10,
    rate: 18,
    tenureYears: 35,
    extraMonthly: 0,
  });
  assert.equal(long35.table!.rows.length, 35);
  assert.equal(long35.table!.rows[34].endingBalance, 0);
});

test('1.3 Auto Loan: financed amount, trade-in validation, and total cost of ownership', () => {
  const car = runCalculation('car-loan', {
    vehiclePrice: 1500000,
    downPayment: 300000,
    tradeIn: 200000,
    rate: 9,
    tenureYears: 5,
  });
  assertResultWellFormed('car-loan', car, 'standard');
  // Financed = 10,00,000 @ 9% for 5 yrs => EMI = 20,758.36
  assert.equal(getMetric(car, 'Financed Amount'), 1000000);
  assert.ok(Math.abs((car.primaryMetric.value as number) - 20758.36) < 1);
  const interest = getMetric(car, 'Total Interest') as number;
  const totalCost = getMetric(car, 'Effective Vehicle Cost') as number;
  assert.ok(Math.abs(totalCost - (1500000 + interest)) < 2);

  // Cross-field validation: downPayment + tradeIn >= vehiclePrice
  const overpaid = runCalculation('car-loan', {
    vehiclePrice: 1000000,
    downPayment: 600000,
    tradeIn: 400000,
    rate: 9,
    tenureYears: 5,
  });
  assert.ok(overpaid.errors.downPayment);
});

test('1.4 Education Loan: capitalized vs simple interest moratorium and zero-moratorium edge case', () => {
  const cap = runCalculation('education-loan', {
    principal: 2000000,
    rate: 10,
    moratoriumMonths: 24, // 2 years => 4,00,000 simple interest
    repaymentYears: 10,
    moratoriumMode: 'capitalized',
  });
  assertResultWellFormed('education-loan', cap, 'capitalized');
  assert.equal(getMetric(cap, 'Moratorium Accrued Interest'), 400000);
  assert.equal(getMetric(cap, 'Repayment Principal'), 2400000);

  const simp = runCalculation('education-loan', {
    principal: 2000000,
    rate: 10,
    moratoriumMonths: 24,
    repaymentYears: 10,
    moratoriumMode: 'simple',
  });
  assertResultWellFormed('education-loan', simp, 'simple');
  assert.equal(getMetric(simp, 'Moratorium Accrued Interest'), 400000);
  assert.equal(getMetric(simp, 'Repayment Principal'), 2000000);
  assert.ok((simp.primaryMetric.value as number) < (cap.primaryMetric.value as number));
  assert.ok((getMetric(simp, 'Total Lifetime Interest') as number) < (getMetric(cap, 'Total Lifetime Interest') as number));
  assert.ok(simp.primaryMetric.sublabel?.includes('₹'), 'Education loan simple sublabel should include INR symbol');

  const simpUsd = runCalculation(
    'education-loan',
    {
      principal: 100000,
      rate: 12,
      moratoriumMonths: 12,
      repaymentYears: 5,
      moratoriumMode: 'simple',
    },
    'USD'
  );
  assert.ok(simpUsd.primaryMetric.sublabel?.includes('$1,000'), 'Education loan simple sublabel should format in active USD currency');

  // Zero moratorium: both modes must produce identical EMI & total interest
  const zeroCap = runCalculation('education-loan', {
    principal: 1000000,
    rate: 9,
    moratoriumMonths: 0,
    repaymentYears: 5,
    moratoriumMode: 'capitalized',
  });
  const zeroSimp = runCalculation('education-loan', {
    principal: 1000000,
    rate: 9,
    moratoriumMonths: 0,
    repaymentYears: 5,
    moratoriumMode: 'simple',
  });
  assertResultWellFormed('education-loan', zeroCap, 'zero-cap');
  assertResultWellFormed('education-loan', zeroSimp, 'zero-simp');
  assert.ok(Math.abs((zeroCap.primaryMetric.value as number) - (zeroSimp.primaryMetric.value as number)) < 0.01);
  assert.ok(
    !zeroSimp.primaryMetric.sublabel?.includes('Monthly simple interest during moratorium'),
    'Zero-moratorium simple mode should not claim monthly moratorium interest'
  );
});

test('1.5 Loan Eligibility: exact PV inverse of EMI formula and over-leveraged zero eligibility', () => {
  // Income 1,00,000, existing EMI 10,000, FOIR 50% => Eligible EMI = 40,000
  const elig = runCalculation('loan-eligibility', {
    monthlyIncome: 100000,
    existingEmi: 10000,
    foirPct: 50,
    rate: 9,
    tenureYears: 20,
  });
  assertResultWellFormed('loan-eligibility', elig, 'normal');
  assert.equal(getMetric(elig, 'Eligible New EMI'), 40000);
  const maxPrincipal = elig.primaryMetric.value as number;
  // Round-trip verification: putting maxPrincipal into Personal/Home EMI at 9% 20yrs must yield EMI = 40,000
  const r = 9 / 1200;
  const n = 240;
  const checkEmi = (maxPrincipal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  assert.ok(Math.abs(checkEmi - 40000) < 1);

  // Existing EMIs exceed FOIR limit => eligible loan = 0, warning callout
  const maxedOut = runCalculation('loan-eligibility', {
    monthlyIncome: 100000,
    existingEmi: 60000,
    foirPct: 50,
    rate: 9,
    tenureYears: 20,
  });
  assertResultWellFormed('loan-eligibility', maxedOut, 'maxed-out');
  assert.equal(maxedOut.primaryMetric.value, 0);
  assert.equal(getMetric(maxedOut, 'Eligible New EMI'), 0);
  assert.equal(maxedOut.primaryMetric.tone, 'warning');
});

// ============================================================================
// 2. MUTUAL FUNDS & INVESTING (5 Calculators)
// ============================================================================
test('2.1 SIP: flat annuity-due closed form, step-up compounding, and inflation real value', () => {
  const flat = runCalculation('sip', {
    monthlySip: 25000,
    rate: 15,
    years: 20,
    stepUpPct: 0,
    inflationPct: 0,
  });
  assertResultWellFormed('sip', flat, 'flat-20yr');
  const i = 15 / 1200;
  const n = 240;
  const expectedFv = 25000 * ((Math.pow(1 + i, n) - 1) / i) * (1 + i);
  assert.ok(Math.abs((flat.primaryMetric.value as number) - expectedFv) < 5);
  // With 0% inflation, Real Value must equal Nominal Future Value
  assert.ok(Math.abs((getMetric(flat, 'Inflation-Adjusted Value') as number) - (flat.primaryMetric.value as number)) < 5);

  // Step-up 10% for 2 years: Yr1 = 10,000/mo, Yr2 = 11,000/mo => Total Invested = 1,20,000 + 1,32,000 = 2,52,000
  const step2 = runCalculation('sip', {
    monthlySip: 10000,
    rate: 12,
    years: 2,
    stepUpPct: 10,
    inflationPct: 6,
  });
  assertResultWellFormed('sip', step2, 'stepup-2yr');
  assert.equal(getMetric(step2, 'Total Invested'), 252000);
});

test('2.2 Lumpsum: exact geometric compounding and purchasing power discount', () => {
  const res = runCalculation('lumpsum', {
    principal: 100000,
    rate: 10,
    years: 10,
    inflationPct: 5,
  });
  assertResultWellFormed('lumpsum', res, 'standard');
  const expected = 100000 * Math.pow(1.1, 10);
  assert.ok(Math.abs((res.primaryMetric.value as number) - expected) < 0.5);
  assert.ok(Math.abs((getMetric(res, 'Inflation-Adjusted Value') as number) - expected / Math.pow(1.05, 10)) < 1);
  assert.ok(Math.abs((getMetric(res, 'Absolute Return') as number) - (Math.pow(1.1, 10) - 1) * 100) < 0.05);
});

test('2.3 SWP: conservation invariant (corpus + returns = withdrawn + final) in both sustainable and depleting modes', () => {
  // Sustainable: ₹1 Cr @ 12%, withdraw ₹50,000/mo (6% annualized) => corpus grows
  const sust = runCalculation('swp', {
    corpus: 10000000,
    monthlyWithdrawal: 50000,
    rate: 12,
    years: 10,
  });
  assertResultWellFormed('swp', sust, 'sustainable');
  assert.ok((sust.primaryMetric.value as number) > 10000000);
  assert.equal(getMetric(sust, 'Total Withdrawn'), 50000 * 120);
  const returnsSust = getMetric(sust, 'Returns Generated') as number;
  assert.ok(
    Math.abs(10000000 + returnsSust - (6000000 + (sust.primaryMetric.value as number))) < 1
  );

  // Depleting: ₹10L @ 6%, withdraw ₹25,000/mo => depletes before 5 years
  const dep = runCalculation('swp', {
    corpus: 1000000,
    monthlyWithdrawal: 25000,
    rate: 6,
    years: 10,
  });
  assertResultWellFormed('swp', dep, 'depleting');
  assert.equal(dep.primaryMetric.value, 0);
  assert.equal(dep.callout?.tone, 'warning');
  const withdrawnDep = getMetric(dep, 'Total Withdrawn') as number;
  const returnsDep = getMetric(dep, 'Returns Generated') as number;
  assert.ok(Math.abs(1000000 + returnsDep - withdrawnDep) < 1);

  // Extreme immediate depletion in Month 1
  const instant = runCalculation('swp', {
    corpus: 50000,
    monthlyWithdrawal: 100000,
    rate: 6,
    years: 2,
  });
  assertResultWellFormed('swp', instant, 'month-1-depletion');
  assert.equal(instant.primaryMetric.value, 0);
  // Month 1 earns 50,000 * 0.005 = 250, so total withdrawn is 50,250
  assert.ok(Math.abs((getMetric(instant, 'Total Withdrawn') as number) - 50250) < 0.5);
});

test('2.4 CAGR: positive gain, zero flat return, negative drawdown, and fractional years', () => {
  // Exact doubling in 6 years => CAGR = 2^(1/6) - 1 = 12.2462%
  const gain = runCalculation('cagr', {
    initialValue: 100000,
    finalValue: 200000,
    years: 6,
  });
  assertResultWellFormed('cagr', gain, 'doubling');
  assert.ok(Math.abs((gain.primaryMetric.value as number) - (Math.pow(2, 1 / 6) - 1) * 100) < 0.001);
  assert.equal(getMetric(gain, 'Absolute Return'), 100);
  assert.equal(getMetric(gain, 'Net Gain / Loss'), 100000);

  // Flat 0% return: must NOT claim negative return!
  const flat = runCalculation('cagr', {
    initialValue: 500000,
    finalValue: 500000,
    years: 5,
  });
  assertResultWellFormed('cagr', flat, 'zero-return');
  assert.equal(flat.primaryMetric.value, 0);
  assert.ok(
    !flat.primaryMetric.sublabel?.toLowerCase().includes('negative'),
    `Flat 0% CAGR mislabeled as negative: "${flat.primaryMetric.sublabel}"`
  );

  // Negative drawdown: 5,00,000 -> 2,50,000 in 2.5 years
  const loss = runCalculation('cagr', {
    initialValue: 500000,
    finalValue: 250000,
    years: 2.5,
  });
  assertResultWellFormed('cagr', loss, 'drawdown-fractional');
  const expectedNegCagr = (Math.pow(0.5, 1 / 2.5) - 1) * 100;
  assert.ok(Math.abs((loss.primaryMetric.value as number) - expectedNegCagr) < 0.001);
  assert.equal(loss.primaryMetric.tone, 'negative');
  // Chart trajectory should reflect declining portfolio value, not stay flat at initialValue
  const lastSeriesPt = loss.series![loss.series!.length - 1];
  assert.ok(Math.abs(lastSeriesPt.primary - 250000) <= 5, 'Drawdown chart primary should track final value');
});

test('2.5 Goal SIP Planner: exact round-trip inverse of SIP calculator', () => {
  const goal = runCalculation('goal-sip', {
    targetToday: 1000000,
    inflationPct: 6,
    years: 10,
    rate: 12,
  });
  assertResultWellFormed('goal-sip', goal, 'standard');
  const requiredSip = goal.primaryMetric.value as number;
  const futureGoal = getMetric(goal, 'Inflation-Adjusted Target') as number;
  assert.ok(Math.abs(futureGoal - 1000000 * Math.pow(1.06, 10)) < 1);

  // Round-trip: investing requiredSip into SIP calculator for 10 years @ 12% must hit futureGoal!
  const verifySip = runCalculation('sip', {
    monthlySip: requiredSip,
    rate: 12,
    years: 10,
    stepUpPct: 0,
    inflationPct: 0,
  });
  assert.ok(Math.abs((verifySip.primaryMetric.value as number) - futureGoal) < 5);

  // Equivalent Lumpsum round-trip: lumpsum * (1.12)^10 = futureGoal
  const eqLumpsum = getMetric(goal, 'Or One-Time Lumpsum') as number;
  assert.ok(Math.abs(eqLumpsum * Math.pow(1.12, 10) - futureGoal) < 5);
});

// ============================================================================
// 3. GOVERNMENT & TAX-SAVING SCHEMES (5 Calculators)
// ============================================================================
test('3.1 SSY: minimum deposit ₹250, age 0 and age 10, exact 15+6=21 year schedule', () => {
  const minSsy = runCalculation('ssy', {
    girlAge: 10,
    yearlyDeposit: 250,
    rate: 8.2,
  });
  assertResultWellFormed('ssy', minSsy, 'min-deposit-age10');
  assert.equal(getMetric(minSsy, 'Total Deposited'), 250 * 15);
  assert.equal(minSsy.table!.rows.length, 21);
  assert.equal(minSsy.table!.rows[20].age, '31 yrs');
  const expected = 250 * (((Math.pow(1.082, 15) - 1) / 0.082) * 1.082) * Math.pow(1.082, 6);
  assert.ok(Math.abs((minSsy.primaryMetric.value as number) - expected) < 0.5);
});

test('3.2 PPF: 15-year base and 25-year extended block match exact annuity-due formula', () => {
  for (const years of [15, 20, 25, 35, 50]) {
    const ppf = runCalculation('ppf', {
      yearlyDeposit: 150000,
      rate: 7.1,
      years,
    });
    assertResultWellFormed('ppf', ppf, `ppf-${years}yr`);
    const r = 0.071;
    const expected = 150000 * ((Math.pow(1 + r, years) - 1) / r) * (1 + r);
    assert.ok(Math.abs((ppf.primaryMetric.value as number) - expected) < 1);
    assert.equal(ppf.table!.rows.length, years);
  }
});

test('3.3 EPF: exact monthly running-balance annual fiscal compounding and 0% salary hike check', () => {
  // 1-year test: ₹50,000 basic, 12% emp + 3.67% empr = 7,835/mo, 0% hike, 8.25% rate
  // Monthly running balances: m=1..12 => sum(m) = 78 months of monthlyContrib earning r/12
  const epf1 = runCalculation('epf', {
    monthlyBasic: 50000,
    currentAge: 57,
    retirementAge: 58,
    employeePct: 12,
    employerPct: 3.67,
    salaryHikePct: 0,
    rate: 8.25,
  });
  assertResultWellFormed('epf', epf1, '1yr-exact');
  const mEmp = 50000 * 0.12; // 6000
  const mEmpr = 50000 * 0.0367; // 1835
  const mTotal = mEmp + mEmpr; // 7835
  const expectedInterest = mTotal * 78 * (0.0825 / 12);
  const expectedFinal = mTotal * 12 + expectedInterest;
  assert.ok(Math.abs((epf1.primaryMetric.value as number) - expectedFinal) < 0.5);
  assert.ok(Math.abs((getMetric(epf1, 'Employee Contribution') as number) - 72000) < 0.01);
  assert.ok(Math.abs((getMetric(epf1, 'Employer EPF Share') as number) - 22020) < 0.01);
});

test('3.4 NSC: exact 5-year annual compounding and Year 1-4 Sec 80C vs Year 5 taxable interest', () => {
  const nsc = runCalculation('nsc', { principal: 100000, rate: 7.7 });
  assertResultWellFormed('nsc', nsc, 'standard');
  const expected = 100000 * Math.pow(1.077, 5);
  assert.ok(Math.abs((nsc.primaryMetric.value as number) - expected) < 0.5);
  assert.equal(nsc.table!.rows.length, 5);
  assert.ok(String(nsc.table!.rows[0].sec80c).includes('80C'));
  assert.ok(String(nsc.table!.rows[3].sec80c).includes('80C'));
  assert.ok(String(nsc.table!.rows[4].sec80c).includes('Paid at Maturity'));
});

test('3.5 SCSS: exact non-compounding quarterly payout across 20 quarters and ₹30L cap validation', () => {
  const scss = runCalculation('scss', { principal: 3000000, rate: 8.2 });
  assertResultWellFormed('scss', scss, 'max-30L');
  assert.ok(Math.abs((scss.primaryMetric.value as number) - 61500) < 0.01); // 30,00,000 * 0.082 / 4
  assert.ok(Math.abs((getMetric(scss, 'Annual Interest') as number) - 246000) < 0.01);
  assert.ok(Math.abs((getMetric(scss, 'Total 5-Year Interest') as number) - 1230000) < 0.01);
  assert.ok(Math.abs((getMetric(scss, 'Total Cash Received') as number) - 4230000) < 0.01);

  const overCap = runCalculation('scss', { principal: 3500000, rate: 8.2 });
  assert.ok(overCap.errors.principal);
});

// ============================================================================
// 4. DEPOSITS & FIXED INCOME (4 Calculators)
// ============================================================================
test('4.1 FD: all 4 compounding frequencies and strict monotonic APY ordering', () => {
  const freqs = ['1', '2', '4', '12'] as const;
  const maturities: number[] = [];
  const apys: number[] = [];
  for (const f of freqs) {
    const res = runCalculation('fd', { principal: 500000, rate: 8, years: 5, compounding: f });
    assertResultWellFormed('fd', res, `freq-${f}`);
    const n = Number(f);
    const expected = 500000 * Math.pow(1 + 0.08 / n, n * 5);
    assert.ok(Math.abs((res.primaryMetric.value as number) - expected) < 0.5);
    maturities.push(res.primaryMetric.value as number);
    apys.push(getMetric(res, 'Effective APY') as number);
  }
  assert.ok(maturities[0] < maturities[1] && maturities[1] < maturities[2] && maturities[2] < maturities[3]);
  assert.ok(apys[0] < apys[1] && apys[1] < apys[2] && apys[2] < apys[3]);
});

test('4.2 RD: exact IBA quarterly compounding formula on monthly installments', () => {
  // ₹10,000/mo @ 7% for 5 years (60 months)
  const rd = runCalculation('rd', { monthlyDeposit: 10000, rate: 7, years: 5 });
  assertResultWellFormed('rd', rd, 'standard-5yr');
  let expected = 0;
  for (let m = 1; m <= 60; m++) {
    expected += 10000 * Math.pow(1 + 0.07 / 4, (4 * m) / 12);
  }
  assert.ok(Math.abs((rd.primaryMetric.value as number) - expected) < 0.5);
  assert.equal(getMetric(rd, 'Total Deposited'), 600000);
});

test('4.3 Compound Interest: lumpsum-only matches exact A=P(1+r/n)^(nt), SIP-only, and both-zero validation', () => {
  // Lumpsum only (monthlyContribution = 0) with daily compounding
  const lumpOnly = runCalculation('compound-interest', {
    principal: 100000,
    monthlyContribution: 0,
    rate: 10,
    years: 5,
    compounding: '365',
  });
  assertResultWellFormed('compound-interest', lumpOnly, 'lumpsum-daily');
  const expectedDaily = 100000 * Math.pow(1 + 0.1 / 365, 365 * 5);
  assert.ok(Math.abs((lumpOnly.primaryMetric.value as number) - expectedDaily) < 1);

  // Contribution only (principal = 0)
  const contribOnly = runCalculation('compound-interest', {
    principal: 0,
    monthlyContribution: 10000,
    rate: 12,
    years: 5,
    compounding: '12',
  });
  assertResultWellFormed('compound-interest', contribOnly, 'contrib-only');
  assert.equal(getMetric(contribOnly, 'Principal + Additions'), 600000);

  // Both zero should return a clean validation error rather than an empty 0-total chart
  const bothZero = runCalculation('compound-interest', {
    principal: 0,
    monthlyContribution: 0,
    rate: 8,
    years: 5,
    compounding: '12',
  });
  assert.ok(
    bothZero.errors.principal || bothZero.errors.monthlyContribution,
    'Setting both initial principal and monthly addition to 0 should trigger validation error'
  );
});

test('4.4 Bond YTM: exact pricing round-trip across par, discount, premium, zero-coupon, and extreme deep discount/premium', () => {
  const verifyBondPrice = (
    faceValue: number,
    couponRate: number,
    marketPrice: number,
    years: number,
    frequency: '1' | '2',
    label: string
  ) => {
    const res = runCalculation('bond-ytm', {
      faceValue,
      couponRate,
      marketPrice,
      years,
      frequency,
    });
    assertResultWellFormed('bond-ytm', res, label);
    const ytm = (res.primaryMetric.value as number) / 100;
    const freq = Number(frequency);
    const periods = years * freq;
    const c = (faceValue * (couponRate / 100)) / freq;
    let pv = 0;
    for (let t = 1; t <= periods; t++) {
      pv += c / Math.pow(1 + ytm / freq, t);
    }
    pv += faceValue / Math.pow(1 + ytm / freq, periods);
    assert.ok(
      Math.abs(pv - marketPrice) / marketPrice < 1e-4,
      `[${label}] Bond price at solved YTM=${(ytm * 100).toFixed(4)}% was ${pv.toFixed(4)}, expected ${marketPrice}`
    );
    return res;
  };

  // Par bond
  const par = verifyBondPrice(1000, 7.5, 1000, 10, '2', 'par');
  assert.ok(Math.abs((par.primaryMetric.value as number) - 7.5) < 0.001);

  // Discount bond
  const disc = verifyBondPrice(1000, 6, 850, 8, '2', 'discount');
  assert.ok((disc.primaryMetric.value as number) > 6);

  // Premium bond
  const prem = verifyBondPrice(1000, 10, 1180, 5, '1', 'premium');
  assert.ok((prem.primaryMetric.value as number) < 10);

  // Zero-coupon bond: exact analytical YTM = (FV/P)^(1/t) - 1 (for annual)
  const zeroCpn = verifyBondPrice(1000, 0, 500, 10, '1', 'zero-coupon');
  const exactZeroYtm = (Math.pow(2, 1 / 10) - 1) * 100;
  assert.ok(Math.abs((zeroCpn.primaryMetric.value as number) - exactZeroYtm) < 0.005);

  // Extreme deep discount (true YTM > 200%! e.g. FV=10000, P=100, 1 yr, 0% => YTM = 9900%!)
  const deepDisc = verifyBondPrice(10000, 5, 100, 2, '1', 'extreme-deep-discount');
  assert.ok((deepDisc.primaryMetric.value as number) > 200);

  // Extreme premium where YTM is deeply negative (e.g., FV=1000, coupon=2%, price=3000, 2 yrs => YTM < -40%)
  const deepPrem = verifyBondPrice(1000, 2, 3000, 2, '1', 'extreme-premium-neg-ytm');
  assert.ok((deepPrem.primaryMetric.value as number) < 0);
  assert.equal(deepPrem.primaryMetric.tone, 'negative');
});

// ============================================================================
// 5. RETIREMENT & WEALTH PLANNING (3 Calculators)
// ============================================================================
test('5.1 NPS: 60/40 tax-free lumpsum & annuity split and 100% annuity edge case', () => {
  const std = runCalculation('nps', {
    monthlyContribution: 10000,
    currentAge: 30,
    retirementAge: 60,
    rate: 10,
    annuityPct: 40,
    annuityRate: 6,
  });
  assertResultWellFormed('nps', std, 'standard-40pct');
  const pension = std.primaryMetric.value as number;
  const corpus = getMetric(std, 'Total Retirement Corpus') as number;
  const lumpsum = getMetric(std, 'Tax-Free Lumpsum') as number;
  const annuityCorpus = getMetric(std, 'Annuity Reinvestment') as number;
  assert.ok(Math.abs(lumpsum + annuityCorpus - corpus) < 1);
  assert.ok(Math.abs(lumpsum - corpus * 0.6) < 1);
  assert.ok(Math.abs(pension - (annuityCorpus * 0.06) / 12) < 0.5);

  // 100% annuity => lumpsum = 0
  const fullAnnuity = runCalculation('nps', {
    monthlyContribution: 10000,
    currentAge: 35,
    retirementAge: 60,
    rate: 10,
    annuityPct: 100,
    annuityRate: 7,
  });
  assertResultWellFormed('nps', fullAnnuity, '100pct-annuity');
  assert.equal(getMetric(fullAnnuity, 'Tax-Free Lumpsum'), 0);
});

test('5.2 FIRE: Lean/Standard/Fat multiples, sustainable vs depleting retirement drawdown, and age validation', () => {
  // Sustainable: SWR 4%, inflation 5%, postReturn 9%
  const sust = runCalculation('fire', {
    annualExpenses: 1000000,
    currentAge: 30,
    retirementAge: 50,
    lifeExpectancy: 85,
    inflationPct: 5,
    postReturnPct: 9,
    swrPct: 4,
  });
  assertResultWellFormed('fire', sust, 'sustainable');
  const futureExp = 1000000 * Math.pow(1.05, 20);
  const stdFire = futureExp / 0.04;
  assert.ok(Math.abs((sust.primaryMetric.value as number) - stdFire) < 5);
  assert.ok(Math.abs((getMetric(sust, 'Lean FIRE') as number) - stdFire * 0.75) < 5);
  assert.ok(Math.abs((getMetric(sust, 'Fat FIRE') as number) - stdFire * 1.5) < 5);
  assert.ok(String(getMetric(sust, 'Corpus Runway')).includes('85'));

  // Depleting: high SWR 6%, inflation 9%, low postReturn 5%
  const dep = runCalculation('fire', {
    annualExpenses: 1200000,
    currentAge: 30,
    retirementAge: 45,
    lifeExpectancy: 90,
    inflationPct: 9,
    postReturnPct: 5,
    swrPct: 6,
  });
  assertResultWellFormed('fire', dep, 'depleting');
  assert.equal(dep.callout?.tone, 'warning');
  assert.ok(dep.callout!.text.includes('depletes by Age'));

  // Cross-field age errors
  const badAges = runCalculation('fire', {
    annualExpenses: 1200000,
    currentAge: 55,
    retirementAge: 50,
    lifeExpectancy: 50,
    inflationPct: 6,
    postReturnPct: 8,
    swrPct: 4,
  });
  assert.ok(badAges.errors.retirementAge);
  assert.ok(badAges.errors.lifeExpectancy);
});

test('5.3 Gratuity: covered (÷26) vs non-covered (÷30) and ₹20L statutory exemption cap', () => {
  // Covered: 15 * 80,000 * 10 / 26 = 4,61,538.46 (below ₹20L cap => fully tax-exempt)
  const cov = runCalculation('gratuity', {
    monthlyBasic: 80000,
    yearsOfService: 10,
    coverage: 'covered',
  });
  assertResultWellFormed('gratuity', cov, 'covered-under-cap');
  assert.ok(Math.abs((cov.primaryMetric.value as number) - (15 * 80000 * 10) / 26) < 0.1);
  assert.equal(getMetric(cov, 'Taxable Portion'), 0);

  // Non-covered: 15 * 80,000 * 10 / 30 = 4,00,000
  const nonCov = runCalculation('gratuity', {
    monthlyBasic: 80000,
    yearsOfService: 10,
    coverage: 'non-covered',
  });
  assertResultWellFormed('gratuity', nonCov, 'non-covered');
  assert.equal(nonCov.primaryMetric.value, 400000);

  // Exceeds ₹20L exemption cap: 15 * 2,00,000 * 25 / 26 = 28,84,615.38 => taxable = 8,84,615.38
  const overCap = runCalculation('gratuity', {
    monthlyBasic: 200000,
    yearsOfService: 25,
    coverage: 'covered',
  });
  assertResultWellFormed('gratuity', overCap, 'over-20L-cap');
  assert.equal(getMetric(overCap, 'Tax-Exempt'), 2000000);
  assert.ok(Math.abs((getMetric(overCap, 'Taxable Portion') as number) - ((15 * 200000 * 25) / 26 - 2000000)) < 1);
});

// ============================================================================
// 6. TAX, SALARY & PERSONAL FINANCE (3 Calculators)
// ============================================================================
test('6.1 Income Tax FY 2025-26: slabs, 87A rebate, marginal relief zone, and Old vs New crossover', () => {
  // Case A: ₹12,75,000 gross => ₹12,00,000 taxable => New Regime tax = ₹0
  const atRebate = runCalculation('income-tax', {
    grossIncome: 1275000,
    deduction80C: 0,
    deduction80D: 0,
    hraAndOther: 0,
  });
  assertResultWellFormed('income-tax', atRebate, '12.75L-rebate');
  assert.equal(getMetric(atRebate, 'New Regime Tax'), 0);

  // Case B: ₹12,80,000 gross => ₹12,05,000 taxable => Marginal relief caps base tax to ₹5,000 + 4% cess = ₹5,200
  const marginal = runCalculation('income-tax', {
    grossIncome: 1280000,
    deduction80C: 0,
    deduction80D: 0,
    hraAndOther: 0,
  });
  assertResultWellFormed('income-tax', marginal, '12.80L-marginal-relief');
  assert.equal(getMetric(marginal, 'New Regime Tax'), 5200);

  // Case C: ₹25,75,000 gross => ₹25,00,000 taxable under New Regime:
  // 0-4L: 0, 4-8L: 20k, 8-12L: 40k, 12-16L: 60k, 16-20L: 80k, 20-24L: 100k, 24-25L: 30k => 3,30,000 + 4% cess = 3,43,200
  const highNew = runCalculation('income-tax', {
    grossIncome: 2575000,
    deduction80C: 0,
    deduction80D: 0,
    hraAndOther: 0,
  });
  assertResultWellFormed('income-tax', highNew, '25.75L-new');
  assert.equal(getMetric(highNew, 'New Regime Tax'), 343200);

  // Case D: Old Regime wins when deductions are large (e.g., ₹20L gross with 80C 1.5L + 80D 1L + HRA/24b 8L = 11L deductions incl 50k std)
  const oldWins = runCalculation('income-tax', {
    grossIncome: 2000000,
    deduction80C: 150000,
    deduction80D: 100000,
    hraAndOther: 800000,
  });
  assertResultWellFormed('income-tax', oldWins, 'old-regime-wins');
  assert.ok(oldWins.primaryMetric.label.includes('Old Regime'));
  assert.ok(oldWins.primaryMetric.sublabel?.includes('₹'), 'Income tax savings sublabel should include currency symbol');
  assert.ok((getMetric(oldWins, 'Old Regime Tax') as number) < (getMetric(oldWins, 'New Regime Tax') as number));

  // Case E: Old Regime 87A rebate when taxable <= ₹5L (gross ₹5,50,000 with ₹50k std ded => ₹5,00,000 taxable => ₹0)
  const oldRebate = runCalculation('income-tax', {
    grossIncome: 550000,
    deduction80C: 0,
    deduction80D: 0,
    hraAndOther: 0,
  });
  assertResultWellFormed('income-tax', oldRebate, 'old-5.5L-rebate');
  assert.equal(getMetric(oldRebate, 'Old Regime Tax'), 0);
  assert.equal(getMetric(oldRebate, 'New Regime Tax'), 0);
  assert.equal(oldRebate.primaryMetric.value, 0);
  assert.ok(oldRebate.primaryMetric.label.includes('Both Regimes Equal'));
  assert.equal(oldRebate.callout?.label, 'Equal Tax Liability');
});

test('6.2 HRA Exemption: all 3 binding clauses, metro vs non-metro, and zero-rent case', () => {
  // Clause 1 binds (Actual HRA Received): Basic 10L, HRA 1.5L, Rent 4L, Metro (50% = 5L) => min(1.5L, 3L, 5L) = 1.5L
  const c1 = runCalculation('hra', {
    basicSalary: 1000000,
    hraReceived: 150000,
    rentPaid: 400000,
    cityType: 'metro',
  });
  assertResultWellFormed('hra', c1, 'clause1-actual-hra');
  assert.equal(c1.primaryMetric.value, 150000);
  assert.equal(getMetric(c1, 'Taxable HRA'), 0);

  // Clause 2 binds (Rent - 10% Basic): Basic 10L, HRA 4L, Rent 2.5L, Metro => min(4L, 1.5L, 5L) = 1.5L
  const c2 = runCalculation('hra', {
    basicSalary: 1000000,
    hraReceived: 400000,
    rentPaid: 250000,
    cityType: 'metro',
  });
  assertResultWellFormed('hra', c2, 'clause2-rent-minus-10pct');
  assert.equal(c2.primaryMetric.value, 150000);
  assert.equal(getMetric(c2, 'Taxable HRA'), 250000);

  // Clause 3 binds (40% Non-Metro): Basic 10L, HRA 5L, Rent 6L, Non-Metro => min(5L, 5L, 4L) = 4L
  const c3 = runCalculation('hra', {
    basicSalary: 1000000,
    hraReceived: 500000,
    rentPaid: 600000,
    cityType: 'non-metro',
  });
  assertResultWellFormed('hra', c3, 'clause3-40pct-nonmetro');
  assert.equal(c3.primaryMetric.value, 400000);
  assert.equal(getMetric(c3, 'Taxable HRA'), 100000);

  // Zero rent => 0 exempt, 100% taxable
  const zeroRent = runCalculation('hra', {
    basicSalary: 1000000,
    hraReceived: 300000,
    rentPaid: 0,
    cityType: 'metro',
  });
  assertResultWellFormed('hra', zeroRent, 'zero-rent');
  assert.equal(zeroRent.primaryMetric.value, 0);
  assert.equal(getMetric(zeroRent, 'Taxable HRA'), 300000);
});

test('6.3 Inflation: exact future cost and real purchasing power reciprocity', () => {
  const inf = runCalculation('inflation', {
    currentCost: 1000000,
    inflationPct: 6,
    years: 12,
  });
  assertResultWellFormed('inflation', inf, 'standard');
  const futureCost = inf.primaryMetric.value as number;
  const realPower = getMetric(inf, 'Real Value of Same Cash') as number;
  assert.ok(Math.abs(futureCost - 1000000 * Math.pow(1.06, 12)) < 1);
  assert.ok(Math.abs(realPower - 1000000 / Math.pow(1.06, 12)) < 1);
  // Reciprocity: futureCost * realPower === currentCost^2
  assert.ok(Math.abs(futureCost * realPower - 1e12) < 1e4);
});

// ============================================================================
// 7. BUSINESS & CORPORATE FINANCE (3 Calculators)
// ============================================================================
test('7.1 GST: exclusive/inclusive across all slabs (0%, 5%, 12%, 18%, 28%) and CGST+SGST=IGST', () => {
  for (const rate of [0, 5, 12, 18, 28]) {
    const excl = runCalculation('gst', { amount: 250000, taxRate: rate, mode: 'exclusive' });
    assertResultWellFormed('gst', excl, `excl-${rate}pct`);
    const gross = excl.primaryMetric.value as number;
    const tax = getMetric(excl, 'Total GST') as number;
    const cgst = getMetric(excl, 'CGST') as number;
    const sgst = getMetric(excl, 'SGST') as number;
    assert.ok(Math.abs(gross - 250000 * (1 + rate / 100)) < 0.01);
    assert.ok(Math.abs(cgst + sgst - tax) < 0.01);

    const incl = runCalculation('gst', { amount: gross, taxRate: rate, mode: 'inclusive' });
    assertResultWellFormed('gst', incl, `incl-${rate}pct`);
    assert.ok(Math.abs((incl.primaryMetric.value as number) - 250000) < 0.01);
  }
});

test('7.2 Margin & Breakeven: profitable, zero fixed cost, at-cost (0% margin), and loss-making unit economics', () => {
  // Profitable: cost 600, price 1000 => margin 40%, markup 66.67%, unit profit 400
  const prof = runCalculation('margin-breakeven', {
    unitCost: 600,
    sellingPrice: 1000,
    fixedCosts: 200000,
    monthlyUnits: 800,
  });
  assertResultWellFormed('margin-breakeven', prof, 'profitable');
  assert.equal(prof.primaryMetric.value, 40);
  assert.ok(Math.abs((getMetric(prof, 'Markup on Cost') as number) - 66.6667) < 0.01);
  assert.equal(getMetric(prof, 'Breakeven Revenue'), 500000); // 500 units * 1000
  assert.equal(getMetric(prof, 'Monthly Net Profit'), 120000); // 800*400 - 200000

  // Zero fixed cost with positive margin => 0 breakeven units
  const zeroFixed = runCalculation('margin-breakeven', {
    unitCost: 600,
    sellingPrice: 1000,
    fixedCosts: 0,
    monthlyUnits: 100,
  });
  assertResultWellFormed('margin-breakeven', zeroFixed, 'zero-fixed');
  assert.equal(getMetric(zeroFixed, 'Breakeven Revenue'), 0);

  // Selling below cost => negative margin, breakeven = Unreachable
  const loss = runCalculation('margin-breakeven', {
    unitCost: 1000,
    sellingPrice: 800,
    fixedCosts: 50000,
    monthlyUnits: 100,
  });
  assertResultWellFormed('margin-breakeven', loss, 'loss-making');
  assert.equal(loss.primaryMetric.value, -25);
  assert.equal(loss.primaryMetric.tone, 'negative');
  assert.equal(getMetric(loss, 'Breakeven Revenue'), 'Unreachable');
});

test('7.3 NPV & IRR: NPV(IRR) === 0 across standard, negative-NPV, declining CF, and very high IRR (>500%) projects', () => {
  const verifyDcf = (
    initialOutlay: number,
    discountRate: number,
    year1CashFlow: number,
    growthPct: number,
    years: number,
    label: string
  ) => {
    const res = runCalculation('npv-irr', {
      initialOutlay,
      discountRate,
      year1CashFlow,
      growthPct,
      years,
    });
    assertResultWellFormed('npv-irr', res, label);

    // Independently check NPV
    let pvInflows = 0;
    const cfs = [-initialOutlay];
    for (let t = 1; t <= years; t++) {
      const cf = year1CashFlow * Math.pow(1 + growthPct / 100, t - 1);
      cfs.push(cf);
      pvInflows += cf / Math.pow(1 + discountRate / 100, t);
    }
    const expectedNpv = pvInflows - initialOutlay;
    assert.ok(Math.abs((res.primaryMetric.value as number) - expectedNpv) < 1);

    // Verify IRR solves NPV(IRR) === 0
    const irrVal = getMetric(res, 'Internal Rate of Return');
    assert.equal(typeof irrVal, 'number', `[${label}] IRR should be solvable, got "${irrVal}"`);
    const irr = (irrVal as number) / 100;
    let npvAtIrr = 0;
    for (let t = 0; t < cfs.length; t++) {
      npvAtIrr += cfs[t] / Math.pow(1 + irr, t);
    }
    assert.ok(
      Math.abs(npvAtIrr) / initialOutlay < 1e-4,
      `[${label}] NPV at solved IRR=${(irr * 100).toFixed(2)}% was ${npvAtIrr.toFixed(2)}, expected 0`
    );
    return res;
  };

  // Standard positive NPV
  const pos = verifyDcf(2500000, 12, 750000, 8, 6, 'standard-positive');
  assert.ok((pos.primaryMetric.value as number) > 0);

  // Reject project (negative NPV, still positive IRR < WACC)
  const neg = verifyDcf(1000000, 15, 220000, 0, 5, 'reject-low-irr');
  assert.ok((neg.primaryMetric.value as number) < 0);
  assert.equal(neg.primaryMetric.tone, 'negative');

  // Deeply negative IRR (total undiscounted cash flows < initial outlay)
  const deepNeg = verifyDcf(1000000, 10, 100000, -10, 5, 'negative-irr');
  assert.ok((getMetric(deepNeg, 'Internal Rate of Return') as number) < 0);

  // Very high IRR (> 500%! e.g. outlay 10,000, Year 1 CF = 1,00,000)
  const highIrr = verifyDcf(10000, 12, 100000, 0, 3, 'super-high-irr');
  assert.ok((getMetric(highIrr, 'Internal Rate of Return') as number) > 500);
});

// ============================================================================
// 8. CURRENCY FORMATTING EDGE CASES
// ============================================================================
test('8.1 Currency & Metric formatting handles negatives, zero, small decimals, and non-finite guards', () => {
  assert.equal(formatCurrency(-125000, 'INR'), '-₹1,25,000');
  assert.equal(formatCurrency(-1500000, 'USD', { compact: true }), '-$1.50M');
  assert.equal(formatCurrency(0, 'EUR'), '€0');
  assert.equal(formatCurrency(12.5, 'GBP'), '£12.50');
  assert.equal(formatCurrency(NaN, 'INR'), '₹0');
  assert.equal(formatMetricValue(Infinity, 'currency', 'INR'), '—');
  assert.equal(formatMetricValue(1, 'years', 'INR'), '1 yr');
  assert.equal(formatMetricValue(2.5, 'years', 'INR'), '2.5 yrs');
  assert.equal(formatMetricValue(1, 'months', 'INR'), '1 mo');
  assert.equal(formatMetricValue(12, 'months', 'INR'), '12 mos');
});
