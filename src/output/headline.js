// src/output/headline.js — the headline, tiles and notes for the results screen (spec 4.1, 4.11, 7.2a).
// Version 0.1, 18 December 2026 (stage 9). Returns plain data and text; the UI only lays it out.
// Stage 10 adds the scenario range, survival odds and goal-seek tiles.
import { config } from '../config/config.js';
import { ageInMonth, monthAtAge, ymOf } from '../core/clock.js';
import { statePensionMonth } from '../rules/statePension.js';
import { decadeKey } from '../engine/phases/cashPool.js';
import { inBasis, monthName, shortMonthName, ageWords, gbp, gbpShort } from './display.js';

export const LABEL = { you: 'You', spouse: 'Spouse' };
const sumPots = (balances) => Object.values(balances).reduce((s, v) => s + v, 0);
const potSum = (balances, pot) => Object.entries(balances).filter(([id]) => id.endsWith(`:${pot}`)).reduce((s, [, v]) => s + v, 0);

/** The younger person (latest date of birth). */
const youngerOf = (people) => people.reduce((a, b) => (
  (b.dob.y * 10000 + b.dob.m * 100 + b.dob.d) > (a.dob.y * 10000 + a.dob.m * 100 + a.dob.d) ? b : a));

const agesAt = (people, month) => Object.fromEntries(people.map((p) => [p.id, ageInMonth(p.dob, month)]));
const be = (id, you = 'are', other = 'is') => (id === 'you' ? you : other);

/** Contiguous months, from `from`, in which an unfunded shortfall was recorded. */
function runEnd(monthly, from) {
  let end = from;
  for (const r of monthly) {
    if (r.month < from) continue;
    if ((r.flows.unfunded ?? 0) > 0 && r.month <= end + 1) end = r.month; else break;
  }
  return end;
}

/**
 * @param {Object} inputs resolved inputs
 * @param {Object} result engine result (detail mode)
 * @param {'today'|'actual'} basis
 */
