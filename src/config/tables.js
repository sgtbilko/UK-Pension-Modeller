// src/config/tables.js — reference tables (State Pension age, SDLT, annuity, LTV).
// Version 0.3, 21 December 2026 (stage 16: annuity rates refreshed, joint life added). Earlier: v0.2 (stage 0). Data only: no logic.

/** State Pension age under current legislation (Pensions Acts 1995, 2007, 2011, 2014). Dates are {y, m, d}. */
export const STATE_PENSION_AGE = {
  source: { url: 'https://www.legislation.gov.uk/ukpga/2007/22/schedule/3/paragraph/4/data.html', alt: 'https://www.gov.uk/government/publications/state-pension-age-timetable', asOf: '2026-12-10' },
  note: 'The rise to 68 (born 6 Apr 1977 onward) is current law but under review; re-check each year.',
  // Each band: births from `from` to `to` inclusive. Either a fixed age {years, months} or a fixed date.
  bands: [
    { from: null,                     to: { y: 1960, m: 4, d: 5 },  age: { years: 66, months: 0 } },
    // 6 Apr 1960 to 5 Mar 1961: 66 years + n months, n = 1 for 6 Apr–5 May 1960 ... 11 for 6 Feb–5 Mar 1961
    { from: { y: 1960, m: 4, d: 6 },  to: { y: 1961, m: 3, d: 5 },  rule: 'monthlyPhase66', firstBandStart: { y: 1960, m: 4, d: 6 } },
    { from: { y: 1961, m: 3, d: 6 },  to: { y: 1977, m: 4, d: 5 },  age: { years: 67, months: 0 } },
    { from: { y: 1977, m: 4, d: 6 },  to: { y: 1977, m: 5, d: 5 },  date: { y: 2044, m: 5, d: 6 } },
    { from: { y: 1977, m: 5, d: 6 },  to: { y: 1977, m: 6, d: 5 },  date: { y: 2044, m: 7, d: 6 } },
    { from: { y: 1977, m: 6, d: 6 },  to: { y: 1977, m: 7, d: 5 },  date: { y: 2044, m: 9, d: 6 } },
    { from: { y: 1977, m: 7, d: 6 },  to: { y: 1977, m: 8, d: 5 },  date: { y: 2044, m: 11, d: 6 } },
    { from: { y: 1977, m: 8, d: 6 },  to: { y: 1977, m: 9, d: 5 },  date: { y: 2045, m: 1, d: 6 } },
    { from: { y: 1977, m: 9, d: 6 },  to: { y: 1977, m: 10, d: 5 }, date: { y: 2045, m: 3, d: 6 } },
    { from: { y: 1977, m: 10, d: 6 }, to: { y: 1977, m: 11, d: 5 }, date: { y: 2045, m: 5, d: 6 } },
    { from: { y: 1977, m: 11, d: 6 }, to: { y: 1977, m: 12, d: 5 }, date: { y: 2045, m: 7, d: 6 } },
    { from: { y: 1977, m: 12, d: 6 }, to: { y: 1978, m: 1, d: 5 },  date: { y: 2045, m: 9, d: 6 } },
    { from: { y: 1978, m: 1, d: 6 },  to: { y: 1978, m: 2, d: 5 },  date: { y: 2045, m: 11, d: 6 } },
    { from: { y: 1978, m: 2, d: 6 },  to: { y: 1978, m: 3, d: 5 },  date: { y: 2046, m: 1, d: 6 } },
    { from: { y: 1978, m: 3, d: 6 },  to: { y: 1978, m: 4, d: 5 },  date: { y: 2046, m: 3, d: 6 } },
    { from: { y: 1978, m: 4, d: 6 },  to: null,                     age: { years: 68, months: 0 } },
  ],
};

