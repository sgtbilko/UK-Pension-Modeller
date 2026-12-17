// src/rules/incomeTax.js — one person's income tax (spec 4.2, 5.4). Version 0.1, 13 December 2026 (stage 3).
// Pure functions of one person's income and a tax year's rules.
import { savingsTax } from './savingsTax.js';

/** Personal allowance after the taper. `fraction` pro-rates annual figures (n/12 in month n). */
export function personalAllowance(total, it, fraction = 1) {
  const excess = Math.max(0, total - it.taperThreshold * fraction);
  return Math.max(0, it.personalAllowance * fraction - excess * it.taperRate);
}

/**
 * Tax on income to date. Non-savings income takes the allowance first and fills the bands from the
 * bottom; savings income sits on top. (Required from 2027/28; before that it is the usual best order.)
 * @param {{nonSavings:number, savings:number}} income
 * @param {Object} rules RuleSet for the tax year
 * @param {number} [fraction] share of the year's allowances and bands available (1 = full year)
 * @returns {{due:number, nonSavings:number, savings:number, allowance:number}}
 */
export function incomeTax({ nonSavings, savings }, rules, fraction = 1) {
  const it = rules.incomeTax;
  const total = nonSavings + savings;
  const allowance = personalAllowance(total, it, fraction);
  const usedByPay = Math.min(allowance, nonSavings);
  const taxablePay = nonSavings - usedByPay;
  const taxableSavings = Math.max(0, savings - (allowance - usedByPay));
  const basic = it.basicRateBand * fraction;
  const higher = it.additionalRateThreshold * fraction;
  const onPay = Math.min(taxablePay, basic) * it.rates.basic
    + Math.max(0, Math.min(taxablePay, higher) - basic) * it.rates.higher
    + Math.max(0, taxablePay - higher) * it.rates.additional;
  const onSavings = savingsTax(taxableSavings, taxablePay, rules.savingsTax, { basic, higher }, fraction);
  return { due: onPay + onSavings, nonSavings: onPay, savings: onSavings, allowance };
}
