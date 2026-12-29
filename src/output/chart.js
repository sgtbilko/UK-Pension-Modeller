// src/output/chart.js — data for the chart (spec 7.2a, 7.3). Version 0.2, 22 December 2026 (stage 17: death marker). Earlier: v0.1 (stage 10).
// Plain numbers only: x is a year with a fraction (the start of a month is year + (month - 1) / 12),
// y is in the chosen basis. The UI draws it.
import { deathMonths } from '../analysis/iht.js';
import { config } from '../config/config.js';
import { monthAtAge, ymOf } from '../core/clock.js';
import { statePensionMonth } from '../rules/statePension.js';
import { dcAccessMonth } from '../rules/dc.js';
import { dbPayStart } from '../rules/db.js';
import { yearTable } from './table.js';
import { inBasis } from './display.js';
import { homeEvents } from './homeCare.js';
import { LABEL } from './headline.js';

/** Stacked asset layers, bottom to top. House is net of any lifetime mortgage. */
export const LAYERS = [
  { id: 'taxable', label: 'Taxable savings', colour: '#9DB7D5' },
  { id: 'cashIsa', label: 'Cash ISAs', colour: '#5FAFA3' },
  { id: 'sharesIsa', label: 'Stocks and shares ISAs', colour: '#0B6E6E' },
  { id: 'dc', label: 'DC pots', colour: '#2F4B7C' },
  { id: 'house', label: 'House equity', colour: '#D8CBB0' },
];

/** The x of the start of a month index. */
export const xOf = (month) => { const { y, m } = ymOf(month); return y + (m - 1) / 12; };

const potTotal = (balances, pot) => Object.entries(balances).filter(([id]) => id.endsWith(`:${pot}`)).reduce((s, [, v]) => s + v, 0);

/** Year-end rows (last row of each tax year), in order. */
function lastRows(monthly) {
  const years = new Map();
  for (const r of monthly) years.set(r.taxYear, r);
  return [...years.values()];
}

const total = (balances) => Object.values(balances).reduce((s, v) => s + v, 0);

/** Contiguous month ranges where `test(row)` holds. */
function ranges(monthly, test) {
  const out = [];
  for (const r of monthly) {
    if (!test(r)) continue;
    const last = out.at(-1);
    if (last && r.month === last.to + 1) last.to = r.month; else out.push({ from: r.month, to: r.month });
  }
  return out.map((g) => ({ from: xOf(g.from), to: xOf(g.to + 1) }));
}

/**
 * Interest counted as income and later drawn from savings or ISAs, by tax year (owner, 27 December 2026:
 * interest is never counted twice). A draw is taken to use interest not yet drawn first, across the
 * household, so it is also found after an ISA top-up has moved it.
 */
function interestDrawnAgain(monthly, basis) {
  const out = new Map();
  let held = 0;
  for (const r of monthly) {
    held += Math.max(0, r.flows['income.interest'] ?? 0);
    const drawn = ['taxable', 'cashIsa', 'sharesIsa'].reduce((s, k) => s + (r.withdrawnByPot?.[k] ?? 0), 0);
    const again = Math.min(held, drawn);
    held -= again;
    out.set(r.taxYear, (out.get(r.taxYear) ?? 0) + inBasis(again, r.priceIndex, basis));
  }
  return out;
}

/**
 * @param {Object} inputs resolved inputs
 * @param {Object} result detail-mode result
 * @param {'today'|'actual'} basis
 * @param {Object} [analysis] what-if results (for the optional band)
 */