/** Stamp Duty Land Tax, England (and NI), standard residential rates for a replacement main home. */
export const SDLT = {
  source: { url: 'https://www.gov.uk/stamp-duty-land-tax/residential-property-rates', asOf: '2026-12-10' },
  note: 'Rates from 1 April 2025, unchanged at Budget 2026. No surcharges or reliefs (spec 4.10, proposed). England bands used for Wales too in v1 (Welsh LTT in roadmap).',
  byEffectiveFrom: [
    { from: { y: 2025, m: 4, d: 1 }, bands: [
      { upTo: 125000, rate: 0 },
      { upTo: 250000, rate: 0.02 },
      { upTo: 925000, rate: 0.05 },
      { upTo: 1500000, rate: 0.10 },
      { upTo: null, rate: 0.12 },
    ] },
  ],
  laterYears: 'Bands held flat in cash terms (no announced change).',
};

/** Annuity rates per £100,000 of pot, healthy life. Ages above 75 use the 75 rate (owner). */
export const ANNUITY = {
  source: { url: 'https://www.pensionbible.co.uk/guides/annuity-rates-uk', asOf: '2026-12-10' },
  note: 'Hargreaves Lansdown published examples dated 10 Dec 2026, read through a third-party site (owner, stage 16: all rates refreshed). '
    + 'level: single, no guarantee. linked: single, RPI, 5-year guarantee. jointLevel: 50% joint, no guarantee, partner 3 years younger '
    + '(used whatever the real age gap). jointLinked is an ESTIMATE (none published): linked × jointLevel / level. '
    + 'Linear interpolation by age in years and months.',
  perHundredThousand: [
    { age: 55, level: 7049, linked: 4503, jointLevel: 6687, jointLinked: 4272 },
    { age: 60, level: 7406, linked: 4897, jointLevel: 7072, jointLinked: 4676 },
    { age: 65, level: 8176, linked: 5631, jointLevel: 7616, jointLinked: 5245 },
    { age: 70, level: 8916, linked: 6503, jointLevel: 8226, jointLinked: 6000 },
    { age: 75, level: 10208, linked: 7763, jointLevel: 9143, jointLinked: 6953 },
  ],
  holdAbove: 75,
  jointSurvivorShare: 0.5,
};

/** Lifetime mortgage maximum loan-to-value by age (L&G Interest Roll Up, issue 26/08/2026). */
export const LTV = {
  source: { url: 'https://www.legalandgeneral.com/asset/4a4854/globalassets/adviser/over-50s-mortgages/document-library/product-summary/da631.pdf/', asOf: '2026-08-26' },
  ageRuleSource: { url: 'https://legalandgeneral.com/santander/lifetime-mortgages', note: 'Joint loan: enter the age of the youngest applicant' },
  note: 'Owner decision 10 Dec 2026: single table with the spouse off; joint table with the spouse on; age = younger person. The joint/single labels are inferred from the sheet (joint is the lower table). Ages above the last row use the last row. Minimum age 55.',
  minAge: 55,
  single: { 55: 0.21, 56: 0.21, 57: 0.22, 58: 0.22, 59: 0.25, 60: 0.26, 61: 0.26, 62: 0.28, 63: 0.28, 64: 0.30,
            65: 0.30, 66: 0.31, 67: 0.31, 68: 0.35, 69: 0.35, 70: 0.37, 71: 0.37, 72: 0.40, 73: 0.40, 74: 0.42,
            75: 0.42, 76: 0.45, 77: 0.45, 78: 0.48, 79: 0.50, 80: 0.50, 81: 0.52, 82: 0.52, 83: 0.53 },
  joint:  { 55: 0.18, 56: 0.19, 57: 0.19, 58: 0.19, 59: 0.20, 60: 0.20, 61: 0.21, 62: 0.21, 63: 0.22, 64: 0.22,
            65: 0.25, 66: 0.26, 67: 0.26, 68: 0.28, 69: 0.28, 70: 0.30, 71: 0.30, 72: 0.31, 73: 0.35, 74: 0.35,
            75: 0.37, 76: 0.37, 77: 0.40, 78: 0.42, 79: 0.42, 80: 0.45, 81: 0.45, 82: 0.48, 83: 0.50, 84: 0.50,
            85: 0.52, 86: 0.53 },
};

// Life tables are in lifeTables.js (generated data).
