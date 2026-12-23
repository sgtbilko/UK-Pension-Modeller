// src/config/rules.js — statutory rules keyed by tax year (England, Wales and NI).
// Version 0.3, 13 December 2026 (owner: tax and savings thresholds are indexed after 2030-31). Data only: no logic.
// Every value carries a source id (see SOURCES) and an as-of date.
// Amounts are annual £ unless stated. Rates are fractions (0.2 = 20%).

export const SOURCES = {
  itRates: { url: 'https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past', asOf: '2026-12-10' },
  freeze2031: { url: 'https://www.gov.uk/government/publications/maintaining-income-tax-and-equivalent-national-insurance-contributions-thresholds-until-5-april-2031/income-tax-maintaining-the-personal-allowance-and-the-basic-rate-limit-for-income-tax-and-equivalent-national-insurance-contributions-thresholds-unt', asOf: '2026-12-10' },
  thresholds2027: { url: 'https://www.cipp.org.uk/resources/news/frozen-thresholds-continue-to-drive-fiscal-drag.html', asOf: '2026-12-10', note: 'Budget 2026: bands and NI thresholds unchanged for 2027/28' },
  savingsRates2025: { url: 'https://www.gov.uk/government/publications/changes-to-tax-rates-for-property-savings-and-dividend-income/change-to-tax-rates-for-property-savings-and-dividend-income-technical-note', asOf: '2026-12-10', note: 'Enacted in Finance Act 2026: 22/42/47% from 2027/28; starting rate and PSA unchanged' },
  savingsRates2026: { url: 'https://taxscape.deloitte.com/measures-budget-2026/savings-and-property-income-tax-rate-increases.aspx', asOf: '2026-12-10', note: 'Budget 2026 (28 Oct 2026): 24/44/49% from 6 Apr 2027, to be legislated in Finance Bill 2026-27 (announced, not yet law). Owner chose these.' },
  psa: { url: 'https://www.transact-online.co.uk/adviser/adviser-support/technical-centre/income-tax-and-personal-allowance-changes-from-april-2027/', asOf: '2026-12-10', note: 'PSA £1,000/£500/nil unchanged; £5,000 starting rate frozen to 5 Apr 2031; from 2027/28 the personal allowance is set against non-savings income first' },
  ni: { url: 'https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027', asOf: '2026-12-10' },
  isaCash: { url: 'https://taxscape.deloitte.com/uk-budget/budget-2026/measures-budget-2026/retaining-the-cash-isa-limit-at-20000.aspx', asOf: '2026-12-10', note: 'Budget 2026 reversed the planned £12,000 under-65 cash limit; cash ISA limit stays £20,000 (secondary legislation, Nov 2026)' },
  isaTotal: { url: 'https://www.gov.uk/government/publications/tax-free-savings-newsletter-19/tax-free-savings-newsletter-19-november-2025', asOf: '2026-12-10', note: 'Overall limit £20,000 until April 2031' },
  salarySacrifice: { url: 'https://www.gov.uk/government/publications/changes-to-salary-sacrifice-for-pensions-from-april-2029/changes-to-salary-sacrifice-for-pensions-from-april-2029', asOf: '2026-12-10', note: 'From April 2029 first £2,000 a year of salary or bonus sacrificed is NI-free; applies to a sacrificed bonus' },
  pensionAllowances: { url: 'https://adviserservices.fidelity.co.uk/technical-resources/technical-matters/pension-annual-allowance/', asOf: '2026-12-10', note: 'AA £60,000; taper from threshold £200k / adjusted £260k to £10k minimum (taper not modelled); LSA £268,275; unchanged at Budget 2026' },
  nmpa: { url: 'https://gov.uk/hmrc-internal-manuals/pensions-tax-manual/ptm062205', asOf: '2026-12-10' },
  statePension: { url: 'https://www.which.co.uk/news/article/how-much-will-the-state-pension-pay-next-year-a4s2c6E2C2Aq', asOf: '2026-12-10', note: '2027/28 £250.70 a week (DWP proposed rates, Budget 2026)' },
  iht: { url: 'https://www.gov.uk/government/publications/inheritance-tax-thresholds', asOf: '2026-12-22', note: 'Nil-rate band £325,000, residence band £175,000, taper from £2m, fixed to 5 April 2031 (unchanged at Budget 2026); CPI indexation is the legislative default afterwards' },
  ihtPensions: { url: 'https://www.gov.uk/government/publications/inheritance-tax-unused-pension-funds-and-death-benefits', asOf: '2026-12-22', note: 'Finance Act 2026: unused pension funds count for deaths from 6 April 2027; death-in-service excluded' },
  pta: { url: 'https://www.icaew.com/insights/tax-news/2026/nov-2026/how-will-the-pension-tax-allowance-work', asOf: '2026-12-10', note: 'Pension Tax Allowance 2027/28 to 2029/30, up to about £94. Owner decision 10 Dec 2026: not modelled.' },
};

