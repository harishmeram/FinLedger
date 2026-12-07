import { CategoryId } from './types';

export interface GlossaryEntry {
  id: string;
  term: string;
  acronym?: string;
  categoryId: CategoryId;
  definition: string;
  example: string;
  relatedCalculatorIds: string[];
}

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  // =========================================================================
  // 1. LOANS & CREDIT
  // =========================================================================
  {
    id: 'emi',
    term: 'Equated Monthly Installment (EMI)',
    acronym: 'EMI',
    categoryId: 'loans',
    definition:
      'A fixed payment amount made by a borrower to a lender on a set date every month. Each EMI combines both interest on the remaining loan balance and a portion of principal repayment.',
    example:
      'A ₹5,00,000 personal loan at 10.5% p.a. for 5 years has a fixed EMI of ₹10,747 per month for 60 months.',
    relatedCalculatorIds: ['personal-loan', 'home-loan', 'car-loan'],
  },
  {
    id: 'amortization',
    term: 'Amortization Schedule',
    categoryId: 'loans',
    definition:
      'A complete period-by-period repayment table showing how each loan installment is split between interest and principal until the balance reaches zero. Early payments are interest-heavy, while later payments pay down mostly principal.',
    example:
      'In Year 1 of a 5-year loan, interest may form 38% of your payments; by Year 5, over 94% goes directly toward principal.',
    relatedCalculatorIds: ['personal-loan', 'home-loan'],
  },
  {
    id: 'ltv',
    term: 'Loan-to-Value Ratio (LTV)',
    acronym: 'LTV',
    categoryId: 'loans',
    definition:
      'The percentage of a property or asset’s appraised price that is financed through a loan rather than your down payment. Lenders cap LTV (commonly at 75%–85% for mortgages) to manage collateral risk.',
    example:
      'On an ₹80,00,000 home with a 20% down payment (₹16,00,000), the ₹64,00,000 mortgage represents an 80% LTV ratio.',
    relatedCalculatorIds: ['home-loan'],
  },
  {
    id: 'foir-dti',
    term: 'FOIR / Debt-to-Income Ratio (DTI)',
    acronym: 'FOIR / DTI',
    categoryId: 'loans',
    definition:
      'Fixed Obligation to Income Ratio (FOIR), also called DTI globally, measures the share of your net monthly income committed to recurring debt repayments. Banks typically require total EMIs to stay below 45%–55% of income.',
    example:
      'With ₹1,20,000 monthly net income and a 50% FOIR limit, total combined EMIs across all loans cannot exceed ₹60,000.',
    relatedCalculatorIds: ['loan-eligibility'],
  },
  {
    id: 'moratorium',
    term: 'Moratorium Period',
    categoryId: 'loans',
    definition:
      'An approved repayment holiday—common in education loans—during which the borrower is not required to pay regular EMIs. Simple interest still accrues during the moratorium and is either paid monthly or capitalized (added to principal) when EMIs begin.',
    example:
      'A 2-year degree plus 6-month job-search grace period creates a 30-month moratorium before full EMI repayment starts.',
    relatedCalculatorIds: ['education-loan'],
  },
  {
    id: 'prepayment',
    term: 'Principal Prepayment',
    categoryId: 'loans',
    definition:
      'An extra lump-sum or recurring payment made above your scheduled EMI that directly reduces the outstanding loan principal. Because interest is calculated on the remaining balance, prepaying early saves disproportionate future interest.',
    example:
      'Adding ₹50,000 once a year toward a ₹5,00,000 personal loan cuts months off the tenure and trims tens of thousands in interest.',
    relatedCalculatorIds: ['personal-loan', 'home-loan'],
  },

  // =========================================================================
  // 2. MUTUAL FUNDS & INVESTING
  // =========================================================================
  {
    id: 'sip',
    term: 'Systematic Investment Plan (SIP)',
    acronym: 'SIP',
    categoryId: 'mutual-funds',
    definition:
      'An automated investment strategy where a fixed sum is invested into a mutual fund at regular intervals (usually monthly). SIPs enforce discipline and average out purchase costs across market ups and downs (rupee-cost averaging).',
    example:
      'Investing ₹15,000 every month at 12% annualized return builds a much larger corpus over 15 years than total cash contributed.',
    relatedCalculatorIds: ['sip', 'goal-sip'],
  },
  {
    id: 'step-up-sip',
    term: 'Step-Up (Top-Up) SIP',
    categoryId: 'mutual-funds',
    definition:
      'A SIP variant where your monthly contribution automatically increases by a fixed percentage each year in line with salary increments, dramatically accelerating long-term wealth creation.',
    example:
      'Starting with ₹15,000/month and stepping up by 10% annually means you invest ₹16,500/month in Year 2 and ₹18,150/month in Year 3.',
    relatedCalculatorIds: ['sip'],
  },
  {
    id: 'swp',
    term: 'Systematic Withdrawal Plan (SWP)',
    acronym: 'SWP',
    categoryId: 'mutual-funds',
    definition:
      'The inverse of a SIP: you withdraw a fixed amount periodically from an existing mutual fund corpus while the remaining balance stays invested and continues earning returns.',
    example:
      'Withdrawing ₹35,000/month from a ₹50,00,000 hybrid fund earning 8.5% p.a. provides steady income while preserving capital.',
    relatedCalculatorIds: ['swp'],
  },
  {
    id: 'cagr',
    term: 'Compound Annual Growth Rate (CAGR)',
    acronym: 'CAGR',
    categoryId: 'mutual-funds',
    definition:
      'The smoothed, constant annual rate at which an investment would have grown from its starting value to its ending value over a multi-year period, assuming all profits were reinvested.',
    example:
      'Turning ₹2,50,000 into ₹7,50,000 in 7 years is a 200% absolute gain, which equals a 16.99% CAGR.',
    relatedCalculatorIds: ['cagr', 'lumpsum'],
  },
  {
    id: 'absolute-return',
    term: 'Absolute Return',
    categoryId: 'mutual-funds',
    definition:
      'The total percentage gain or loss on an investment from start to finish, ignoring how long the money was held. Useful for horizons under 1 year, whereas CAGR is preferred for multi-year comparisons.',
    example:
      'Buying a fund at ₹100 and selling at ₹150 yields a 50% absolute return whether it took 6 months or 5 years.',
    relatedCalculatorIds: ['cagr', 'lumpsum'],
  },
  {
    id: 'real-vs-nominal',
    term: 'Nominal vs. Real (Inflation-Adjusted) Value',
    categoryId: 'mutual-funds',
    definition:
      'Nominal value is the face-value currency figure you see on a future account statement. Real value discounts that future sum by expected inflation to show what it can actually buy in today’s money.',
    example:
      '₹1 crore received 15 years from now at 6% annual inflation has the real purchasing power of roughly ₹41.7 lakh today.',
    relatedCalculatorIds: ['sip', 'lumpsum', 'inflation'],
  },

  // =========================================================================
  // 3. GOVERNMENT & TAX-SAVING SCHEMES
  // =========================================================================
  {
    id: 'ssy',
    term: 'Sukanya Samriddhi Yojana (SSY)',
    acronym: 'SSY',
    categoryId: 'govt-schemes',
    definition:
      'A Government of India small-savings scheme exclusively for a girl child under age 10. Parents deposit for 15 years, and the balance compounds tax-free for 6 additional years until full maturity at Year 21.',
    example:
      'Depositing ₹1,50,000 annually for 15 years (₹22.5L total) at 8.2% p.a. matures tax-free at Year 21 with over ₹71L.',
    relatedCalculatorIds: ['ssy'],
  },
  {
    id: 'eee-status',
    term: 'EEE (Exempt-Exempt-Exempt) Tax Status',
    acronym: 'EEE',
    categoryId: 'govt-schemes',
    definition:
      'The most favorable tax classification for savings instruments: your initial contribution qualifies for tax deduction (under the Old Regime), annual interest accrued is tax-free, and the final maturity corpus is completely tax-exempt.',
    example:
      'Both Sukanya Samriddhi Yojana (SSY) and Public Provident Fund (PPF) carry sovereign EEE tax status.',
    relatedCalculatorIds: ['ssy', 'ppf'],
  },
  {
    id: 'ppf',
    term: 'Public Provident Fund (PPF)',
    acronym: 'PPF',
    categoryId: 'govt-schemes',
    definition:
      'A sovereign-backed, long-term tax-saving scheme with a 15-year lock-in (extendable in 5-year blocks). Interest rates are notified quarterly by the Ministry of Finance and compounded annually.',
    example:
      'Investing ₹1,50,000 before April 5 every year for 15 years at 7.1% builds an entirely tax-free ₹40.68 lakh corpus.',
    relatedCalculatorIds: ['ppf'],
  },
  {
    id: 'epf-eps',
    term: 'EPF & EPS (Provident Fund Split)',
    acronym: 'EPF / EPS',
    categoryId: 'govt-schemes',
    definition:
      'Under India’s Employees’ Provident Fund Organization (EPFO), employees contribute 12% of Basic + DA to EPF. The employer’s matching 12% splits into 8.33% toward the Employees’ Pension Scheme (EPS, capped on ₹15k wage) and 3.67% into EPF.',
    example:
      'On a ₹50,000 Basic salary, the employee puts ₹6,000/month into EPF while the employer’s EPF share compounds alongside it.',
    relatedCalculatorIds: ['epf'],
  },
  {
    id: 'nsc',
    term: 'National Savings Certificate (NSC)',
    acronym: 'NSC',
    categoryId: 'govt-schemes',
    definition:
      'A 5-year fixed-income Post Office savings bond with sovereign backing and annual compounding. Interest earned in Years 1–4 is deemed reinvested and eligible for Section 80C deduction under the Old Regime.',
    example:
      'A ₹2,00,000 NSC certificate at 7.7% p.a. grows to ₹2,89,807 at the end of 5 years.',
    relatedCalculatorIds: ['nsc'],
  },
  {
    id: 'scss',
    term: 'Senior Citizens Savings Scheme (SCSS)',
    acronym: 'SCSS',
    categoryId: 'govt-schemes',
    definition:
      'A government-backed 5-year deposit plan for residents aged 60+ (up to ₹30 lakh per person) that pays fixed, guaranteed simple interest directly into the depositor’s bank account every quarter.',
    example:
      'Depositing ₹15,00,000 at 8.2% p.a. pays ₹30,750 every quarter for 20 quarters while returning the full ₹15L at maturity.',
    relatedCalculatorIds: ['scss'],
  },

  // =========================================================================
  // 4. DEPOSITS & FIXED INCOME
  // =========================================================================
  {
    id: 'apy',
    term: 'Effective Annual Yield (APY)',
    acronym: 'APY',
    categoryId: 'fixed-income',
    definition:
      'The true yearly rate of return earned on a deposit after accounting for intra-year compounding (monthly, quarterly, or daily). APY allows fair comparison between products with different compounding schedules.',
    example:
      'A 7.25% nominal Fixed Deposit compounded quarterly delivers a higher effective APY of 7.45%.',
    relatedCalculatorIds: ['fd', 'compound-interest'],
  },
  {
    id: 'compounding-frequency',
    term: 'Compounding Frequency',
    categoryId: 'fixed-income',
    definition:
      'How often accrued interest is added back to the principal so it begins earning interest itself (daily, monthly, quarterly, half-yearly, or annually). More frequent compounding increases final maturity value.',
    example:
      'Most commercial bank Fixed Deposits and Recurring Deposits compound interest quarterly (4 times a year).',
    relatedCalculatorIds: ['fd', 'rd', 'compound-interest'],
  },
  {
    id: 'rd',
    term: 'Recurring Deposit (RD)',
    acronym: 'RD',
    categoryId: 'fixed-income',
    definition:
      'A bank term deposit where you commit to saving a fixed amount every month for a predetermined tenure (1–10 years) at a locked-in interest rate, typically compounded quarterly.',
    example:
      'Saving ₹10,000/month in a 5-year RD at 7.0% deposits ₹6,00,000 and matures to roughly ₹7,19,000.',
    relatedCalculatorIds: ['rd'],
  },
  {
    id: 'ytm',
    term: 'Yield to Maturity (YTM)',
    acronym: 'YTM',
    categoryId: 'fixed-income',
    definition:
      'The total annualized return anticipated on a bond if you buy it at its current market price and hold it until maturity, factoring in all future coupon payments plus any capital gain or loss at redemption.',
    example:
      'Buying a ₹1,000 par bond with an 8% coupon at a discounted price of ₹940 for 7 years delivers a YTM of 9.20%.',
    relatedCalculatorIds: ['bond-ytm'],
  },
  {
    id: 'coupon-vs-current-yield',
    term: 'Coupon Rate vs. Current Yield',
    categoryId: 'fixed-income',
    definition:
      'Coupon rate is the fixed annual interest stated as a percentage of the bond’s face (par) value. Current yield divides that annual coupon by the bond’s actual current market price.',
    example:
      'An ₹80 annual coupon on a ₹1,000 face-value bond has an 8.0% coupon rate, but if purchased for ₹940, its current yield is 8.51%.',
    relatedCalculatorIds: ['bond-ytm'],
  },
  {
    id: 'par-premium-discount',
    term: 'Par, Discount & Premium Bonds',
    categoryId: 'fixed-income',
    definition:
      'A bond trades at Par when market price equals face value, at a Discount when market price is below face value (because market rates rose above the coupon), and at a Premium when market price exceeds face value.',
    example:
      'Discount bonds always have a YTM higher than their coupon rate; premium bonds have a YTM lower than their coupon rate.',
    relatedCalculatorIds: ['bond-ytm'],
  },

  // =========================================================================
  // 5. RETIREMENT & WEALTH PLANNING
  // =========================================================================
  {
    id: 'nps',
    term: 'National Pension System (NPS)',
    acronym: 'NPS',
    categoryId: 'retirement',
    definition:
      'A regulated, market-linked retirement savings system. At age 60, subscribers can withdraw up to 60% of the accumulated Tier-I corpus tax-free as a lumpsum and must allocate at least 40% to purchase an annuity for lifelong monthly pension.',
    example:
      'A ₹2 crore NPS corpus at 60 can yield ₹1.2 crore tax-free cash plus ₹80 lakh invested in an annuity paying monthly pension.',
    relatedCalculatorIds: ['nps'],
  },
  {
    id: 'annuity',
    term: 'Annuity',
    categoryId: 'retirement',
    definition:
      'A contract with an insurance provider where you exchange a lump sum of capital for guaranteed periodic income (monthly, quarterly, or annual) for life or a specified period.',
    example:
      'Allocating ₹80,00,000 into a 6.5% annuity generates roughly ₹43,333 per month in regular retirement pension.',
    relatedCalculatorIds: ['nps'],
  },
  {
    id: 'fire',
    term: 'FIRE (Financial Independence, Retire Early)',
    acronym: 'FIRE',
    categoryId: 'retirement',
    definition:
      'A wealth-planning framework focused on accumulating an investment portfolio large enough to fund living expenses indefinitely. Lean FIRE covers essentials (75% of target), Standard FIRE maintains current lifestyle, and Fat FIRE funds a 150% upgraded lifestyle.',
    example:
      'If inflation-adjusted annual expenses at retirement are ₹30 lakh, a 4% withdrawal rate implies a Standard FIRE target of ₹7.5 crore.',
    relatedCalculatorIds: ['fire'],
  },
  {
    id: 'swr',
    term: 'Safe Withdrawal Rate (SWR / 4% Rule)',
    acronym: 'SWR',
    categoryId: 'retirement',
    definition:
      'The percentage of your initial retirement portfolio you can withdraw in Year 1—and adjust upward for inflation each subsequent year—with minimal risk of running out of money over a 30+ year retirement.',
    example:
      'A 4% SWR requires 25× annual expenses; early retirees planning 40+ year retirements often adopt a conservative 3%–3.5% SWR.',
    relatedCalculatorIds: ['fire', 'swp'],
  },
  {
    id: 'gratuity',
    term: 'Statutory Gratuity',
    categoryId: 'retirement',
    definition:
      'A lump-sum benefit paid by an employer to an employee who completes at least 5 years of continuous service, governed by the Payment of Gratuity Act formula: (15 × Last Basic+DA × Completed Years) ÷ 26.',
    example:
      'With ₹80,000 last drawn Basic + DA and 10 years of service, covered gratuity equals ₹4,61,538.',
    relatedCalculatorIds: ['gratuity'],
  },

  // =========================================================================
  // 6. TAX, SALARY & PERSONAL FINANCE
  // =========================================================================
  {
    id: 'standard-deduction',
    term: 'Standard Deduction',
    categoryId: 'tax-personal',
    definition:
      'A flat, automatic reduction subtracted from gross salaried or pension income before tax slabs are applied—requiring no investment proofs or expense receipts.',
    example:
      'For FY 2025-26, salaried individuals receive ₹75,000 standard deduction under the New Tax Regime and ₹50,000 under the Old Regime.',
    relatedCalculatorIds: ['income-tax'],
  },
  {
    id: 'sec-80c-80d',
    term: 'Section 80C & 80D Deductions',
    acronym: '80C / 80D',
    categoryId: 'tax-personal',
    definition:
      'Old Tax Regime provisions that lower taxable income. Section 80C allows up to ₹1,50,000 for qualifying savings (PPF, SSY, EPF, ELSS, NSC, home loan principal), while Section 80D covers health insurance premiums.',
    example:
      'Claiming ₹1.5L under 80C and ₹25k under 80D reduces taxable income by ₹1.75L in the Old Regime.',
    relatedCalculatorIds: ['income-tax', 'ssy', 'ppf', 'nsc'],
  },
  {
    id: 'sec-87a-rebate',
    term: 'Section 87A Rebate & Marginal Relief',
    acronym: 'Sec 87A',
    categoryId: 'tax-personal',
    definition:
      'A direct tax credit that eliminates income tax completely for taxpayers below the statutory taxable-income threshold. Marginal relief ensures that earning slightly above the threshold never causes your tax increase to exceed your extra income.',
    example:
      'Under FY 2025-26 New Regime, taxable income up to ₹12,00,000 (₹12.75L gross salary) qualifies for full Section 87A rebate (₹0 tax).',
    relatedCalculatorIds: ['income-tax'],
  },
  {
    id: 'cess',
    term: 'Health & Education Cess',
    categoryId: 'tax-personal',
    definition:
      'An additional 4% levy applied on top of your computed income tax liability (after rebate and surcharge) to fund public health and education initiatives.',
    example:
      'If your slab income tax is ₹1,00,000, a 4% cess adds ₹4,000 for a total tax payable of ₹1,04,000.',
    relatedCalculatorIds: ['income-tax'],
  },
  {
    id: 'hra',
    term: 'House Rent Allowance (HRA)',
    acronym: 'HRA',
    categoryId: 'tax-personal',
    definition:
      'A salary component paid by employers to assist with rental housing costs. Under the Old Regime’s Section 10(13A), the tax-exempt portion is strictly the lowest of: Actual HRA received, Rent paid minus 10% of Basic+DA, or 50% (Metro) / 40% (Non-Metro) of Basic+DA.',
    example:
      'Living in a metro city on ₹8L Basic, ₹3.2L HRA, and ₹3L annual rent yields ₹2.2L tax-exempt HRA (limited by Rent − 10% Basic).',
    relatedCalculatorIds: ['hra', 'income-tax'],
  },
  {
    id: 'inflation',
    term: 'Inflation & Purchasing Power Erosion',
    categoryId: 'tax-personal',
    definition:
      'The sustained annual rate at which general prices for goods and services rise, causing each unit of idle currency to buy less over time.',
    example:
      'At 6% annual inflation, goods costing ₹10,00,000 today will cost ₹23,96,558 in 15 years.',
    relatedCalculatorIds: ['inflation', 'goal-sip', 'fire'],
  },

  // =========================================================================
  // 7. BUSINESS & CORPORATE FINANCE
  // =========================================================================
  {
    id: 'gst-cgst-sgst',
    term: 'GST (CGST, SGST & IGST)',
    acronym: 'GST',
    categoryId: 'business-corporate',
    definition:
      'Goods and Services Tax is a destination-based indirect value-added tax. Intra-state invoices split the rate evenly into Central GST (CGST) and State GST (SGST); inter-state invoices charge the combined rate as Integrated GST (IGST).',
    example:
      'An 18% GST invoice on ₹50,000 base price adds ₹4,500 CGST (9%) + ₹4,500 SGST (9%) for a ₹59,000 total.',
    relatedCalculatorIds: ['gst'],
  },
  {
    id: 'exclusive-vs-inclusive-tax',
    term: 'Tax-Exclusive vs. Tax-Inclusive Pricing',
    categoryId: 'business-corporate',
    definition:
      'Tax-exclusive pricing quotes the net base price before tax is added on top. Tax-inclusive pricing (such as retail MRP) already embeds the tax, requiring division by (1 + rate) to extract the taxable base.',
    example:
      'Removing 18% GST from a ₹1,18,000 inclusive invoice yields ₹1,00,000 base price (not ₹96,760).',
    relatedCalculatorIds: ['gst'],
  },
  {
    id: 'margin-vs-markup',
    term: 'Gross Profit Margin vs. Markup',
    categoryId: 'business-corporate',
    definition:
      'Gross Margin expresses profit as a percentage of Selling Price: (Price − Cost) ÷ Price. Markup expresses profit as a percentage of Cost: (Price − Cost) ÷ Cost. Markup is always mathematically larger than margin for profitable items.',
    example:
      'An item bought for ₹600 and sold for ₹1,000 earns ₹400 profit—a 40.0% gross margin, but a 66.7% markup on cost.',
    relatedCalculatorIds: ['margin-breakeven'],
  },
  {
    id: 'breakeven',
    term: 'Breakeven Point',
    categoryId: 'business-corporate',
    definition:
      'The exact sales volume or revenue level where total gross contribution equals fixed operating overheads, resulting in zero net profit or loss. Every unit sold beyond breakeven generates operating profit.',
    example:
      'With ₹2,00,000 monthly fixed costs and ₹400 contribution per unit, a business must sell 500 units/month to break even.',
    relatedCalculatorIds: ['margin-breakeven'],
  },
  {
    id: 'npv-dcf',
    term: 'Net Present Value (NPV) & DCF',
    acronym: 'NPV / DCF',
    categoryId: 'business-corporate',
    definition:
      'Discounted Cash Flow (DCF) converts future project cash flows into today’s money using a hurdle rate. NPV subtracts the initial investment from the sum of those discounted cash flows—a positive NPV means the project creates economic value.',
    example:
      'If a ₹25L capital project produces ₹32L in discounted present-value cash inflows, its NPV is +₹7L (Accept).',
    relatedCalculatorIds: ['npv-irr'],
  },
  {
    id: 'irr',
    term: 'Internal Rate of Return (IRR)',
    acronym: 'IRR',
    categoryId: 'business-corporate',
    definition:
      'The exact annualized discount rate at which a project’s Net Present Value equals zero. Corporate finance teams compare IRR against their cost of capital (WACC): if IRR exceeds WACC, the project is value-accretive.',
    example:
      'A project generating an 18.5% IRR against a 12% WACC hurdle rate delivers a 6.5% annual value spread.',
    relatedCalculatorIds: ['npv-irr'],
  },
  {
    id: 'wacc',
    term: 'WACC (Weighted Average Cost of Capital)',
    acronym: 'WACC',
    categoryId: 'business-corporate',
    definition:
      'The blended minimum rate of return a company must earn on its investments to satisfy both debt lenders and equity shareholders, weighted by their shares in the capital structure. Serves as the discount rate in DCF/NPV valuation.',
    example:
      'A company funded by 40% after-tax debt at 7% and 60% equity at 15% has a WACC of 11.8%.',
    relatedCalculatorIds: ['npv-irr'],
  },
];

export function filterGlossaryTerms(
  query: string,
  categoryId: 'all' | CategoryId
): GlossaryEntry[] {
  const normalized = query.trim().toLowerCase();
  return GLOSSARY_ENTRIES.filter((entry) => {
    if (categoryId !== 'all' && entry.categoryId !== categoryId) {
      return false;
    }
    if (!normalized) return true;
    return (
      entry.term.toLowerCase().includes(normalized) ||
      (entry.acronym && entry.acronym.toLowerCase().includes(normalized)) ||
      entry.definition.toLowerCase().includes(normalized) ||
      entry.example.toLowerCase().includes(normalized)
    );
  });
}
