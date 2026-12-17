// src/rules/ni.js — employee Class 1 National Insurance for one monthly pay period (spec 4.2).
// Version 0.1, 13 December 2026 (stage 3). The salary sacrifice limit is added with the bonus in stage 4.

/** @param {number} pay gross pay in the month, including a cash bonus @param {Object} rules RuleSet */
export function monthlyNi(pay, rules) {
  const { monthly, rates } = rules.ni;
  return Math.max(0, Math.min(pay, monthly.upperEarningsLimit) - monthly.primaryThreshold) * rates.main
    + Math.max(0, pay - monthly.upperEarningsLimit) * rates.upper;
}
