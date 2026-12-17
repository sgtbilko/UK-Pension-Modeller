// src/engine/phases/tax.js — phase 5 (spec 4.2, 7.5 step 5): cumulative income tax and monthly NI per person.
// Version 0.4, 14 December 2026 (stage 5: pensions not yet started are left out of the first-year estimate).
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
 * estimate from the average regular income of the modelled months (one-off items are not scaled).
 * Pensions are not scaled: `earlierPension` is what was in payment in those earlier months.
 */
export function taxDueToDate({ ytd, soFar, rules, month, startMonth, earlierPension = 0 }) {
  const n = monthOfTaxYear(month);
  const earlier = taxYearStart(month) === taxYearStart(startMonth) ? monthOfTaxYear(startMonth) - 1 : 0;
  const modelled = { nonSavings: ytd.nonSavingsIncome, savings: ytd.savingsIncome };
  const bill = (extra) => incomeTax({ nonSavings: modelled.nonSavings + extra.nonSavings,
    savings: modelled.savings + extra.savings }, rules, n / 12).due;

  if (earlier === 0) return bill({ nonSavings: 0, savings: 0 });
  // Income so far is treated as non-savings income.
  if (soFar.income !== null && soFar.taxPaid !== null) return bill({ nonSavings: soFar.income, savings: 0 }) - soFar.taxPaid;

  const scale = earlier / (n - earlier);
  const estimate = { nonSavings: (ytd.regularNonSavings - ytd.pensionIncome) * scale + earlierPension,
    savings: ytd.regularSavings * scale };
  const before = estimate.nonSavings + estimate.savings;
  const since = modelled.nonSavings + modelled.savings;
  return since > 0 ? bill(estimate) * since / (before + since) : 0;
}

/** Extra tax this month if `taxable` more non-savings income is received, `oneOff` of it from a one-off. Changes nothing. */
export function extraTax(state, ctx, p, taxable, oneOff = 0) {
  if (taxable <= 0) return 0;
  const s = state.persons[p.id];
  const ytd = { ...s.ytd, nonSavingsIncome: s.ytd.nonSavingsIncome + taxable,
    regularNonSavings: s.ytd.regularNonSavings + taxable - oneOff };
  return taxDueToDate({ ytd, soFar: p.soFar, rules: ctx.rules(state.taxYear), month: state.month,
    startMonth: ctx.horizon.startMonth, earlierPension: ctx.pensions[p.id].earlier }) - s.ytd.taxCharged;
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
    const due = taxDueToDate({ ytd: s.ytd, soFar: p.soFar, rules, month: m, startMonth: ctx.horizon.startMonth,
      earlierPension: ctx.pensions[p.id].earlier });
    post(due - s.ytd.taxCharged, 'ext:tax', 'tax.income', p.id);
    s.ytd.taxCharged = due;

    s.status.niStopped = m >= statePensionMonth(p.dob, ctx.tables.statePensionAge);
    if (!s.status.niStopped) post(monthlyNi(s.now.niPay, rules), 'ext:ni', 'tax.ni', p.id);
  }
  return postings;
}
