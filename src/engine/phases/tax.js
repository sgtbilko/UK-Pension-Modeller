// src/engine/phases/tax.js — phase 5 (spec 4.2, 7.5 step 5): cumulative income tax and monthly NI per person.
// Version 0.7, 27 December 2026 (first year estimated from the entered salary). Earlier: v0.6 (stage 16: year of death). Earlier: v0.5 (stage 15).
// In March the cumulative figure uses the full year's allowances and bands, so that month's charge is the
// true-up to the exact annual liability. A refund is a negative charge.
import { monthOfTaxYear, taxYearStart } from '../../core/clock.js';
import { CASH_ACCOUNT } from '../../model/accounts.js';
import { incomeTax } from '../../rules/incomeTax.js';
import { monthlyNi } from '../../rules/ni.js';
import { statePensionMonth } from '../../rules/statePension.js';

const EPS = 1e-6;

/**
 * Tax that should have been charged by the end of this month.
 * In the first tax year, months before the start are either the person's "so far" figures, or an
 * estimate: pay at the entered salary less the employee contribution (`annualPay`), taxed as PAYE would
 * have by then, plus savings interest at the average of the modelled months. Bonus and pensions are not
 * estimated (no pension is received before the start: spec 3.0a).
 */
export function taxDueToDate({ ytd, soFar, annualPay = 0, rules, month, startMonth, lastAlive = month }) {
  const n = monthOfTaxYear(month);
  const earlier = taxYearStart(month) === taxYearStart(startMonth) ? monthOfTaxYear(startMonth) - 1 : 0;
  const bill = (extra, share = n / 12) => incomeTax({ nonSavings: ytd.nonSavingsIncome + extra.nonSavings,
    savings: ytd.savingsIncome + extra.savings }, rules, share).due;

  if (earlier === 0) return bill({ nonSavings: 0, savings: 0 });
  // Income so far is treated as non-savings income.
  if (soFar.income !== null && soFar.taxPaid !== null) return bill({ nonSavings: soFar.income, savings: 0 }) - soFar.taxPaid;

  // After a death the savings estimate is scaled from the months lived, not the months since.
  const scale = earlier / (monthOfTaxYear(Math.min(month, lastAlive)) - earlier);
  const before = { nonSavings: annualPay * earlier / 12, savings: ytd.savingsIncome * scale };
  return bill(before) - incomeTax(before, rules, earlier / 12).due;
}

/** A person's yearly taxable pay at the model start: salary less the employee contribution. */
const startingPay = (p) => Math.max(0, p.work.salary - p.work.eeContrib);

/** Extra tax this month if `taxable` more non-savings income is received. Changes nothing. */
export function extraTax(state, ctx, p, taxable) {
  if (taxable <= 0) return 0;
  const s = state.persons[p.id];
  const ytd = { ...s.ytd, nonSavingsIncome: s.ytd.nonSavingsIncome + taxable };
  return taxDueToDate({ ytd, soFar: p.soFar, annualPay: startingPay(p), rules: ctx.rules(state.taxYear),
    month: state.month, startMonth: ctx.horizon.startMonth }) - s.ytd.taxCharged;
}

export function tax(state, ctx) {
  const m = state.month;
  const rules = ctx.rules(state.taxYear);
  const postings = [];
  const post = (amount, out, type, owner) => {
    if (amount > EPS) postings.push({ from: CASH_ACCOUNT, to: out, amount, type, owner });
    if (amount < -EPS) postings.push({ from: out, to: CASH_ACCOUNT, amount: -amount, type, owner });
  };
  for (const p of ctx.inputs.people) {
    const s = state.persons[p.id];
    // The year of death keeps the full year's allowance, so refunds follow month by month to March.
    const lastAlive = s.status.dead && taxYearStart(ctx.death.month - 1) === taxYearStart(m) ? ctx.death.month - 1 : m;
    const due = s.status.dead && taxYearStart(ctx.death.month - 1) !== taxYearStart(m) ? s.ytd.taxCharged
      : taxDueToDate({ ytd: s.ytd, soFar: p.soFar, annualPay: startingPay(p), rules, month: m, startMonth: ctx.horizon.startMonth, lastAlive });
    post(due - s.ytd.taxCharged, 'ext:tax', 'tax.income', p.id);
    s.ytd.taxCharged = due;

    s.status.niStopped = m >= statePensionMonth(p.dob, ctx.tables.statePensionAge);
    if (!s.status.niStopped) post(monthlyNi(s.now.niPay, rules), 'ext:ni', 'tax.ni', p.id);
  }
  return postings;
}
