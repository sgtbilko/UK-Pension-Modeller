// src/output/table.js — the year-by-year table, 22 columns, household totals (spec 4.11, 7.2a, 7.4).
// Version 0.2, 22 December 2026 (stage 17: no age for a person who has died). Earlier: v0.1 (stage 9). Flows are summed month by month in the chosen basis
// (each month divided by its own price index for today's money); balances are year-end figures.
import { inBasis } from './display.js';

export const COLUMNS = [
  { key: 'age', label: 'Age (You/Spouse)', align: 'left' },
  { key: 'taxYear', label: 'Tax year', align: 'left' },
  { key: 'salary', label: 'Salary' },
  { key: 'bonus', label: 'Bonus' },
  { key: 'db', label: 'DB' },
  { key: 'statePension', label: 'State Pension' },
  { key: 'annuity', label: 'Annuity' },
  { key: 'dcWithdrawal', label: 'DC withdrawal' },
  { key: 'savingsDrawn', label: 'Savings drawn' },
  { key: 'isaTopUp', label: 'ISA top-up' },
  { key: 'tax', label: 'Tax' },
  { key: 'ni', label: 'NI' },
  { key: 'outgoings', label: 'Outgoings' },
  { key: 'datedItems', label: 'Dated items' },
  { key: 'surplus', label: 'Surplus / shortfall' },
  { key: 'unfunded', label: 'Unfunded shortfall' },
  { key: 'taxable', label: 'Taxable' },
  { key: 'cashIsa', label: 'Cash ISA' },
  { key: 'sharesIsa', label: 'S&S ISA' },
  { key: 'dc', label: 'DC pots' },
  { key: 'ltm', label: 'Lifetime mortgage' },
  { key: 'house', label: 'House' },
];

const potTotal = (balances, pot) => Object.entries(balances)
  .filter(([id]) => id.endsWith(`:${pot}`)).reduce((s, [, v]) => s + v, 0);

/**
 * Definitions (stage 9 readings, to confirm with the owner):
 * - DC withdrawal: planned withdrawals plus shortfall withdrawals from DC pots (fund.withdraw from a DC pot).
 * - Savings drawn: shortfall withdrawals from taxable savings, cash ISAs and stocks-and-shares ISAs.
 * - Outgoings: the outgoings table (including Residential costs); Dated items: the dated spending items.
 * - Surplus / shortfall: surplus routed to savings less shortfall met from pots, the lifetime mortgage and
 *   the unfunded shortfall (so a year that draws on savings shows a negative figure).
 * - Lifetime mortgage: the balance owed, shown positive.
 * @param {Object[]} monthly rows from the engine (detail mode)
 * @param {'today'|'actual'} basis
 * @returns {Object[]} one object per tax year, keyed as COLUMNS
 */
export function yearTable(monthly, basis, death = null) {
  const years = new Map();
  for (const r of monthly) {
    const y = years.get(r.taxYear) ?? { taxYear: r.taxYear, sums: {} };
    const f = (k) => inBasis(r.flows[k] ?? 0, r.priceIndex, basis);
    const w = (k) => inBasis(r.withdrawnByPot?.[k] ?? 0, r.priceIndex, basis);
    const add = (k, v) => { y.sums[k] = (y.sums[k] ?? 0) + v; };
    const savingsDrawn = w('taxable') + w('cashIsa') + w('sharesIsa');
    add('salary', f('income.salary')); add('bonus', f('income.bonus')); add('db', f('income.db'));
    add('statePension', f('income.sp')); add('annuity', f('income.annuity'));
    add('dcWithdrawal', f('dc.planned') + w('dc')); add('savingsDrawn', savingsDrawn);
    add('isaTopUp', f('isa.topup')); add('tax', f('tax.income') + f('tax.trueup')); add('ni', f('tax.ni'));
    add('outgoings', f('spend.outgoings') + f('spend.residential')); add('datedItems', f('spend.dated'));
    add('unfunded', f('unfunded'));
    add('surplus', f('route.surplus') - f('fund.withdraw') - f('ltm.draw') - f('unfunded'));
    y.last = r; years.set(r.taxYear, y);
  }
  return [...years.values()].map(({ taxYear, sums, last }) => {
    const b = last.balances, px = last.balancePriceIndex;
    const bal = (pot) => inBasis(potTotal(b, pot), px, basis);
    return {
      age: Object.entries(last.ages).map(([id, a]) => (death?.person === id && last.month >= death.month ? '–' : a.years)).join('/'),
      taxYear, ...sums,
      taxable: bal('taxable'), cashIsa: bal('cashIsa'), sharesIsa: bal('sharesIsa'), dc: bal('dc'),
      ltm: -bal('ltm') || 0, house: bal('house'),
    };
  });
}
