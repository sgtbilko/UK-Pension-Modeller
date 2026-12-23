// src/analysis/iht.js — inheritance tax on the death of the last survivor (spec 4.18). Version 0.2, 23 December 2026 (stage 18 review: survivor's age worked out from the first death; two late-spouse percentages).
// Report only: it reads a finished run and changes nothing. Amounts are in actual money; `priceIndex` gives today's money.
import { buildContext } from '../engine/run.js';
import { monthAtAge, monthIndex, taxYearLabel, ageInMonth } from '../core/clock.js';
import { lifeExpectancyAge } from './death.js';

const SAVINGS = ['taxable', 'cashIsa', 'sharesIsa'];

/**
 * The projected death month, held to the model end date. Null when there is no age to use.
 * @param {number} aliveMonth the month the person is known to be alive: the model start, or in a death run the first death.
 *   Without an entered age, ONS life expectancy is worked out from that month.
 */
function projected(person, aliveMonth, endMonth) {
  const entered = person.death.age;
  const age = entered ?? lifeExpectancyAge(person, aliveMonth);
  if (age === null) return null;
  let at = monthAtAge(person.dob, age);
  // Rounding to a whole age must not put a calculated death before the month the person was alive.
  if (entered === null && at <= aliveMonth) at = monthAtAge(person.dob, ageInMonth(person.dob, aliveMonth).years + 1);
  const month = Math.min(at, endMonth);
  return { person, month, capped: at > endMonth, age: ageInMonth(person.dob, month).years, deathMonth: at, deathAge: entered ?? ageInMonth(person.dob, at).years };
}

/**
 * The survivor's projected death after a first death in `month`, not held to the model end date (for display).
 * @returns {null|{id:string, age:number, month:number, entered:boolean}}
 */
export function survivorDeath(inputs, firstId, month) {
  const p = inputs.people.find((x) => x.id !== firstId);
  const at = projected(p, month, Infinity);
  return at && { id: p.id, age: at.deathAge, month: at.deathMonth, entered: p.death.age !== null && p.death.age !== undefined };
}

/**
 * The later of the projected deaths, for the both-alive view. Null when either age is unknown.
 * @returns {null|{id:string, age:number, month:number}}
 */
export function lastDeath(inputs, startMonth) {
  const all = inputs.people.map((p) => ({ p, at: projected(p, startMonth, Infinity) }));
  if (all.some((x) => !x.at)) return null;
  const { p, at } = all.reduce((a, b) => (b.at.deathMonth > a.at.deathMonth ? b : a));
  return { id: p.id, age: at.deathAge, month: at.deathMonth };
}

/**
 * The month up to which funds must last (spec 7.2a): the last projected death, held to the model end date. In a
 * death run that is the survivor's. With no projected death, the model end date.
 * @param {null|{person:string, month:number}} [death] the first death, in a death run
 */
export function fundsLimit(inputs, startMonth, endMonth, death = null) {
  const last = death ? survivorDeath(inputs, death.person, death.month) : lastDeath(inputs, startMonth);
  return last && (!death || last.month > death.month) ? Math.min(last.month, endMonth) : endMonth;
}

/**
 * Projected death months for the graph, not held to the model end. In a death run: the first death, then the
 * survivor's if it is later. Anyone with no projected age is left out.
 * @param {null|{person:string, month:number}} [death]
 */
export function deathMonths(inputs, startMonth, death = null) {
  if (death) {
    const s = survivorDeath(inputs, death.person, death.month);
    return [{ id: death.person, month: death.month }, ...(s && s.month > death.month ? [{ id: s.id, month: s.month }] : [])];
  }
  return inputs.people.flatMap((p) => { const at = projected(p, startMonth, Infinity); return at ? [{ id: p.id, month: at.deathMonth }] : []; });
}

/** Balances and the price index at the end of the month before `month`. */
function position(result, ctx, month) {
  const row = result.monthly[month - 1 - result.horizon.startMonth];
  return { balances: row ? row.balances : result.opening, priceIndex: ctx.index.price.at(month) };
}

/** Gifts by one person that still count at a death: made before it and less than `years` earlier. */
function giftsCounted(inputs, ctx, id, deathMonth, years) {
  const start = ctx.horizon.startMonth;
  return inputs.household.gifts
    .filter((g) => g.giver === id && g.month <= deathMonth && deathMonth - g.month < years * 12)
    // A past gift is in the pounds given; a future one is in today's money.
    .reduce((s, g) => s + g.amount * (g.month < start ? 1 : ctx.index.price.at(g.month)), 0);
}

