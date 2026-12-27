// src/strategy/drawdown.js — planned DC withdrawals (spec 4.5a). Version 0.1, 13 December 2026 (stage 4).
// Each strategy returns the TAXABLE amount to draw this month; the caller grosses it up for tax-free cash.
import { monthOfTaxYear, taxYearStart } from '../core/clock.js';
import { earlierPay } from '../rules/earlierPay.js';

/**
 * Fill the personal allowance. Savings interest is ignored (owner, 13 Dec 2026).
 * In the first tax year, the months before the start use "so far" income if both figures were entered,
 * otherwise the pay and bonus estimated from the entered figures (owner, 27 December 2026), or with no
 * pay entered their pro-rata share of the allowance (owner).
 * @param {{allowance:number, month:number, startMonth:number, nonSavingsToDate:number,
 *   soFar:{income:number|null, taxPaid:number|null}, pay?:number, later?:number}} args
 *   nonSavingsToDate includes this month's income; later is known income still to come this tax year
 *   (pensions starting or in payment, owner; supplied from stage 5).
 */
export function fillPersonalAllowance({ allowance, month, startMonth, nonSavingsToDate, soFar, pay = 0, later = 0 }) {
  const n = monthOfTaxYear(month);
  const earlier = taxYearStart(month) === taxYearStart(startMonth) ? monthOfTaxYear(startMonth) - 1 : 0;
  const entered = soFar.income !== null && soFar.taxPaid !== null;
  const before = earlier === 0 ? 0 : entered ? soFar.income : pay > 0 ? pay : allowance * earlier / 12;
  return Math.max(0, allowance - before - nonSavingsToDate - later) / (13 - n);
}

export const DRAWDOWN_STRATEGIES = { fillPersonalAllowance, savingsFirst: () => 0 };
