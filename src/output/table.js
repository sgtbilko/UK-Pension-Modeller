// src/output/table.js — the year-by-year table: household totals, income tax by person (spec 4.11, 7.2a, 7.4).
// Version 0.3, 27 December 2026 (income tax by person, pension contributions, DC draws split). Earlier: v0.2 (stage 17: no age for a person who has died). Earlier: v0.1 (stage 9). Flows are summed month by month in the chosen basis
// (each month divided by its own price index for today's money); balances are year-end figures.
import { inBasis } from './display.js';

const col = (key, label, align) => (align ? { key, label, align } : { key, label });
const PERSON_NAMES = { you: 'You', spouse: 'Spouse' };

/**
 * The on-screen and annual CSV columns. Income tax has one column for each person.
 * Surplus / shortfall = Salary to Home sale (net), less Pension contributions to Dated items.
 * The columns after it show what met a shortfall or moved between pots.
 * @param {string[]} ids the people in the run
 */
export function columnsFor(ids) {
  const tax = ids.length > 1 ? ids.map((id) => col(`tax_${id}`, `Income tax (${PERSON_NAMES[id]})`)) : [col(`tax_${ids[0]}`, 'Income tax')];
  return [
    col('age', 'Age (You/Spouse)', 'left'), col('taxYear', 'Tax year', 'left'),
    col('salary', 'Salary'), col('bonus', 'Bonus'), col('db', 'DB'), col('statePension', 'State Pension'),
    col('annuity', 'Annuity'), col('dcPlanned', 'DC planned'), col('homeSale', 'Home sale (net)'),
    col('contributions', 'Pension contributions'), ...tax, col('ni', 'NI'),
    col('outgoings', 'Outgoings'), col('careCosts', 'Care costs'), col('datedItems', 'Dated items'), col('surplus', 'Surplus / shortfall'),
    col('dcShortfall', 'DC for shortfall'), col('savingsDrawn', 'Savings drawn'), col('isaTopUp', 'ISA top-up'),
    col('unfunded', 'Unfunded shortfall'), col('taxable', 'Taxable'), col('cashIsa', 'Cash ISA'),
    col('sharesIsa', 'S&S ISA'), col('dc', 'DC pots'), col('ltm', 'Lifetime mortgage'), col('house', 'House'),
  ];
}

const potTotal = (balances, pot) => Object.entries(balances)
  .filter(([id]) => id.endsWith(`:${pot}`)).reduce((s, [, v]) => s + v, 0);

/**
 * Definitions (stage 9 readings, to confirm with the owner):
 * - DC planned: planned withdrawals. DC for shortfall: shortfall withdrawals from DC pots (fund.withdraw).
 * - Pension contributions: the employee contribution taken from salary (not employer or bonus sacrifice).
 * - Home sale (net): downsize or sale proceeds less moving costs and any lifetime mortgage repaid.
 * - Care costs: care at home, retirement home and nursing (its own column; owner, stage 21).
 * - interest and tax (all people) are on each row for the chart; they are not columns.
 * - Savings drawn: shortfall withdrawals from taxable savings, cash ISAs and stocks-and-shares ISAs.
 * - Outgoings: the outgoings table; Dated items: the dated spending items.
 * - Surplus / shortfall: surplus routed to savings less shortfall met from pots, the lifetime mortgage and
 *   the unfunded shortfall (so a year that draws on savings shows a negative figure).
 * - Lifetime mortgage: the balance owed, shown positive.
 * @param {Object[]} monthly rows from the engine (detail mode)
 * @param {'today'|'actual'} basis
 * @returns {Object[]} one object per tax year, keyed as columnsFor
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
    add('dcPlanned', f('dc.planned')); add('dcShortfall', w('dc')); add('savingsDrawn', savingsDrawn);
    add('isaTopUp', f('isa.topup')); add('tax', f('tax.income') + f('tax.trueup')); add('ni', f('tax.ni'));
    for (const id of Object.keys(r.ages)) {
      const own = r.flowsByOwner?.[id] ?? {};
      add(`tax_${id}`, inBasis((own['tax.income'] ?? 0) + (own['tax.trueup'] ?? 0), r.priceIndex, basis));
    }
    add('contributions', f('contrib.employee')); add('interest', f('income.interest'));
    add('outgoings', f('spend.outgoings') + f('spend.residential')); add('datedItems', f('spend.dated'));
    add('careCosts', f('spend.care'));
    add('unfunded', f('unfunded'));
    add('homeSale', f('property.release') - f('property.costs') - f('ltm.repay'));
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
