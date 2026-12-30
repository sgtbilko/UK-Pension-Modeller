// src/output/homeCare.js — the "Home and care" results section (spec 4.20). Version 0.1, 29 December 2026 (stage 22).
// Version 0.2 (cash needed counted from when the house is empty). Reads a finished run and changes nothing. Plain data and text; the UI lays it out.
import { carePlan } from '../engine/care.js';
import { ageInMonth, ymOf } from '../core/clock.js';
import { inBasis, monthName, gbp } from './display.js';
import { LABEL } from './headline.js';

const KINDS = ['home', 'retirementHome', 'nursing'];
const CASH_IN = ['fund.withdraw', 'ltm.draw', 'unfunded', 'dc.planned', 'dc.lumpSum'];

/**
 * The dated events of one run, in order: [{ month, kind, people, text }]. `people` is who it happens to
 * ([] for the house). Events shared by both people in the same month are one entry.
 */
export function homeEvents(inputs, result) {
  const { horizon, events } = result;
  const death = result.death?.applied ? result.death : null;
  const many = inputs.people.length > 1;
  const inModel = (m) => m >= horizon.startMonth && m < horizon.endMonth;
  const out = [];
  const add = (kind, month, text, id) => {
    if (!inModel(month)) return;
    const same = out.find((e) => e.kind === kind && e.month === month);
    if (same) { if (id) same.people.push(id); } else out.push({ kind, month, text, people: id ? [id] : [] });
  };
  const care = carePlan(inputs, death);
  if (care) {
    for (const p of inputs.people) {
      const x = care[p.id];
      const alive = (m) => !(death?.person === p.id && m >= death.month);
      const at = (m) => Math.max(m, horizon.startMonth);
      // Care at home happens only before the move.
      if (x.care < x.move && x.move > horizon.startMonth && alive(at(x.care))) add('careStart', at(x.care), 'care at home starts', p.id);
      if (alive(at(x.move))) add('move', at(x.move), 'moves to a retirement home', p.id);
      const nursing = Math.max(x.nursing, x.move);
      if (alive(at(nursing))) add('nursing', at(nursing), 'nursing care starts', p.id);
    }
  }
  if (death) add('death', death.month, 'dies', death.person);
  if (events.downsize !== null) add('downsize', events.downsize, 'Downsize');
  if (events.downsizeCancelled !== null) add('downsizeCancelled', events.downsizeCancelled, 'Downsize cancelled: the move came first');
  if (events.mortgage !== null) add('mortgage', events.mortgage, 'Lifetime mortgage taken out');
  if (events.firstDraw !== null) add('firstDraw', events.firstDraw, 'First mortgage draw');
  if (events.sale) add('sale', events.sale.month, 'House sale');
  for (const e of out) {
    if (!e.people.length) continue;
    const who = !many ? '' : e.people.length > 1 ? 'Both of you: ' : `${LABEL[e.people[0]]}: `;
    const text = e.people.length > 1 ? { careStart: 'care at home starts', move: 'move to a retirement home', nursing: 'nursing care starts' }[e.kind] : e.text;
    e.text = who ? `${who}${text}` : `${text[0].toUpperCase()}${text.slice(1)}`;
  }
  return out.sort((a, b) => a.month - b.month);
}

/** Care costs and the mortgage owed at each year end, for the tax years that have either. */
function yearRows(monthly, basis) {
  const years = new Map();
  for (const r of monthly) {
    const y = years.get(r.taxYear) ?? { taxYear: r.taxYear, home: 0, retirementHome: 0, nursing: 0, owed: 0 };
    for (const k of KINDS) y[k] += inBasis(r.refs?.['spend.care']?.[k] ?? 0, r.priceIndex, basis);
    y.owed = inBasis(-(r.balances['household:ltm'] ?? 0), r.balancePriceIndex, basis) || 0;
    years.set(r.taxYear, y);
  }
  return [...years.values()].map((y) => ({ ...y, total: y.home + y.retirementHome + y.nursing })).filter((y) => y.total > 0.5 || y.owed > 0.5);
}