export function chartData(inputs, result, basis, analysis = {}) {
  const { monthly, markers, horizon } = result;
  const people = inputs.people, many = people.length > 1;
  const ends = lastRows(monthly);
  const table = yearTable(monthly, basis);
  const death = result.death?.applied ? result.death : null;
  const repeats = interestDrawnAgain(monthly, basis);
  const points = ends.map((r, i) => {
    const b = r.balances, px = r.balancePriceIndex, v = (n) => inBasis(n, px, basis);
    const layers = {
      taxable: v(potTotal(b, 'taxable')), cashIsa: v(potTotal(b, 'cashIsa')), sharesIsa: v(potTotal(b, 'sharesIsa')),
      dc: v(potTotal(b, 'dc')), house: Math.max(0, v(potTotal(b, 'house') + potTotal(b, 'ltm'))),
    };
    const t = table[i];
    // As the outgoings tile (all income, less tax, NI and contributions), plus what is drawn from pots.
    // Interest is counted when earned, so is taken off again when drawn.
    const netIncome = t.salary + t.bonus + t.db + t.statePension + t.annuity + t.interest + t.dcPlanned + t.dcShortfall + t.savingsDrawn - t.contributions - t.tax - t.ni - (repeats.get(r.taxYear) ?? 0);
    return { x: xOf(r.month + 1), taxYear: r.taxYear, layers, total: Object.values(layers).reduce((s, n) => s + n, 0), netIncome, outgoings: t.outgoings + t.careCosts + t.datedItems, unfunded: t.unfunded };
  });

  const marks = [];
  const add = (kind, month, text, colour) => { if (month >= horizon.startMonth && month < horizon.endMonth) marks.push({ kind, month, x: xOf(month), text, colour }); };
  for (const p of people) {
    const who = many ? `${LABEL[p.id]}: ` : '';
    // Nothing of a dead person's own happens after the death; their DB pension still starts, for the survivor.
    const died = death?.person === p.id;
    const own = (month) => !died || month < death.month;
    const retire = monthAtAge(p.dob, p.work.retireAge), access = dcAccessMonth(p), sp = statePensionMonth(p.dob, config.tables.statePensionAge);
    if (own(retire)) add('retire', retire, `${who}retires`, '#1B2333');
    if (own(access)) add('dcAccess', access, `${who}DC access`, '#2F4B7C');
    if (p.db.amount > 0) {
      const db = dbPayStart(p, horizon.startMonth);
      add('db', db, own(db) ? `${who}DB starts` : `${who}DB survivor pension`, '#5B6577');
    }
    if (own(sp)) add('sp', sp, `${who}State Pension`, '#0B6E6E');
  }
  for (const d of deathMonths(inputs, horizon.startMonth, death)) add('death', d.month, many ? `${LABEL[d.id]}: death` : 'Death', '#8A1C52');
  // Home and care (spec 4.20). The death has its own marker, and taking the mortgage out has none.
  const HOME = { downsize: ['Downsize', '#7A4E9E'], firstDraw: ['Mortgage first draw', '#7A4E9E'], sale: ['House sale', '#7A4E9E'],
    careStart: ['care starts', '#8A4B00'], move: ['moves', '#8A4B00'], nursing: ['nursing care', '#8A4B00'] };
  for (const e of homeEvents(inputs, result)) {
    const [text, colour] = HOME[e.kind] ?? [];
    if (!text) continue;
    const own = e.people.length === 1 && many ? `${LABEL[e.people[0]]}: ${text}` : null;
    const shared = e.people.length > 1 ? { careStart: 'Care starts', move: 'Move', nursing: 'Nursing care' }[e.kind] : null;
    add(e.kind, e.month, own ?? shared ?? `${text[0].toUpperCase()}${text.slice(1)}`, colour);
  }
  if (markers.reserveBreach !== null) add('reserve', markers.reserveBreach, 'Reserve breached', '#E0703A');
  if (markers.fundsExhausted !== null) add('exhausted', markers.fundsExhausted, 'Funds exhausted', '#B42318');

  const gap = markers.cashGap === null ? [] : (() => {
    let to = markers.cashGap;
    for (const r of monthly) { if (r.month < to) continue; if ((r.flows.unfunded ?? 0) > 0 && r.month <= to + 1) to = r.month; else break; }
    return [{ from: xOf(markers.cashGap), to: xOf(to + 1) }];
  })();

  const band = (o) => lastRows(o.monthly).map((r) => ({ x: xOf(r.month + 1), total: inBasis(total(r.balances), r.balancePriceIndex, basis) }));
  return {
    points, marks, cashGap: gap,
    shortfall: ranges(monthly, (r) => (r.flows.unfunded ?? 0) > 0),
    band: analysis.band ? { pessimistic: band(analysis.band.pessimistic), optimistic: band(analysis.band.optimistic) } : null,
    x0: xOf(horizon.startMonth), x1: xOf(horizon.endMonth),
  };
}
