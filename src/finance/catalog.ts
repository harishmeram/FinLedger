import { CalculatorDefinition, CategoryGroup, InputValues } from './types';

export const CATEGORY_GROUPS: CategoryGroup[] = [
  {
    id: 'loans',
    name: 'Loans & Credit',
    shortName: 'Loans',
    description: 'Amortization schedules, EMI breakdowns, prepayment savings, moratoriums, and borrowing capacity.',
  },
  {
    id: 'mutual-funds',
    name: 'Mutual Funds & Investing',
    shortName: 'Mutual Funds',
    description: 'Systematic investment plans with step-up, lumpsum compounding, SWP drawdown, CAGR, and goal planning.',
  },
  {
    id: 'govt-schemes',
    name: 'Government & Tax-Saving Schemes',
    shortName: 'Govt Schemes',
    description: 'Statutory sovereign-backed schemes including Sukanya Samriddhi Yojana, PPF, EPF, NSC, and SCSS.',
  },
  {
    id: 'fixed-income',
    name: 'Deposits & Fixed Income',
    shortName: 'Fixed Income',
    description: 'Bank fixed deposits, recurring deposits, multi-frequency compounding, and bond yield-to-maturity.',
  },
  {
    id: 'retirement',
    name: 'Retirement & Wealth Planning',
    shortName: 'Retirement',
    description: 'National Pension System annuities, FIRE financial independence corpus, and statutory gratuity payouts.',
  },
  {
    id: 'tax-personal',
    name: 'Tax, Salary & Personal Finance',
    shortName: 'Tax & Salary',
    description: 'Old vs New income tax regime comparison, HRA exemption rules, and long-term inflation erosion.',
  },
  {
    id: 'business-corporate',
    name: 'Business & Corporate Finance',
    shortName: 'Corporate',
    description: 'GST invoice splits, profit margin and breakeven modeling, and DCF net present value with IRR.',
  },
];