/** Fields frozen to 2030/31 and indexed with the price index from 2031/32 (spec 4.2, 4.14). */
const BASE_2026 = {
  incomeTax: {
    personalAllowance: 12570,
    basicRateBand: 37700,          // higher-rate threshold = PA + BRB = 50,270
    additionalRateThreshold: 125140,
    taperThreshold: 100000,        // PA reduced by £1 for every £2 above this
    taperRate: 0.5,
    rates: { basic: 0.20, higher: 0.40, additional: 0.45 },
    source: ['itRates', 'freeze2031'],
  },
  savingsTax: {
    rates: { basic: 0.20, higher: 0.40, additional: 0.45 },
    startingRateBand: 5000,        // 0%, reduced £1 for £1 by non-savings income above the PA
    personalSavingsAllowance: { basic: 1000, higher: 500, additional: 0 },
    paAgainstNonSavingsFirst: false,
    source: ['psa'],
  },
  ni: {                            // employee Class 1, worked out per monthly pay period
    monthly: { primaryThreshold: 1048, upperEarningsLimit: 4189 },
    annual: { primaryThreshold: 12570, upperEarningsLimit: 50270 },
    rates: { main: 0.08, upper: 0.02 },
    stopsAtStatePensionAge: true,
    salarySacrificeNiFreeCap: null, // no cap: all sacrifice NI-free
    source: ['ni', 'thresholds2027'],
  },
  isa: { totalAllowance: 20000, cashLimit: 20000, cashLimit65Plus: 20000, source: ['isaCash', 'isaTotal'] },
  pensions: {
    annualAllowance: 60000,
    taper: { thresholdIncome: 200000, adjustedIncome: 260000, minimum: 10000, modelled: false },
    lumpSumAllowance: 268275,
    normalMinimumPensionAge: 55,
    source: ['pensionAllowances', 'nmpa'],
  },
  statePension: { fullNewWeekly: 241.30, fullNewAnnual: 12547.60, source: ['statePension'] },
  pensionTaxAllowance: { modelled: false, source: ['pta'] },
  inheritanceTax: {
    rate: 0.4,
    nilRateBand: 325000,
    residenceNilRateBand: 175000,  // only when direct descendants inherit a home
    taperThreshold: 2000000,       // residence band reduced by £1 for every £2 above this
    taperRate: 0.5,
    giftYears: 7,
    pensionsFrom: { y: 2027, m: 4 }, // unused pension funds count for deaths from 6 April 2027
    source: ['iht', 'ihtPensions'],
  },
};

const clone = (o) => JSON.parse(JSON.stringify(o));

function year(label, changes) {
  const r = clone(BASE_2026);
  for (const [k, v] of Object.entries(changes)) r[k] = { ...r[k], ...v };
  return { taxYear: label, ...r };
}

const SAVINGS_2027 = {
  rates: { basic: 0.24, higher: 0.44, additional: 0.49 },   // announced Budget 2026
  ratesEnacted: { basic: 0.22, higher: 0.42, additional: 0.47 }, // Finance Act 2026, reference only
  paAgainstNonSavingsFirst: true,
  source: ['psa', 'savingsRates2026', 'savingsRates2025'],
};
const SP_2027 = { fullNewWeekly: 250.70, fullNewAnnual: 13036.40, source: ['statePension'] };

export const RULES_BY_TAX_YEAR = {
  '2026-27': year('2026-27', {}),
  '2027-28': year('2027-28', { savingsTax: SAVINGS_2027, statePension: SP_2027 }),
  '2028-29': year('2028-29', { savingsTax: SAVINGS_2027, statePension: { ...SP_2027, reference: 'last published' },
                               pensions: { normalMinimumPensionAge: 57 } }),
  '2029-30': year('2029-30', { savingsTax: SAVINGS_2027, statePension: { ...SP_2027, reference: 'last published' },
                               pensions: { normalMinimumPensionAge: 57 },
                               ni: { salarySacrificeNiFreeCap: 2000 } }),
  '2030-31': year('2030-31', { savingsTax: SAVINGS_2027, statePension: { ...SP_2027, reference: 'last published' },
                               pensions: { normalMinimumPensionAge: 57 },
                               ni: { salarySacrificeNiFreeCap: 2000 } }),
};

/**
 * Rule for tax years after the last explicit year (2031-32 onward).
 * Stage 1's loader applies it: copy the last explicit year, then multiply each
 * indexed field by I(April of the tax year) / I(April 2031) (spec 4.14).
 */
export const LATER_YEARS = {
  copyFrom: '2030-31',
  indexFrom: '2031-32',
  indexBaseMonth: { y: 2031, m: 4 },
  indexed: [                           // owner, 13 Dec 2026: all tax, savings and NI thresholds rise with prices
    'incomeTax.personalAllowance',
    'incomeTax.basicRateBand',
    'incomeTax.additionalRateThreshold',
    'incomeTax.taperThreshold',
    'savingsTax.startingRateBand',
    'savingsTax.personalSavingsAllowance.basic',
    'savingsTax.personalSavingsAllowance.higher',
    'ni.annual.primaryThreshold',
    'ni.annual.upperEarningsLimit',
    'ni.monthly.primaryThreshold',
    'ni.monthly.upperEarningsLimit',
    'inheritanceTax.nilRateBand',          // owner, 22 Dec 2026 (stage 18)
    'inheritanceTax.residenceNilRateBand',
    'inheritanceTax.taperThreshold',
  ],
  flat: [                              // fixed in cash terms (owner, spec 3.1)
    'isa.totalAllowance', 'isa.cashLimit', 'isa.cashLimit65Plus',
    'pensions.annualAllowance', 'pensions.lumpSumAllowance', 'ni.salarySacrificeNiFreeCap',
  ],
  note: 'statePension.fullNewAnnual is reference only after 2027-28: the model uprates each person\'s State Pension with the price index (owner choice).',
};

export const FIRST_EXPLICIT_YEAR = '2026-27';
