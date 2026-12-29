// src/analysis/whatif.js — what-if extras (spec 4.15): scenario band, market fall, goal-seeks, survival odds.
// Version 0.3, 25 December 2026 (stage 20: house growth moves in the band). Earlier: v0.2, 23 December 2026 (goal-seeks judged at the last projected death). Earlier: v0.1, 19 December 2026 (stage 10). Every extra is another run of the same engine in summary mode;
// none changes the main results.
import { run } from '../engine/run.js';
import { monthIndex, ageInMonth } from '../core/clock.js';
import { survivalOdds } from './survival.js';
import { fundsLimit } from './iht.js';

/** Step of the sustainable-spending search (owner: nearest 0.5%) and its cap (owner, 19 Dec 2026: 300%). */
export const SPEND_STEP = 0.005;
export const SPEND_CAP = 3;

const annualOf = (m) => Math.pow(1 + m, 12) - 1;
const monthlyOf = (a) => Math.pow(1 + a, 1 / 12) - 1;

/** Series overlay: growth points on DC pots, shares ISAs and the house, inflation points (cash, salary growth and lifetime mortgage unchanged; owner, 25 Dec 2026). */
export function bandOverlay({ growth, inflation }) {
  return (series) => {
    const shift = (name, d) => { series[name] = series[name].map((m) => monthlyOf(annualOf(m) + d)); };
    shift('pension', growth); shift('sharesIsa', growth); shift('house', growth); shift('inflation', inflation);
    return series;
  };
}

const quick = (inputs, overlays = {}) => run(inputs, { mode: 'summary', overlays });
/** Funds last if they are not exhausted by the last projected death (owner, 23 December 2026). */
const lasts = (inputs, result) => !failsBy(result.markers, fundsLimit(inputs, result.horizon.startMonth, result.horizon.endMonth));

/** Has a run failed by `limit`: funds exhausted, or a shortfall that has lasted too long (spec 4.20)? */
export const failsBy = ({ fundsExhausted, longShortfall }, limit) =>
  (fundsExhausted !== null && fundsExhausted <= limit) || (!!longShortfall && longShortfall.at <= limit);

/**
 * The month a run's money fails, judged like the scenario tiles: running out by `limit` comes first, then a long
 * shortfall by `limit`, then whichever happens later. Null if neither happens.
 */
export function failureMonth({ fundsExhausted, longShortfall }, limit) {
  if (fundsExhausted !== null && fundsExhausted <= limit) return fundsExhausted;
  if (longShortfall && longShortfall.at <= limit) return longShortfall.from;
  return fundsExhausted ?? longShortfall?.from ?? null;
}

/** A summary of one run: when funds run out or fall short for long, and the year-end rows for the chart band. */
const outcome = (result) => ({ fundsExhausted: result.markers.fundsExhausted, longShortfall: result.markers.longShortfall,
  events: result.events, monthly: result.monthly, horizon: result.horizon });

export const scenarioBand = (inputs) => {
  const b = inputs.household.whatIf.band;
  return {
    pessimistic: outcome(quick(inputs, { series: [bandOverlay(b.pessimistic)] })),
    optimistic: outcome(quick(inputs, { series: [bandOverlay(b.optimistic)] })),
  };
};

export const marketFall = (inputs) => ({
  fall: inputs.household.whatIf.marketFall.fall,
  ...outcome(quick(inputs, { marketFall: { fall: inputs.household.whatIf.marketFall.fall } })),
});

/** Inputs with care at home, the move and nursing care all `years` later (earlier if negative); nothing else moves. */
export function shiftCareAges(inputs, years) {
  const copy = structuredClone(inputs);
  const c = copy.household.care;
  for (const k of ['careAge', 'moveAge', 'nursingAge']) c[k] = Math.max(0, c[k] + years);
  return copy;
}

export function moveDate(inputs) {
  const { years } = inputs.household.whatIf.move;
  const at = (shift) => { const c = shiftCareAges(inputs, shift); return { ages: c.household.care, ...outcome(quick(c)) }; };
  return { years, earlier: at(-years), later: at(years) };
}