export const CALCULATORS: CalculatorDefinition[] = [
  // =========================================================================
  // 1. LOANS & CREDIT
  // =========================================================================
  {
    id: 'personal-loan',
    categoryId: 'loans',
    name: 'Personal Loan EMI',
    shortName: 'Personal Loan',
    tagline: 'Calculate monthly EMI, total interest outflow, processing fee impact, and annual prepayment savings.',
    keywords: ['emi', 'personal loan', 'amortization', 'prepayment', 'credit', 'debt'],
    fields: [
      { id: 'principal', label: 'Loan Amount', type: 'number', unit: 'currency', min: 10000, max: 50000000, step: 10000, defaultValue: 500000 },
      { id: 'rate', label: 'Interest Rate (p.a.)', type: 'number', unit: 'percent', min: 1, max: 36, step: 0.25, defaultValue: 10.5 },
      { id: 'tenureYears', label: 'Loan Tenure', type: 'number', unit: 'years', min: 1, max: 15, step: 1, defaultValue: 5 },
      { id: 'processingFeePct', label: 'Processing Fee', type: 'number', unit: 'percent', min: 0, max: 5, step: 0.25, defaultValue: 1, helperText: 'One-time upfront bank fee on sanctioned principal' },
      { id: 'annualPrepayment', label: 'Optional Annual Prepayment', type: 'number', unit: 'currency', min: 0, max: 10000000, step: 5000, defaultValue: 0, helperText: 'Extra lump sum paid toward principal at the end of each year' },
    ],
    formulaSummary: 'EMI = [P × r × (1 + r)^n] / [(1 + r)^n − 1], where r = annual rate / 12 and n = tenure in months.',
    methodologyNotes: [
      'Uses standard reducing-balance monthly compounding applied across retail banks and NBFCs.',
      'Annual prepayments directly reduce outstanding principal at month 12, 24, etc., shortening tenure and lowering total interest.',
      'Processing fee is factored into total effective borrowing cost but kept separate from amortized EMI.',
    ],
  },
  {
    id: 'home-loan',
    categoryId: 'loans',
    name: 'Home Loan & Mortgage',
    shortName: 'Home Loan',
    tagline: 'Model property LTV ratio, monthly mortgage EMI, and how extra monthly payments cut years off your loan.',
    keywords: ['mortgage', 'home loan', 'housing', 'property', 'ltv', 'emi'],
    fields: [
      { id: 'propertyValue', label: 'Property Value', type: 'number', unit: 'currency', min: 500000, max: 200000000, step: 100000, defaultValue: 8000000 },
      { id: 'downPaymentPct', label: 'Down Payment', type: 'number', unit: 'percent', min: 5, max: 80, step: 1, defaultValue: 20 },
      { id: 'rate', label: 'Interest Rate (p.a.)', type: 'number', unit: 'percent', min: 2, max: 18, step: 0.1, defaultValue: 8.5 },
      { id: 'tenureYears', label: 'Loan Tenure', type: 'number', unit: 'years', min: 5, max: 35, step: 1, defaultValue: 20 },
      { id: 'extraMonthly', label: 'Extra Monthly Payment', type: 'number', unit: 'currency', min: 0, max: 500000, step: 1000, defaultValue: 0, helperText: 'Additional principal paid every month above your required EMI' },
    ],
    formulaSummary: 'Loan Principal = Property Value × (1 − Down Payment %). Extra payments accelerate principal amortization.',
    methodologyNotes: [
      'LTV (Loan-to-Value) ratio shows the financed share of total property value.',
      'Adding even a modest extra monthly payment compounds savings across 15–30 year mortgage horizons.',
    ],
  },
  {
    id: 'car-loan',
    categoryId: 'loans',
    name: 'Auto / Vehicle Loan',
    shortName: 'Auto Loan',
    tagline: 'Compute net financed amount after down payment and trade-in value with full vehicle loan schedule.',
    keywords: ['car loan', 'auto', 'vehicle', 'bike', 'emi'],
    fields: [
      { id: 'vehiclePrice', label: 'On-Road Vehicle Price', type: 'number', unit: 'currency', min: 50000, max: 50000000, step: 25000, defaultValue: 1200000 },
      { id: 'downPayment', label: 'Down Payment', type: 'number', unit: 'currency', min: 0, max: 40000000, step: 25000, defaultValue: 200000 },
      { id: 'tradeIn', label: 'Old Vehicle Trade-In', type: 'number', unit: 'currency', min: 0, max: 20000000, step: 10000, defaultValue: 100000 },
      { id: 'rate', label: 'Interest Rate (p.a.)', type: 'number', unit: 'percent', min: 2, max: 24, step: 0.25, defaultValue: 9.2 },
      { id: 'tenureYears', label: 'Loan Tenure', type: 'number', unit: 'years', min: 1, max: 10, step: 1, defaultValue: 5 },
    ],
    formulaSummary: 'Financed Principal = On-Road Price − Down Payment − Trade-In Value.',
    methodologyNotes: [
      'Total Cost of Ownership includes both your upfront cash/trade-in equity and all loan repayments.',
      'Auto loans typically run 3 to 7 years on fixed reducing-balance monthly installments.',
    ],
  },
  {
    id: 'education-loan',
    categoryId: 'loans',
    name: 'Education Loan (Moratorium)',
    shortName: 'Education Loan',
    tagline: 'Compare paying simple interest during study moratorium vs capitalizing interest into repayment EMI.',
    keywords: ['student loan', 'education', 'moratorium', 'college', 'tuition'],
    fields: [
      { id: 'principal', label: 'Loan Principal', type: 'number', unit: 'currency', min: 50000, max: 50000000, step: 50000, defaultValue: 2000000 },
      { id: 'rate', label: 'Interest Rate (p.a.)', type: 'number', unit: 'percent', min: 2, max: 18, step: 0.25, defaultValue: 9.5 },
      { id: 'moratoriumMonths', label: 'Study + Grace Moratorium', type: 'number', unit: 'months', min: 0, max: 72, step: 6, defaultValue: 30, helperText: 'Course duration plus 6–12 month job-search grace period' },
      { id: 'repaymentYears', label: 'Repayment Tenure', type: 'number', unit: 'years', min: 1, max: 15, step: 1, defaultValue: 10 },
      {
        id: 'moratoriumMode',
        label: 'Moratorium Interest Handling',
        type: 'segmented',
        defaultValue: 'capitalized',
        options: [
          { value: 'capitalized', label: 'Capitalize (Pay Later)' },
          { value: 'simple', label: 'Pay Simple Interest' },
        ],
      },
    ],
    formulaSummary: 'Moratorium Interest = P × (Rate / 100) × (Moratorium Months / 12). If capitalized, EMI Principal = P + Accrued Interest.',
    methodologyNotes: [
      'Banks charge simple interest during the study + grace moratorium period.',
      'Servicing simple interest during studies prevents interest capitalization and significantly lowers post-graduation EMI.',
    ],
  },
  {
    id: 'loan-eligibility',
    categoryId: 'loans',
    name: 'Loan Eligibility & DTI',
    shortName: 'Loan Eligibility',
    tagline: 'Determine maximum eligible loan principal based on income, existing EMIs, and bank FOIR / DTI ratios.',
    keywords: ['eligibility', 'foir', 'dti', 'borrowing power', 'max loan'],
    fields: [
      { id: 'monthlyIncome', label: 'Net Monthly Income', type: 'number', unit: 'currency', min: 10000, max: 10000000, step: 5000, defaultValue: 120000 },
      { id: 'existingEmi', label: 'Existing Monthly EMIs', type: 'number', unit: 'currency', min: 0, max: 5000000, step: 2000, defaultValue: 15000 },
      { id: 'foirPct', label: 'Max FOIR / DTI Ratio', type: 'number', unit: 'percent', min: 20, max: 75, step: 5, defaultValue: 50, helperText: 'Most lenders cap total EMIs at 45%–55% of net monthly income' },
      { id: 'rate', label: 'Expected Loan Rate (p.a.)', type: 'number', unit: 'percent', min: 3, max: 24, step: 0.25, defaultValue: 8.75 },
      { id: 'tenureYears', label: 'Desired Loan Tenure', type: 'number', unit: 'years', min: 1, max: 30, step: 1, defaultValue: 20 },
    ],
    formulaSummary: 'Eligible EMI = (Income × FOIR%) − Existing EMIs. Max Principal = Eligible EMI × [(1+r)^n − 1] / [r(1+r)^n].',
    methodologyNotes: [
      'FOIR (Fixed Obligation to Income Ratio) / DTI (Debt-to-Income) is the primary underwriting filter used by banks.',
      'Keeping total obligations under 40% leaves healthy liquidity for investments and emergencies.',
    ],
  },

  // =========================================================================
  // 2. MUTUAL FUNDS & INVESTING
  // =========================================================================
  {
    id: 'sip',
    categoryId: 'mutual-funds',
    name: 'Mutual Fund SIP (with Step-Up)',
    shortName: 'Mutual Fund SIP',
    tagline: 'Project wealth creation from monthly SIPs with optional annual step-up and inflation-adjusted real corpus.',
    keywords: ['sip', 'mutual fund', 'step up', 'equity', 'compounding', 'wealth'],
    fields: [
      { id: 'monthlySip', label: 'Monthly SIP Amount', type: 'number', unit: 'currency', min: 500, max: 5000000, step: 500, defaultValue: 15000 },
      { id: 'rate', label: 'Expected Annual Return', type: 'number', unit: 'percent', min: 1, max: 30, step: 0.5, defaultValue: 12 },
      { id: 'years', label: 'Investment Horizon', type: 'number', unit: 'years', min: 1, max: 40, step: 1, defaultValue: 15 },
      { id: 'stepUpPct', label: 'Annual SIP Step-Up', type: 'number', unit: 'percent', min: 0, max: 30, step: 1, defaultValue: 10, helperText: 'Automatically increase your monthly SIP every year as income grows' },
      { id: 'inflationPct', label: 'Expected Inflation (for Real Value)', type: 'number', unit: 'percent', min: 0, max: 15, step: 0.5, defaultValue: 6 },
    ],
    formulaSummary: 'Standard SIP: FV = P × [((1+i)^n − 1) / i] × (1+i), compounded monthly at i = rate/12 with yearly step-up escalation.',
    methodologyNotes: [
      'Uses annuity-due monthly compounding (each installment invests at the start of the month), matching Indian AMC calculators.',
      'Real Corpus discounts the final nominal value by cumulative inflation to show today’s equivalent purchasing power.',
    ],
  },
  {
    id: 'lumpsum',
    categoryId: 'mutual-funds',
    name: 'Mutual Fund Lumpsum',
    shortName: 'Lumpsum Investment',
    tagline: 'Forecast one-time mutual fund or equity portfolio compounding, wealth multiplier, and inflation-adjusted return.',
    keywords: ['lumpsum', 'mutual fund', 'one time', 'equity', 'portfolio'],
    fields: [
      { id: 'principal', label: 'One-Time Investment', type: 'number', unit: 'currency', min: 1000, max: 500000000, step: 10000, defaultValue: 500000 },
      { id: 'rate', label: 'Expected Annual Return', type: 'number', unit: 'percent', min: 1, max: 30, step: 0.5, defaultValue: 12 },
      { id: 'years', label: 'Time Period', type: 'number', unit: 'years', min: 1, max: 40, step: 1, defaultValue: 10 },
      { id: 'inflationPct', label: 'Expected Inflation', type: 'number', unit: 'percent', min: 0, max: 15, step: 0.5, defaultValue: 6 },
    ],
    formulaSummary: 'Future Value = P × (1 + r)^t. Wealth Multiplier = Future Value / Principal.',
    methodologyNotes: [
      'Models annual geometric compounding typical of equity mutual funds, ETFs, and index funds.',
      'Real Value reflects purchasing power adjusted for inflation over the full holding horizon.',
    ],
  },
  {
    id: 'swp',
    categoryId: 'mutual-funds',
    name: 'SWP (Systematic Withdrawal Plan)',
    shortName: 'SWP Withdrawal',
    tagline: 'Simulate regular monthly cash flow withdrawals from a mutual fund corpus and test portfolio sustainability.',
    keywords: ['swp', 'withdrawal', 'income', 'pension', 'mutual fund', 'drawdown'],
    fields: [
      { id: 'corpus', label: 'Initial Investment Corpus', type: 'number', unit: 'currency', min: 50000, max: 500000000, step: 50000, defaultValue: 5000000 },
      { id: 'monthlyWithdrawal', label: 'Monthly Withdrawal', type: 'number', unit: 'currency', min: 1000, max: 5000000, step: 1000, defaultValue: 35000 },
      { id: 'rate', label: 'Expected Annual Return', type: 'number', unit: 'percent', min: 1, max: 24, step: 0.5, defaultValue: 8.5 },
      { id: 'years', label: 'Withdrawal Duration', type: 'number', unit: 'years', min: 1, max: 40, step: 1, defaultValue: 15 },
    ],
    formulaSummary: 'Each month: Balance_m = Balance_{m-1} × (1 + r/12) − Monthly Withdrawal (floored at 0).',
    methodologyNotes: [
      'Tracks exact depletion month if your withdrawal rate exceeds portfolio return.',
      'Ideal for post-retirement monthly cash flow planning from debt or hybrid mutual funds.',
    ],
  },
  {
    id: 'cagr',
    categoryId: 'mutual-funds',
    name: 'CAGR & Absolute Return',
    shortName: 'CAGR Return',
    tagline: 'Measure annualized compound growth rate, absolute percentage gain, and implied doubling period.',
    keywords: ['cagr', 'return', 'annualized', 'growth', 'rule of 72'],
    fields: [
      { id: 'initialValue', label: 'Initial Investment Value', type: 'number', unit: 'currency', min: 100, max: 500000000, step: 5000, defaultValue: 250000 },
      { id: 'finalValue', label: 'Final Portfolio Value', type: 'number', unit: 'currency', min: 1, max: 1000000000, step: 5000, defaultValue: 750000 },
      { id: 'years', label: 'Holding Period', type: 'number', unit: 'years', min: 0.5, max: 50, step: 0.5, defaultValue: 7 },
    ],
    formulaSummary: 'CAGR = [(Final Value / Initial Value)^(1 / Years)] − 1.',
    methodologyNotes: [
      'CAGR smooths interim volatility to express growth as a constant annual compounding rate.',
      'Works for both positive gains and negative capital drawdowns.',
    ],
  },
  {
    id: 'goal-sip',
    categoryId: 'mutual-funds',
    name: 'Goal-Based SIP Planner',
    shortName: 'Goal SIP Planner',
    tagline: 'Reverse-calculate the exact monthly SIP or lumpsum required today to hit an inflation-adjusted future goal.',
    keywords: ['goal', 'education fund', 'wedding', 'house downpayment', 'target sip'],
    fields: [
      { id: 'targetToday', label: 'Goal Cost (in Today’s Money)', type: 'number', unit: 'currency', min: 50000, max: 500000000, step: 50000, defaultValue: 2500000 },
      { id: 'inflationPct', label: 'Goal Inflation Rate', type: 'number', unit: 'percent', min: 0, max: 15, step: 0.5, defaultValue: 7, helperText: 'Higher education and healthcare often inflate at 7%–10% annually' },
      { id: 'years', label: 'Years Until Goal', type: 'number', unit: 'years', min: 1, max: 35, step: 1, defaultValue: 12 },
      { id: 'rate', label: 'Expected Portfolio Return', type: 'number', unit: 'percent', min: 2, max: 24, step: 0.5, defaultValue: 12 },
    ],
    formulaSummary: 'Future Target = Today’s Cost × (1 + Inflation)^Years; Required SIP = Future Target / [(((1+i)^n − 1)/i) × (1+i)].',
    methodologyNotes: [
      'Translates a present-day cost (such as college tuition or home purchase) into its true future nominal requirement.',
      'Displays both the required monthly SIP and the equivalent one-time lumpsum investment needed today.',
    ],
  },

  // =========================================================================
  // 3. GOVERNMENT & TAX-SAVING SCHEMES
  // =========================================================================
  {
    id: 'ssy',
    categoryId: 'govt-schemes',
    name: 'Sukanya Samriddhi Yojana (SSY)',
    shortName: 'Sukanya Samriddhi',
    tagline: 'Exact 21-year SSY maturity schedule with 15 years of deposits followed by 6 years of tax-free compounding.',
    keywords: ['ssy', 'sukanya samriddhi', 'girl child', '80c', 'post office', 'govt scheme'],
    indianStatutory: true,
    fields: [
      { id: 'girlAge', label: 'Girl Child’s Current Age', type: 'number', unit: 'age', min: 0, max: 10, step: 1, defaultValue: 3, helperText: 'Account can be opened anytime from birth until age 10' },
      { id: 'yearlyDeposit', label: 'Yearly Deposit', type: 'number', unit: 'currency', min: 250, max: 150000, step: 2500, defaultValue: 150000, helperText: 'Statutory limits: ₹250 min to ₹1,50,000 max per financial year' },
      { id: 'rate', label: 'SSY Interest Rate (p.a.)', type: 'number', unit: 'percent', min: 5, max: 12, step: 0.1, defaultValue: 8.2, helperText: 'Current Govt. of India notified rate is 8.2% p.a. compounded annually' },
    ],
    formulaSummary: 'Years 1–15: Balance_y = (Balance_{y-1} + Deposit) × (1 + r). Years 16–21: Balance_y = Balance_{y-1} × (1 + r).',
    methodologyNotes: [
      'Deposits are mandatory only for the first 15 years from account opening; no deposit is needed in Years 16–21.',
      'The account matures strictly 21 years from the opening date (or upon marriage after age 18) with full EEE tax exemption.',
      'Deposits up to ₹1,50,000/year qualify for Section 80C deduction under the Old Tax Regime.',
    ],
  },
  {
    id: 'ppf',
    categoryId: 'govt-schemes',
    name: 'Public Provident Fund (PPF)',
    shortName: 'PPF Calculator',
    tagline: 'Model 15-year sovereign tax-free PPF compounding with optional 5-year extension blocks up to 50 years.',
    keywords: ['ppf', 'provident fund', '80c', 'eee', 'tax saving', 'post office'],
    indianStatutory: true,
    fields: [
      { id: 'yearlyDeposit', label: 'Yearly Investment', type: 'number', unit: 'currency', min: 500, max: 150000, step: 2500, defaultValue: 150000, helperText: 'Annual limit ₹500 to ₹1,50,000 per financial year' },
      { id: 'rate', label: 'PPF Interest Rate (p.a.)', type: 'number', unit: 'percent', min: 5, max: 12, step: 0.1, defaultValue: 7.1 },
      { id: 'years', label: 'Investment Duration', type: 'number', unit: 'years', min: 15, max: 50, step: 5, defaultValue: 15, helperText: '15-year base lock-in, extendable in 5-year blocks' },
    ],
    formulaSummary: 'FV = Deposit × [((1 + r)^t − 1) / r] × (1 + r) assuming deposit before April 5 each year.',
    methodologyNotes: [
      'Enjoys sovereign guarantee and Exempt-Exempt-Exempt (EEE) tax status on contribution, interest, and maturity.',
      'Depositing before the 5th of April each financial year maximizes full-year interest accrual.',
    ],
  },
  {
    id: 'epf',
    categoryId: 'govt-schemes',
    name: 'EPF (Employees’ Provident Fund)',
    shortName: 'EPF Corpus',
    tagline: 'Project retirement EPF balance incorporating employee/employer split, annual salary increments, and EPFO rate.',
    keywords: ['epf', 'pf', 'epfo', 'provident fund', 'salary', 'retirement'],
    indianStatutory: true,
    fields: [
      { id: 'monthlyBasic', label: 'Monthly Basic + DA', type: 'number', unit: 'currency', min: 5000, max: 1000000, step: 2500, defaultValue: 50000 },
      { id: 'currentAge', label: 'Current Age', type: 'number', unit: 'age', min: 18, max: 57, step: 1, defaultValue: 28 },
      { id: 'retirementAge', label: 'Retirement Age', type: 'number', unit: 'age', min: 45, max: 65, step: 1, defaultValue: 58 },
      { id: 'employeePct', label: 'Employee Contribution', type: 'number', unit: 'percent', min: 1, max: 50, step: 0.5, defaultValue: 12 },
      { id: 'employerPct', label: 'Employer EPF Share', type: 'number', unit: 'percent', min: 0, max: 20, step: 0.01, defaultValue: 3.67, helperText: '3.67% of Basic goes to EPF (remaining 8.33% goes to EPS pension)' },
      { id: 'salaryHikePct', label: 'Annual Salary Hike', type: 'number', unit: 'percent', min: 0, max: 25, step: 1, defaultValue: 7 },
      { id: 'rate', label: 'EPF Interest Rate (p.a.)', type: 'number', unit: 'percent', min: 5, max: 12, step: 0.05, defaultValue: 8.25 },
    ],
    formulaSummary: 'Monthly contributions accrue interest on running monthly balances and compound into principal at fiscal year-end.',
    methodologyNotes: [
      'Standard employer contribution is 12%, split as 8.33% to EPS (capped on ₹15k wage) and 3.67% to EPF.',
      'Adjust Employer EPF Share upwards if your employer contributes full 12% on actual basic above the EPS ceiling.',
    ],
  },
  {
    id: 'nsc',
    categoryId: 'govt-schemes',
    name: 'NSC (National Savings Certificate)',
    shortName: 'NSC 5-Year',
    tagline: 'Calculate 5-year fixed maturity value and year-wise reinvested interest for Post Office NSC.',
    keywords: ['nsc', 'national savings', 'post office', '80c', 'fixed'],
    indianStatutory: true,
    fields: [
      { id: 'principal', label: 'Investment Amount', type: 'number', unit: 'currency', min: 1000, max: 50000000, step: 5000, defaultValue: 200000 },
      { id: 'rate', label: 'NSC Interest Rate (p.a.)', type: 'number', unit: 'percent', min: 4, max: 12, step: 0.1, defaultValue: 7.7, helperText: 'Fixed 5-year lock-in compounded annually (no upper deposit cap)' },
    ],
    formulaSummary: 'Maturity Value = Principal × (1 + r)^5 (compounded annually, paid at maturity).',
    methodologyNotes: [
      'Interest accrued in Years 1 through 4 is deemed reinvested and eligible for Section 80C deduction under the Old Regime.',
      'Year 5 interest is paid out at maturity and taxed at your marginal slab rate.',
    ],
  },
  {
    id: 'scss',
    categoryId: 'govt-schemes',
    name: 'Senior Citizens Savings Scheme (SCSS)',
    shortName: 'SCSS Pension',
    tagline: 'Estimate guaranteed quarterly interest payouts and total 5-year sovereign income for senior citizens.',
    keywords: ['scss', 'senior citizen', 'quarterly income', 'post office', 'pension'],
    indianStatutory: true,
    fields: [
      { id: 'principal', label: 'Deposit Amount', type: 'number', unit: 'currency', min: 1000, max: 3000000, step: 25000, defaultValue: 1500000, helperText: 'Maximum statutory deposit limit is ₹30,00,000 per individual' },
      { id: 'rate', label: 'SCSS Interest Rate (p.a.)', type: 'number', unit: 'percent', min: 5, max: 12, step: 0.1, defaultValue: 8.2 },
    ],
    formulaSummary: 'Quarterly Payout = Principal × (Rate / 100) / 4; Total 5-Year Interest = Quarterly Payout × 20.',
    methodologyNotes: [
      'Interest is paid directly to your bank account every quarter (non-compounding) while principal returns intact after 5 years.',
      'Open to citizens aged 60+ (or 55+ on voluntary/superannuation retirement).',
    ],
  },

  // =========================================================================
  // 4. DEPOSITS & FIXED INCOME
  // =========================================================================
  {
    id: 'fd',
    categoryId: 'fixed-income',
    name: 'Fixed Deposit (FD)',
    shortName: 'Fixed Deposit',
    tagline: 'Compute exact term deposit maturity, total interest earned, and effective annual yield (APY).',
    keywords: ['fd', 'fixed deposit', 'cd', 'certificate of deposit', 'bank deposit', 'apy'],
    fields: [
      { id: 'principal', label: 'Deposit Amount', type: 'number', unit: 'currency', min: 1000, max: 500000000, step: 10000, defaultValue: 500000 },
      { id: 'rate', label: 'Interest Rate (p.a.)', type: 'number', unit: 'percent', min: 1, max: 15, step: 0.1, defaultValue: 7.25 },
      { id: 'years', label: 'Tenure', type: 'number', unit: 'years', min: 1, max: 25, step: 1, defaultValue: 5 },
      {
        id: 'compounding',
        label: 'Compounding Frequency',
        type: 'segmented',
        defaultValue: '4',
        options: [
          { value: '12', label: 'Monthly' },
          { value: '4', label: 'Quarterly' },
          { value: '2', label: 'Half-Yearly' },
          { value: '1', label: 'Yearly' },
        ],
      },
    ],
    formulaSummary: 'Maturity = P × (1 + r/n)^(n×t); Effective APY = (1 + r/n)^n − 1.',
    methodologyNotes: [
      'Most commercial banks compound cumulative Fixed Deposits quarterly (n = 4).',
      'Effective Annual Yield (APY) lets you compare deposits with different compounding schedules on an apples-to-apples basis.',
    ],
  },
  {
    id: 'rd',
    categoryId: 'fixed-income',
    name: 'Recurring Deposit (RD)',
    shortName: 'Recurring Deposit',
    tagline: 'Calculate bank Recurring Deposit maturity using standard quarterly compounding on monthly installments.',
    keywords: ['rd', 'recurring deposit', 'monthly savings', 'bank'],
    fields: [
      { id: 'monthlyDeposit', label: 'Monthly Deposit', type: 'number', unit: 'currency', min: 500, max: 1000000, step: 500, defaultValue: 10000 },
      { id: 'rate', label: 'Interest Rate (p.a.)', type: 'number', unit: 'percent', min: 1, max: 15, step: 0.1, defaultValue: 7.0 },
      { id: 'years', label: 'Tenure', type: 'number', unit: 'years', min: 1, max: 10, step: 1, defaultValue: 5 },
    ],
    formulaSummary: 'Maturity = Σ_{k=1..N} M × (1 + r/4)^(4 × k/12), matching standard IBA quarterly compounding.',
    methodologyNotes: [
      'Each monthly deposit earns quarterly compounded interest for the exact remaining months until maturity.',
      'Interest earned on RDs is taxable at your slab rate without indexation benefits.',
    ],
  },
  {
    id: 'compound-interest',
    categoryId: 'fixed-income',
    name: 'Compound Interest',
    shortName: 'Compound Interest',
    tagline: 'General-purpose compounding engine with flexible frequencies and optional monthly contributions.',
    keywords: ['compound interest', 'ci', 'apy', 'savings', 'exponential'],
    fields: [
      { id: 'principal', label: 'Initial Principal', type: 'number', unit: 'currency', min: 0, max: 500000000, step: 10000, defaultValue: 200000 },
      { id: 'monthlyContribution', label: 'Monthly Addition', type: 'number', unit: 'currency', min: 0, max: 5000000, step: 1000, defaultValue: 5000 },
      { id: 'rate', label: 'Annual Interest Rate', type: 'number', unit: 'percent', min: 0.5, max: 30, step: 0.25, defaultValue: 8.0 },
      { id: 'years', label: 'Time Horizon', type: 'number', unit: 'years', min: 1, max: 40, step: 1, defaultValue: 10 },
      {
        id: 'compounding',
        label: 'Compounding',
        type: 'segmented',
        defaultValue: '12',
        options: [
          { value: '365', label: 'Daily' },
          { value: '12', label: 'Monthly' },
          { value: '4', label: 'Quarterly' },
          { value: '1', label: 'Yearly' },
        ],
      },
    ],
    formulaSummary: 'A = P(1 + r/n)^(nt) + Monthly Contributions compounded at effective monthly equivalent rate.',
    methodologyNotes: [
      'Higher compounding frequency produces a higher effective APY for the same nominal interest rate.',
      'Supports pure lumpsum compounding (set Monthly Addition to 0) or hybrid savings plans.',
    ],
  },
  {
    id: 'bond-ytm',
    categoryId: 'fixed-income',
    name: 'Bond Yield to Maturity (YTM)',
    shortName: 'Bond YTM',
    tagline: 'Solve exact bond Yield-to-Maturity (YTM), current yield, and premium/discount status from market price.',
    keywords: ['bond', 'ytm', 'yield', 'coupon', 'debenture', 'ncd', 'fixed income'],
    fields: [
      { id: 'faceValue', label: 'Face / Par Value', type: 'number', unit: 'currency', min: 100, max: 10000000, step: 100, defaultValue: 1000 },
      { id: 'couponRate', label: 'Annual Coupon Rate', type: 'number', unit: 'percent', min: 0, max: 20, step: 0.25, defaultValue: 8.0 },
      { id: 'marketPrice', label: 'Current Market Price', type: 'number', unit: 'currency', min: 50, max: 15000000, step: 10, defaultValue: 940 },
      { id: 'years', label: 'Years to Maturity', type: 'number', unit: 'years', min: 1, max: 40, step: 1, defaultValue: 7 },
      {
        id: 'frequency',
        label: 'Coupon Frequency',
        type: 'segmented',
        defaultValue: '2',
        options: [
          { value: '1', label: 'Annual' },
          { value: '2', label: 'Semi-Annual' },
        ],
      },
    ],
    formulaSummary: 'Market Price = Σ [Coupon / (1 + y/m)^t] + [Face Value / (1 + y/m)^N], solved numerically for exact YTM (y).',
    methodologyNotes: [
      'When a bond trades below face value (at a discount), YTM exceeds the coupon rate due to capital appreciation at redemption.',
      'When trading above par (at a premium), YTM is lower than the stated coupon rate.',
    ],
  },

  // =========================================================================
  // 5. RETIREMENT & WEALTH PLANNING
  // =========================================================================
  {
    id: 'nps',
    categoryId: 'retirement',
    name: 'National Pension System (NPS)',
    shortName: 'NPS Pension',
    tagline: 'Project NPS retirement corpus, 60% tax-free lumpsum withdrawal, annuity allocation, and monthly pension.',
    keywords: ['nps', 'pension', 'annuity', 'retirement', '80ccd'],
    indianStatutory: true,
    fields: [
      { id: 'monthlyContribution', label: 'Monthly Contribution', type: 'number', unit: 'currency', min: 500, max: 1000000, step: 500, defaultValue: 10000 },
      { id: 'currentAge', label: 'Current Age', type: 'number', unit: 'age', min: 18, max: 58, step: 1, defaultValue: 30 },
      { id: 'retirementAge', label: 'Retirement Age', type: 'number', unit: 'age', min: 45, max: 70, step: 1, defaultValue: 60 },
      { id: 'rate', label: 'Expected NPS Return', type: 'number', unit: 'percent', min: 5, max: 16, step: 0.5, defaultValue: 10 },
      { id: 'annuityPct', label: 'Annuity Purchase Share', type: 'number', unit: 'percent', min: 40, max: 100, step: 5, defaultValue: 40, helperText: 'Minimum 40% of retirement corpus must be allocated to an annuity plan' },
      { id: 'annuityRate', label: 'Expected Annuity Rate', type: 'number', unit: 'percent', min: 4, max: 10, step: 0.25, defaultValue: 6.5 },
    ],
    formulaSummary: 'Lumpsum = Corpus × (1 − Annuity%); Monthly Pension = (Corpus × Annuity% × Annuity Rate) / 12.',
    methodologyNotes: [
      'Up to 60% of the accumulated NPS Tier-I corpus can be withdrawn tax-free at age 60.',
      'The remaining annuity allocation generates a regular taxable pension based on prevailing insurer annuity rates.',
    ],
  },
  {
    id: 'fire',
    categoryId: 'retirement',
    name: 'FIRE & Retirement Corpus',
    shortName: 'FIRE Corpus',
    tagline: 'Calculate Lean, Standard, and Fat FIRE numbers with inflation-adjusted retirement expenses and drawdown.',
    keywords: ['fire', 'retirement', 'financial independence', '4 percent rule', 'corpus'],
    fields: [
      { id: 'annualExpenses', label: 'Current Annual Expenses', type: 'number', unit: 'currency', min: 50000, max: 100000000, step: 50000, defaultValue: 1200000 },
      { id: 'currentAge', label: 'Current Age', type: 'number', unit: 'age', min: 18, max: 65, step: 1, defaultValue: 32 },
      { id: 'retirementAge', label: 'Target Retirement Age', type: 'number', unit: 'age', min: 25, max: 75, step: 1, defaultValue: 50 },
      { id: 'lifeExpectancy', label: 'Plan Until Age', type: 'number', unit: 'age', min: 65, max: 100, step: 1, defaultValue: 85 },
      { id: 'inflationPct', label: 'Expected Inflation', type: 'number', unit: 'percent', min: 1, max: 12, step: 0.5, defaultValue: 6 },
      { id: 'postReturnPct', label: 'Post-Retirement Return', type: 'number', unit: 'percent', min: 3, max: 15, step: 0.5, defaultValue: 8 },
      { id: 'swrPct', label: 'Safe Withdrawal Rate (SWR)', type: 'number', unit: 'percent', min: 2, max: 6, step: 0.25, defaultValue: 4, helperText: 'Classic 4% rule = 25× annual expenses; 3.5% = ~28.6× for longer retirements' },
    ],
    formulaSummary: 'Future Expense = Current Expense × (1 + Inflation)^Years; Standard FIRE = Future Expense / (SWR / 100).',
    methodologyNotes: [
      'Lean FIRE (75%) covers essential living; Fat FIRE (150%) budgets for luxury travel and discretionary lifestyle.',
      'The drawdown table verifies whether your Standard FIRE corpus sustains inflation-indexed withdrawals through your planned lifespan.',
    ],
  },
  {
    id: 'gratuity',
    categoryId: 'retirement',
    name: 'Gratuity Calculator',
    shortName: 'Gratuity',
    tagline: 'Compute statutory end-of-service gratuity payout under the Payment of Gratuity Act.',
    keywords: ['gratuity', 'severance', 'employment', 'salary', 'retirement'],
    indianStatutory: true,
    fields: [
      { id: 'monthlyBasic', label: 'Last Drawn Monthly Basic + DA', type: 'number', unit: 'currency', min: 5000, max: 2000000, step: 2500, defaultValue: 80000 },
      { id: 'yearsOfService', label: 'Completed Years of Service', type: 'number', unit: 'years', min: 5, max: 45, step: 1, defaultValue: 10, helperText: 'Minimum 5 continuous years required; service > 6 months rounds up' },
      {
        id: 'coverage',
        label: 'Gratuity Act Coverage',
        type: 'segmented',
        defaultValue: 'covered',
        options: [
          { value: 'covered', label: 'Covered (÷ 26 days)' },
          { value: 'non-covered', label: 'Non-Covered (÷ 30 days)' },
        ],
      },
    ],
    formulaSummary: 'Covered Act Formula: Gratuity = (15 × Last Basic+DA × Years) / 26. Non-Covered: (15 × Salary × Years) / 30.',
    methodologyNotes: [
      'Applies to organizations with 10 or more employees under the Payment of Gratuity Act, 1972.',
      'Tax exemption cap for private-sector employees is up to ₹20,00,000 under Section 10(10).',
    ],
  },

  // =========================================================================
  // 6. TAX, SALARY & PERSONAL FINANCE
  // =========================================================================
  {
    id: 'income-tax',
    categoryId: 'tax-personal',
    name: 'Income Tax (Old vs New Regime)',
    shortName: 'Income Tax',
    tagline: 'Compare FY 2025-26 New Tax Regime slabs (with ₹12L 87A rebate) against Old Regime deductions side by side.',
    keywords: ['income tax', 'new regime', 'old regime', '80c', 'rebate', 'slab', 'salary'],
    indianStatutory: true,
    fields: [
      { id: 'grossIncome', label: 'Annual Gross Income', type: 'number', unit: 'currency', min: 100000, max: 50000000, step: 50000, defaultValue: 1500000 },
      { id: 'deduction80C', label: 'Section 80C (PPF/ELSS/SSY/EPF)', type: 'number', unit: 'currency', min: 0, max: 150000, step: 10000, defaultValue: 150000, helperText: 'Applies to Old Regime only (max ₹1,50,000)' },
      { id: 'deduction80D', label: 'Section 80D Health Insurance', type: 'number', unit: 'currency', min: 0, max: 100000, step: 5000, defaultValue: 25000, helperText: 'Applies to Old Regime only' },
      { id: 'hraAndOther', label: 'HRA + Home Loan Sec 24b + 80CCD(1B)', type: 'number', unit: 'currency', min: 0, max: 2000000, step: 25000, defaultValue: 200000, helperText: 'Combined additional Old Regime exemptions & deductions' },
    ],
    formulaSummary: 'New Regime: ₹75k Std Deduction + FY25-26 Slabs (0–4L:0%, 4–8L:5%, 8–12L:10%, 12–16L:15%, 16–20L:20%, 20–24L:25%, >24L:30%) + 87A Rebate ≤ ₹12L + 4% Cess.',
    methodologyNotes: [
      'Includes ₹75,000 Standard Deduction under New Regime and ₹50,000 under Old Regime for salaried individuals.',
      'Under FY 2025-26 New Regime, salaried income up to ₹12.75L (₹12L taxable) attracts zero tax due to Section 87A rebate with marginal relief.',
      '4% Health & Education Cess is applied on total computed tax (excludes high-income surcharge above ₹50L).',
    ],
  },
  {
    id: 'hra',
    categoryId: 'tax-personal',
    name: 'HRA Tax Exemption',
    shortName: 'HRA Exemption',
    tagline: 'Evaluate all three Income Tax Act Section 10(13A) rules to determine exempt vs taxable House Rent Allowance.',
    keywords: ['hra', 'house rent', 'salary', 'tax exemption', 'metro'],
    indianStatutory: true,
    fields: [
      { id: 'basicSalary', label: 'Annual Basic Salary + DA', type: 'number', unit: 'currency', min: 50000, max: 20000000, step: 25000, defaultValue: 800000 },
      { id: 'hraReceived', label: 'Annual HRA Received', type: 'number', unit: 'currency', min: 0, max: 10000000, step: 10000, defaultValue: 320000 },
      { id: 'rentPaid', label: 'Annual Actual Rent Paid', type: 'number', unit: 'currency', min: 0, max: 10000000, step: 12000, defaultValue: 300000 },
      {
        id: 'cityType',
        label: 'City Classification',
        type: 'segmented',
        defaultValue: 'metro',
        options: [
          { value: 'metro', label: 'Metro (50%)' },
          { value: 'non-metro', label: 'Non-Metro (40%)' },
        ],
      },
    ],
    formulaSummary: 'Exempt HRA = min(Actual HRA Received, Rent Paid − 10% of Basic, 50% or 40% of Basic).',
    methodologyNotes: [
      'Metro cities under Income Tax rules are Delhi, Mumbai, Kolkata, and Chennai (50%); all other cities use 40%.',
      'HRA tax exemption is available under the Old Tax Regime only.',
    ],
  },
  {
    id: 'inflation',
    categoryId: 'tax-personal',
    name: 'Inflation & Purchasing Power',
    shortName: 'Inflation Impact',
    tagline: 'Measure how compounding inflation raises future living costs and erodes the real value of idle cash.',
    keywords: ['inflation', 'purchasing power', 'cpi', 'real value', 'cost of living'],
    fields: [
      { id: 'currentCost', label: 'Current Cost / Cash Amount', type: 'number', unit: 'currency', min: 1000, max: 500000000, step: 10000, defaultValue: 1000000 },
      { id: 'inflationPct', label: 'Annual Inflation Rate', type: 'number', unit: 'percent', min: 0.5, max: 20, step: 0.5, defaultValue: 6 },
      { id: 'years', label: 'Time Horizon', type: 'number', unit: 'years', min: 1, max: 40, step: 1, defaultValue: 15 },
    ],
    formulaSummary: 'Future Equivalent Cost = Present × (1 + i)^t; Real Value of Same Cash = Present / (1 + i)^t.',
    methodologyNotes: [
      'Shows both sides of inflation: how much more an item will cost, and how much less today’s cash will buy.',
      'Even 6% annual inflation cuts cash purchasing power roughly in half every 12 years.',
    ],
  },

  // =========================================================================
  // 7. BUSINESS & CORPORATE FINANCE
  // =========================================================================
  {
    id: 'gst',
    categoryId: 'business-corporate',
    name: 'GST / Sales Tax Calculator',
    shortName: 'GST / VAT',
    tagline: 'Add or reverse-extract GST/VAT with instant CGST + SGST split and net/gross invoice verification.',
    keywords: ['gst', 'vat', 'sales tax', 'cgst', 'sgst', 'invoice', 'tax'],
    fields: [
      { id: 'amount', label: 'Invoice / Base Amount', type: 'number', unit: 'currency', min: 1, max: 500000000, step: 500, defaultValue: 50000 },
      { id: 'taxRate', label: 'GST / Tax Slab', type: 'number', unit: 'percent', min: 0, max: 40, step: 1, defaultValue: 18, helperText: 'Standard Indian GST slabs: 5%, 12%, 18%, 28%' },
      {
        id: 'mode',
        label: 'Calculation Mode',
        type: 'segmented',
        defaultValue: 'exclusive',
        options: [
          { value: 'exclusive', label: 'Add GST (Exclusive)' },
          { value: 'inclusive', label: 'Remove GST (Inclusive)' },
        ],
      },
    ],
    formulaSummary: 'Exclusive: Tax = Base × (Rate/100). Inclusive: Base = Gross / (1 + Rate/100); CGST = SGST = Tax / 2.',
    methodologyNotes: [
      'Intra-state supplies split total GST equally into CGST and SGST; inter-state supplies apply the combined rate as IGST.',
      'Inclusive mode accurately backs out net taxable revenue from tax-inclusive retail MRPs.',
    ],
  },
  {
    id: 'margin-breakeven',
    categoryId: 'business-corporate',
    name: 'Profit Margin, Markup & Breakeven',
    shortName: 'Margin & Breakeven',
    tagline: 'Analyze unit economics, gross margin vs markup percentage, breakeven volume, and monthly operating profit.',
    keywords: ['margin', 'markup', 'breakeven', 'unit economics', 'pricing', 'profit'],
    fields: [
      { id: 'unitCost', label: 'Variable Cost per Unit', type: 'number', unit: 'currency', min: 1, max: 10000000, step: 50, defaultValue: 600 },
      { id: 'sellingPrice', label: 'Selling Price per Unit', type: 'number', unit: 'currency', min: 1, max: 20000000, step: 50, defaultValue: 1000 },
      { id: 'fixedCosts', label: 'Monthly Fixed Overhead', type: 'number', unit: 'currency', min: 0, max: 100000000, step: 10000, defaultValue: 200000 },
      { id: 'monthlyUnits', label: 'Expected Monthly Units Sold', type: 'number', unit: 'number', min: 1, max: 1000000, step: 25, defaultValue: 800 },
    ],
    formulaSummary: 'Gross Margin = (Price − Cost) / Price; Markup = (Price − Cost) / Cost; Breakeven Units = Fixed Costs / Unit Contribution.',
    methodologyNotes: [
      'Distinguishes Margin (profit share of revenue) from Markup (profit percentage over cost) — a common pricing error.',
      'Breakeven point shows the minimum monthly sales volume needed to cover all fixed overheads.',
    ],
  },
  {
    id: 'npv-irr',
    categoryId: 'business-corporate',
    name: 'DCF / NPV & IRR Valuation',
    shortName: 'NPV & IRR',
    tagline: 'Evaluate capital budgeting projects using Net Present Value, Internal Rate of Return, Profitability Index, and Payback.',
    keywords: ['npv', 'irr', 'dcf', 'wacc', 'payback', 'capital budgeting', 'corporate finance'],
    fields: [
      { id: 'initialOutlay', label: 'Initial Capital Outlay', type: 'number', unit: 'currency', min: 10000, max: 500000000, step: 50000, defaultValue: 2500000 },
      { id: 'discountRate', label: 'Discount Rate (WACC)', type: 'number', unit: 'percent', min: 1, max: 35, step: 0.5, defaultValue: 12 },
      { id: 'year1CashFlow', label: 'Year 1 Free Cash Inflow', type: 'number', unit: 'currency', min: 1000, max: 500000000, step: 25000, defaultValue: 750000 },
      { id: 'growthPct', label: 'Annual Cash Flow Growth', type: 'number', unit: 'percent', min: -10, max: 35, step: 1, defaultValue: 8 },
      { id: 'years', label: 'Project Life', type: 'number', unit: 'years', min: 2, max: 20, step: 1, defaultValue: 6 },
    ],
    formulaSummary: 'NPV = −Initial Outlay + Σ [CF_t / (1 + WACC)^t]; IRR is the discount rate where NPV = 0.',
    methodologyNotes: [
      'A positive NPV (and IRR exceeding WACC) indicates the project creates shareholder value above its cost of capital.',
      'Profitability Index (PI) = PV of Future Cash Flows / Initial Outlay; values above 1.0× signal value creation.',
    ],
  },
];

export function getCalculatorById(id: string): CalculatorDefinition {
  return CALCULATORS.find((c) => c.id === id) ?? CALCULATORS[0];
}

export function getCategoryById(id: string): CategoryGroup {
  return CATEGORY_GROUPS.find((g) => g.id === id) ?? CATEGORY_GROUPS[0];
}

export function getDefaultInputs(calc: CalculatorDefinition): InputValues {
  const values: InputValues = {};
  for (const field of calc.fields) {
    values[field.id] = field.defaultValue;
  }
  return values;
}