export function buildHeadline(inputs, result, basis) {
  const { people } = inputs;
  const { monthly, markers, horizon } = result;
  const younger = youngerOf(people);
  const basisName = basis === 'today' ? "today's money" : 'actual values';
  const endYm = ymOf(horizon.endMonth);
  const endAges = agesAt(people, horizon.endMonth);
  const byMonth = new Map(monthly.map((r) => [r.month, r]));
  const out = { basis, basisName, people: people.map((p) => p.id) };

  // Headline sentence.
  if (markers.fundsExhausted !== null) {
    const m = markers.fundsExhausted, row = byMonth.get(m), ages = agesAt(people, m);
    const income = inBasis(((row.flows['income.db'] ?? 0) + (row.flows['income.sp'] ?? 0) + (row.flows['income.annuity'] ?? 0)) * 12, row.priceIndex, basis);
    const outgoings = inBasis(((row.flows['spend.outgoings'] ?? 0) + (row.flows['spend.dated'] ?? 0)) * 12, row.priceIndex, basis);
    const house = inBasis(potSum(row.balances, 'house'), row.priceIndex, basis);
    const others = people.filter((p) => p.id !== younger.id).map((p) => `${LABEL[p.id]} will be ${ageWords(ages[p.id])}`);
    const endOthers = people.map((p) => `${LABEL[p.id]} ${be(p.id)} ${ageWords(endAges[p.id])}`);
    out.exhausted = {
      month: m, title: `Funds exhausted at age ${ageWords(ages[younger.id])} (${monthName(ymOf(m))})`,
      text: [
        people.length > 1 ? `That is the younger person, ${LABEL[younger.id]}. ${others.join('. ')}.` : '',
        `At the model end date (${monthName(endYm)}) ${endOthers.join(' and ')}.`,
        `Savings, ISAs and DC pots run out, and guaranteed income (${gbp(income)} a year) no longer covers outgoings of ${gbp(outgoings)} a year.`,
        inputs.household.equityRelease.enabled ? '' : `Equity release is off, so the ${gbpShort(house)} house is not counted as funds.`,
      ].filter(Boolean).join(' '),
    };
  } else {
    out.exhausted = null;
    out.lasts = {
      title: `Funds last to the end date (${monthName(endYm)})`,
      text: `The younger person${people.length > 1 ? `, ${LABEL[younger.id]},` : ''} reaches ${inputs.household.endAge} then. No funds shortfall is modelled before that date.`,
    };
  }

  // Unfunded total, with the months it spans.
  const un = basis === 'today' ? result.unfundedTotal.real : result.unfundedTotal.nominal;
  const unMonths = monthly.filter((r) => (r.flows.unfunded ?? 0) > 0);
  out.unfunded = {
    amount: un,
    text: un > 0.5 && unMonths.length
      ? `${gbp(un)} in ${basisName}, ${monthName(ymOf(unMonths[0].month))} to ${monthName(ymOf(unMonths.at(-1).month))}`
      : `None (${basisName})`,
  };

  // Tiles.
  const first = monthly[0];
  const retireMonths = people.map((p) => Math.max(horizon.startMonth, monthAtAge(p.dob, p.work.retireAge)));
  const lastIdx = retireMonths.indexOf(Math.max(...retireMonths));
  const lastRetire = retireMonths[lastIdx];
  let assets = null;
  if (lastRetire < horizon.endMonth) {
    const row = lastRetire <= horizon.startMonth ? null : byMonth.get(lastRetire - 1);
    const bal = row ? row.balances : result.opening;
    assets = {
      amount: inBasis(sumPots(bal), row ? row.priceIndex : 1, basis),
      house: inBasis(potSum(bal, 'house'), row ? row.priceIndex : 1, basis),
      who: people[lastIdx].id, month: lastRetire,
    };
  }
  const yrs = ageInMonth(younger.dob, horizon.startMonth).years;
  const band = decadeKey(yrs);
  out.tiles = {
    exhausted: out.exhausted
      ? { label: 'Funds exhausted', value: shortMonthName(ymOf(out.exhausted.month)), alert: true,
        note: people.map((p) => `${LABEL[p.id]} ${ageWords(agesAt(people, out.exhausted.month)[p.id])}`).join(' · ') }
      : { label: 'Funds exhausted', value: 'Not before the end date', alert: false, note: monthName(endYm) },
    assets: assets ? {
      label: 'Total assets at retirement', value: gbpShort(assets.amount),
      note: people.length > 1
        ? `When the last working person retires (${LABEL[assets.who]}, ${shortMonthName(ymOf(assets.month))}), incl. ${gbpShort(assets.house)} house`
        : `At retirement (${shortMonthName(ymOf(assets.month))}), incl. ${gbpShort(assets.house)} house`,
    } : { label: 'Total assets at retirement', value: 'After the end date', note: '' },
    outgoings: {
      label: 'Annual outgoings now', value: gbp(inBasis((first.flows['spend.outgoings'] ?? 0) * 12, first.priceIndex, basis)),
      note: `${basis === 'today' ? "Today's money" : 'Actual values'}, ${band} column${people.length > 1 ? ` (${LABEL[younger.id]}'s age)` : ''}`,
    },
    statePension: {
      label: 'State Pension starts',
      value: people.map((p) => shortMonthName(ymOf(statePensionMonth(p.dob, config.tables.statePensionAge)))).join(' · '),
      note: people.map((p) => `${LABEL[p.id]} ${ageInMonth(p.dob, statePensionMonth(p.dob, config.tables.statePensionAge)).years}, ${gbp(p.statePension.amount)} a year`).join(' · ') + " (today's money)",
    },
  };

  // Notes.
  const notes = [];
  if (markers.cashGap !== null) {
    notes.push({ kind: 'cashGap', text: `Cash gap from ${monthName(ymOf(markers.cashGap))} to ${monthName(ymOf(runEnd(monthly, markers.cashGap)))} while pensions or house equity are locked.` });
  }
  if (markers.reserveBreach !== null) {
    const r = inputs.household.reserve;
    const what = r.mode === 'months' ? `Cash reserve (${r.months} months of outgoings)` : `Cash reserve of ${gbp(r.amount)} (today's money)`;
    notes.push({ kind: 'reserve', text: `${what} breached from ${monthName(ymOf(markers.reserveBreach))}, in ${result.reserveBreachMonths} month${result.reserveBreachMonths === 1 ? '' : 's'} in all.` });
  }
  if (people.length > 1) {
    notes.push({ kind: 'couple', text: `Both people are assumed alive to the end date (${monthName(endYm)}, when ${LABEL[younger.id]} reaches ${inputs.household.endAge}). The death of one person is not yet modelled.` });
  }
  out.notes = notes;

  // Warnings (never blocking).
  const warnings = [];
  const older = people.reduce((a, b) => (endAges[b.id].totalMonths > endAges[a.id].totalMonths ? b : a));
  if (endAges[older.id].years > 105) warnings.push(`${LABEL[older.id]} would be ${endAges[older.id].years} at the end date, above 105.`);
  const aa = new Map();
  for (const w of result.warnings.filter((x) => x.code === 'annualAllowance')) (aa.get(w.person) ?? aa.set(w.person, []).get(w.person)).push(w.detail.taxYear);
  for (const [id, years] of aa) warnings.push(`${LABEL[id]}: pension contributions are above the annual allowance in ${years.length === 1 ? years[0] : `${years.length} tax years, from ${years[0]}`}.`);
  out.warnings = warnings;
  return out;
}
