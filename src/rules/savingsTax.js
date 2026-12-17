// src/rules/savingsTax.js — tax on one person's savings interest (spec 4.2, 5.4). Version 0.1, 13 December 2026 (stage 3).

/**
 * @param {number} taxableSavings savings income left after the personal allowance
 * @param {number} taxablePay non-savings income left after the personal allowance (it sits underneath)
 * @param {Object} st rules.savingsTax
 * @param {{basic:number, higher:number}} limits band limits on taxable income, already pro-rated
 * @param {number} fraction share of the year's allowances available
 */
export function savingsTax(taxableSavings, taxablePay, st, limits, fraction = 1) {
  if (taxableSavings <= 0) return 0;
  const top = taxablePay + taxableSavings;
  const psa = st.personalSavingsAllowance;
  const allowance = (top > limits.higher ? psa.additional : top > limits.basic ? psa.higher : psa.basic) * fraction;
  const startingRate = Math.max(0, st.startingRateBand * fraction - taxablePay);
  // The 0% amounts still take up room in the bands.
  const from = taxablePay + Math.min(taxableSavings, startingRate + allowance);
  const part = (lo, hi) => Math.max(0, Math.min(top, hi) - Math.max(from, lo));
  return part(0, limits.basic) * st.rates.basic
    + part(limits.basic, limits.higher) * st.rates.higher
    + part(limits.higher, Infinity) * st.rates.additional;
}