/**
 * The cash needed before the house is sold: from the month nobody lives in it until the month before the sale (or the
 * model end), the highest running total of money taken from savings, pots and the mortgage, or not met, less money
 * saved back (owner, 29 December 2026: from when the house is empty).
 */
function cashBeforeSale(inputs, result, basis) {
  const { emptied, sale } = result.events;
  if (emptied === null || inputs.household.house.value <= 0) return null;
  const rows = result.monthly.filter((r) => r.month >= emptied && (!sale || r.month < sale.month));
  if (!rows.length) return null;
  let running = 0, most = 0, unmet = 0;
  for (const r of rows) {
    const f = (k) => inBasis(r.flows[k] ?? 0, r.priceIndex, basis);
    running += CASH_IN.reduce((s, k) => s + f(k), 0) - f('route.surplus');
    most = Math.max(most, running);
    unmet += f('unfunded');
  }
  return { most, unmet, from: rows[0].month, to: rows.at(-1).month };
}

/**
 * @param {Object} inputs resolved inputs
 * @param {Object} result detail-mode result of the run being viewed
 * @param {'today'|'actual'} basis
 * @returns {null|{timeline:Object[], years:Object[], hasMortgage:boolean, sale:Object[]|null, saleText:string, cash:Object|null, notes:string[]}}
 *   null when the run has nothing about the home or care to show
 */
export function homeCareView(inputs, result, basis) {
  const { care, house } = inputs.household;
  const list = homeEvents(inputs, result);
  const years = yearRows(result.monthly, basis);
  if (!list.some((e) => e.kind !== 'death') && !years.length) return null;
  const name = (m) => monthName(ymOf(m));
  const timeline = list.map((e) => ({
    date: name(e.month),
    ages: inputs.people.filter((p) => !(result.death?.applied && result.death.person === p.id && e.month > result.death.month))
      .map((p) => ageInMonth(p.dob, e.month).years).join('/'),
    text: e.text,
  }));

  const s = result.events.sale;
  let sale = null, saleText = '';
  if (s) {
    const row = result.monthly.find((r) => r.month === s.month);
    const v = (n) => inBasis(n, row.priceIndex, basis);
    sale = [['Sale price', v(s.price)], ['Less selling costs', -v(s.costs)], s.repaid > 0.5 ? ['Less lifetime mortgage repaid', -v(s.repaid)] : null,
      ['Cash released', v(s.cash), true]].filter(Boolean).map(([label, amount, total]) => ({ name: label, amount, total: !!total }));
    saleText = `Sold in ${name(s.month)}.`;
  } else if (house.value <= 0) saleText = 'No house value is entered, so there is no sale.';
  else if (!care.enabled) saleText = 'Care and the move are switched off, so the house is not sold.';
  else if (!list.some((e) => e.kind === 'move')) saleText = 'Nobody moves to a retirement home in this run, so the house is not sold.';
  else saleText = 'The house is not sold before the model ends.';

  let cash = cashBeforeSale(inputs, result, basis);
  if (cash) {
    const span = `from ${name(cash.from)} to ${name(cash.to)}`;
    cash = {
      amount: cash.most,
      text: `Most cash needed ${s ? 'before the sale' : 'while the house is empty'}: ${gbp(cash.most)}, ${span}. This is the highest running total of money `
        + 'needed from savings, pension pots and any lifetime mortgage, on top of income.',
      warning: cash.unmet >= 1 ? `This cannot be met: ${gbp(cash.unmet)} is left unpaid ${span}.` : '',
    };
  }
  const notes = [`${basis === 'today' ? "Today's money" : 'Actual values'}.`];
  if (care.enabled) notes.push('Retirement home and nursing costs include care.');
  return { timeline, years, hasMortgage: years.some((y) => y.owed > 0.5), sale, saleText, cash, notes };
}