/** The assets counted, split by line. `owners` are the people whose accounts count; `share` the part of joint assets. */
function assets(inputs, ctx, pos, month, owners, share, rules) {
  const bal = (id) => pos.balances[id] ?? 0;
  const savings = owners.reduce((s, id) => s + SAVINGS.reduce((t, k) => t + bal(`${id}:${k}`), 0), 0);
  const pensionsIncluded = month >= monthIndex(rules.pensionsFrom.y, rules.pensionsFrom.m);
  const pensions = pensionsIncluded ? owners.reduce((s, id) => s + bal(`${id}:dc`), 0) : 0;
  const house = bal('household:house');
  const home = house * share;
  const mortgage = Math.min(-bal('household:ltm') || 0, house) * share; // never more than the home is worth
  const other = inputs.household.iht.otherAssets * pos.priceIndex * share;
  return { savings, pensions, home, mortgage, other, pensionsIncluded, estate: savings + pensions + home - mortgage + other };
}

/** The home's value just before a downsize or full sale made before `month`, or 0. */
function formerHome(result, month) {
  const i = result.monthly.findIndex((r) => r.month < month && (r.flows['property.release'] ?? 0) > 0);
  if (i < 0) return 0;
  return (i > 0 ? result.monthly[i - 1].balances : result.opening)['household:house'] ?? 0;
}

const taper = (estate, rules) => Math.max(0, estate - rules.taperThreshold) * rules.taperRate;

/**
 * The tax for one run.
 * @param {Object} inputs resolved inputs
 * @param {Object} result the run (detail mode): the main run, or a death run
 * @returns {{status:'ok'|'noAge'|'earlier', who?:string, month?:number, capped?:boolean, age?:number, lines?:Object}}
 */
export function inheritanceTax(inputs, result) {
  const { people, household } = inputs;
  const death = result.death?.applied ? result.death : null;
  const ctx = buildContext(inputs, death ? { overlays: { death: { person: death.person, age: death.age } } } : {});
  const { startMonth, endMonth } = result.horizon;
  const rulesAt = (m) => ctx.rules(taxYearLabel(m)).inheritanceTax;

  // Who dies first (couples only) and who is last.
  let first = null, last;
  if (death) {
    const dead = people.find((p) => p.id === death.person);
    first = { person: dead, month: death.month };
    last = projected(people.find((p) => p.id === death.survivor), death.month, endMonth);
  } else {
    const all = people.map((p) => projected(p, startMonth, endMonth));
    if (all.some((x) => x === null)) return { status: 'noAge' };
    if (all.length > 1) { all.sort((a, b) => a.month - b.month); [first, last] = all; } else [last] = all;
  }
  if (last === null) return { status: 'noAge' };
  if (death && last.month <= first.month) return { status: 'earlier', who: last.person.id };

  const rules = rulesAt(last.month);
  const descendants = household.iht.descendants;
  const pos = position(result, ctx, last.month);
  const lines = assets(inputs, ctx, pos, last.month, people.map((p) => p.id), 1, rules);

  // Unused allowances passed on by the first to die, as a share of each band, then capped at 100% with any earlier one.
  const late = (p) => (p.iht.widowed ? { nil: p.iht.lateSpousePct, home: p.iht.lateSpouseHomePct } : { nil: 0, home: 0 });
  let { nil: extraNil, home: extraResidence } = late(last.person);
  if (first) {
    const r1 = rulesAt(first.month), id = first.person.id, earlier = late(first.person);
    const own = assets(inputs, ctx, position(result, ctx, first.month), first.month, [id], 0.5, r1);
    extraNil += Math.max(0, r1.nilRateBand * (1 + earlier.nil) - giftsCounted(inputs, ctx, id, first.month, r1.giftYears)) / r1.nilRateBand;
    extraResidence += Math.max(0, r1.residenceNilRateBand * (1 + earlier.home) - taper(own.estate, r1)) / r1.residenceNilRateBand;
  }
  const gifts = giftsCounted(inputs, ctx, last.person.id, last.month, rules.giftYears);
  const nilRate = Math.max(0, rules.nilRateBand * (1 + Math.min(1, extraNil)) - gifts);

  // Home allowance: only for direct descendants, limited to the home passed on (or the one sold or downsized from).
  let residence = 0;
  if (descendants) {
    const available = Math.max(0, rules.residenceNilRateBand * (1 + Math.min(1, extraResidence)) - taper(lines.estate, rules));
    const homeValue = Math.max(lines.home - lines.mortgage, formerHome(result, last.month));
    residence = Math.max(0, Math.min(available, homeValue, lines.estate));
  }
  const taxable = Math.max(0, lines.estate - nilRate - residence);
  return {
    status: 'ok', who: last.person.id, month: last.month, capped: last.capped, age: last.age,
    priceIndex: pos.priceIndex, rate: rules.rate, pensionsIncluded: lines.pensionsIncluded,
    heirsIncomeTax: last.age >= 75 && lines.pensions > 0.5,
    lines: { ...lines, gifts, nilRate, residence, taxable, tax: taxable * rules.rate },
  };
}

/** One figure for the main results and each death run that applies. */
export function inheritanceTaxRuns(inputs, result, deaths) {
  const out = { both: inheritanceTax(inputs, result) };
  for (const [id, d] of Object.entries(deaths ?? {})) if (d.result?.death?.applied) out[id] = inheritanceTax(inputs, d.result);
  return out;
}