/** The worst case for the house: sold later and for less, both at once (owner, 29 December 2026). */
export function lateSale(inputs) {
  const { months, priceShare } = inputs.household.whatIf.sale;
  const c = structuredClone(inputs);
  c.household.care.saleMonths = months;
  return { months, priceShare, ...outcome(quick(c, { salePrice: priceShare })) };
}

/** Inputs with every cell of the outgoings table multiplied (every line, including Residential costs; not dated items). */
export function scaleOutgoings(inputs, k) {
  const copy = structuredClone(inputs);
  const t = copy.household.outgoingsTable;
  for (const col of Object.values(t)) for (const line of Object.keys(col)) col[line] *= k;
  return copy;
}

/**
 * Largest multiplier on the outgoings table, in steps of 0.5%, for which funds last to the last projected death.
 * @returns {{status:'ok', multiplier:number}|{status:'above', cap:number}|{status:'none'}}
 *   'none': funds fail even with a zero table (dated items alone are too much).
 */
export function sustainableSpending(inputs) {
  const ok = (k) => lasts(inputs, quick(scaleOutgoings(inputs, k * SPEND_STEP)));
  const top = Math.round(SPEND_CAP / SPEND_STEP);
  if (!ok(0)) return { status: 'none' };
  if (ok(top)) return { status: 'above', cap: SPEND_CAP };
  let lo = 0, hi = top; // ok(lo), not ok(hi)
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (ok(mid)) lo = mid; else hi = mid; }
  return { status: 'ok', multiplier: lo * SPEND_STEP };
}

/**
 * Earliest retirement age in whole months for one person (others held fixed): searched from the model start month
 * to the month before the end date. @returns {{status:'ok', months:number, month:number, age:{years,months}, now:boolean}|{status:'none'}}
 */
export function earliestRetirement(inputs, personId) {
  const p = inputs.people.find((q) => q.id === personId);
  const dobIdx = monthIndex(p.dob.y, p.dob.m);
  const probe = (k) => { const c = structuredClone(inputs); c.people.find((q) => q.id === personId).work.retireAge = k / 12; return lasts(c, quick(c)); };
  const { startMonth, endMonth } = run(inputs, { mode: 'summary' }).horizon;
  const kMin = Math.max(0, startMonth - dobIdx), kMax = endMonth - 1 - dobIdx;
  if (!probe(kMax)) return { status: 'none' };
  let lo = kMin - 1, hi = kMax; // not ok(lo) (virtual), ok(hi)
  if (probe(kMin)) hi = kMin; else while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (probe(mid)) hi = mid; else lo = mid; }
  return { status: 'ok', months: hi, month: dobIdx + hi, age: { years: Math.floor(hi / 12), months: hi % 12 }, now: hi === kMin };
}

/** Survival odds at the funds-exhausted month, each person at their own age on that date. */
export function survivalAt(inputs, month) {
  const start = inputs.household.startMonth;
  const ages = (m) => Object.fromEntries(inputs.people.map((p) => [p.id, ageInMonth(p.dob, m).totalMonths]));
  return survivalOdds(inputs.people, ages(start), ages(month));
}

/**
 * All the extras the settings allow. @param {Object} result the main (detail) result
 */
export function runWhatIf(inputs, result) {
  const on = inputs.household.whatIf.enabled;
  const out = {};
  if (on.band) out.band = scenarioBand(inputs);
  if (on.marketFall) out.marketFall = marketFall(inputs);
  if (on.goalSeek) {
    out.spending = sustainableSpending(inputs);
    out.retirement = Object.fromEntries(inputs.people.map((p) => [p.id, earliestRetirement(inputs, p.id)]));
  }
  const { care, house } = inputs.household;
  if (on.moveDate && care.enabled) out.moveDate = moveDate(inputs);
  if (on.sale && care.enabled && house.value > 0) out.sale = lateSale(inputs);
  if (on.survival) {
    const at = failureMonth(result.markers, fundsLimit(inputs, result.horizon.startMonth, result.horizon.endMonth));
    if (at !== null) out.survival = survivalAt(inputs, at);
  }
  return out;
}
