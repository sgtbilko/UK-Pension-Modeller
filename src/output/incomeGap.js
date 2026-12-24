// src/output/incomeGap.js — warning for spending that income and savings cannot cover before the first retirement
// (spec 4.1a). Version 0.1, 24 December 2026. Reads the result only; it changes nothing in the model.
// Owner rules: warn only when money runs out; for a couple, check up to the first of the two retirements;
// all spending counts, one-off dated items included; judged and reported by tax year.
import { monthAtAge } from '../core/clock.js';
import { inBasis, gbp } from './display.js';

const HALF_P = 0.005;

/**
 * @param {Object} inputs resolved inputs
 * @param {Object} result engine result of the main (both alive) run, detail mode
 * @param {'today'|'actual'} basis
 * @returns {{years: Array<{taxYear: string, amount: number}>, total: number, text: string}|null}
 */
export function incomeGap(inputs, result, basis) {
  const firstRetirement = Math.min(...inputs.people.map((p) => monthAtAge(p.dob, p.work.retireAge)));
  const byYear = new Map();
  for (const r of result.monthly) {
    if (r.month >= firstRetirement) break;
    const short = r.flows.unfunded ?? 0;
    if (short > HALF_P) byYear.set(r.taxYear, (byYear.get(r.taxYear) ?? 0) + inBasis(short, r.priceIndex, basis));
  }
  // A year short by less than £1 is rounding, not a gap.
  const years = [...byYear].map(([taxYear, amount]) => ({ taxYear, amount })).filter((y) => y.amount >= 1);
  if (!years.length) return null;
  const total = years.reduce((s, y) => s + y.amount, 0);
  const when = years.length === 1 ? `in ${years[0].taxYear}`
    : `in ${years.length} tax years from ${years[0].taxYear} to ${years.at(-1).taxYear}`;
  const who = inputs.people.length > 1 ? 'the first of you retires' : 'you retire';
  const text = `Before ${who}, income and savings do not cover spending ${when}: ${gbp(total)} short `
    + `(${basis === 'today' ? "today's money" : 'actual values'}). This would be a problem now, so check for an input error: `
    + 'salary and contributions (Income), spending and dated items (Outgoings) and savings balances (Savings).';
  return { years, total, text };
}
