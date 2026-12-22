// src/output/headline.js — the headline, tiles and notes for the results screen (spec 4.1, 4.11, 7.2a).
// Version 0.3, 22 December 2026 (stage 17: death tiles and death-run headline). Earlier: v0.2, 19 December 2026 (stage 10: scenario range, market-fall note, survival odds and goal-seek tiles). Earlier: v0.1 (stage 9).
// Returns plain data and text; the UI only lays it out.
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
export const DEATH_LABEL = { you: 'You die', spouse: 'Spouse dies' };

/**
 * One tile for each death run (spec 4.17).
 * @param {Object} deaths analysis/death.js deathRuns output
 */
export function deathTiles(inputs, deaths, basis) {
  return Object.fromEntries(inputs.people.map((p) => {
    const { age, result } = deaths[p.id], label = DEATH_LABEL[p.id];
    let tile;
    if (age === null) tile = { label, value: 'No run', note: 'No ONS life expectancy under 30: enter an age at death on Assumptions', alert: false };
    else if (!result.death.applied) tile = { label, value: 'No effect', note: `At age ${age}: the model ends for the survivor before this death`, alert: false };
    else {
      const gone = result.markers.fundsExhausted;
      const un = basis === 'today' ? result.unfundedTotal.real : result.unfundedTotal.nominal;
      tile = {
        label, alert: gone !== null,
        value: gone === null ? 'Funds last' : `Exhausted ${shortMonthName(ymOf(gone))}`,
        note: [`Death at age ${age} (${shortMonthName(ymOf(result.death.month))})`, gone === null ? `to ${shortMonthName(ymOf(result.horizon.endMonth))}` : null,
          un > 0.5 ? `${gbp(un)} unfunded` : null].filter(Boolean).join(', '),
      };
    }
    return [`death_${p.id}`, tile];
  }));
}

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
 * @param {Object} [analysis] what-if results (analysis/whatif.js runWhatIf); each part may be missing
 */
export function buildHeadline(inputs, result, basis, analysis = {}) {
  const { people } = inputs;
  const { monthly, markers, horizon } = result;
  const death = result.death?.applied ? result.death : null;
  const survivors = death ? people.filter((p) => p.id !== death.person) : people;
  const younger = youngerOf(people);
  /** Whose age heads a sentence about a month: the younger person, or the survivor once there has been a death. */
  const leadAt = (m) => (death && m >= death.month ? survivors[0] : younger);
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
    const house = inBasis(potSum(row.balances, 'house'), row.balancePriceIndex, basis);
    const lead = leadAt(m);
    const others = (death && m >= death.month ? [] : people.filter((p) => p.id !== lead.id)).map((p) => `${LABEL[p.id]} will be ${ageWords(ages[p.id])}`);
    const endOthers = survivors.map((p) => `${LABEL[p.id]} ${be(p.id)} ${ageWords(endAges[p.id])}`);
    out.exhausted = {
      month: m, title: `Funds exhausted at age ${ageWords(ages[lead.id])} (${monthName(ymOf(m))})`,
      text: [
        death && m >= death.month ? `That is the survivor, ${LABEL[lead.id]}.` : people.length > 1 ? `That is the younger person, ${LABEL[lead.id]}. ${others.join('. ')}.` : '',
        `At the model end date (${monthName(endYm)}) ${endOthers.join(' and ')}.`,
        `Savings, ISAs and DC pots run out, and guaranteed income (${gbp(income)} a year) no longer covers outgoings of ${gbp(outgoings)} a year.`,
        inputs.household.equityRelease.enabled ? '' : `Equity release is off, so the ${gbpShort(house)} house is not counted as funds.`,
      ].filter(Boolean).join(' '),
    };
  } else {
    out.exhausted = null;
    out.lasts = {
      title: `Funds last to the end date (${monthName(endYm)})`,
      text: `${death ? `The survivor, ${LABEL[survivors[0].id]},` : `The younger person${people.length > 1 ? `, ${LABEL[younger.id]},` : ''}`} reaches ${inputs.household.endAge} then. No funds shortfall is modelled before that date.`,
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
  // Someone who dies before their retirement age never retires, so does not set the date.
  const retiring = people.filter((p) => !(death?.person === p.id && monthAtAge(p.dob, p.work.retireAge) >= death.month));
  const retireMonths = retiring.map((p) => Math.max(horizon.startMonth, monthAtAge(p.dob, p.work.retireAge)));
  const lastIdx = retireMonths.indexOf(Math.max(...retireMonths));
  const lastRetire = retireMonths[lastIdx];
  let assets = null;
  if (lastRetire < horizon.endMonth) {
    const row = lastRetire <= horizon.startMonth ? null : byMonth.get(lastRetire - 1);
    const bal = row ? row.balances : result.opening;
    assets = {
      amount: inBasis(sumPots(bal), row ? row.balancePriceIndex : 1, basis),
      house: inBasis(potSum(bal, 'house'), row ? row.balancePriceIndex : 1, basis),
      who: retiring[lastIdx].id, month: lastRetire,
    };
  }
  const spStart = (p) => statePensionMonth(p.dob, config.tables.statePensionAge);
  const drawsSp = people.filter((p) => !(death?.person === p.id && spStart(p) >= death.month));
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
      value: drawsSp.map((p) => shortMonthName(ymOf(spStart(p)))).join(' · '),
      note: drawsSp.map((p) => `${LABEL[p.id]} ${ageInMonth(p.dob, statePensionMonth(p.dob, config.tables.statePensionAge)).years}, ${gbp(p.statePension.amount)} a year`).join(' · ') + " (today's money)",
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
  if (death) {
    notes.push({ kind: 'couple', text: `${DEATH_LABEL[death.person]} at age ${death.age} (${monthName(ymOf(death.month))}) and everything passes to ${LABEL[survivors[0].id]}. This run uses central assumptions only: no scenario range, market fall, goal-seek or survival odds.` });
  } else if (people.length > 1) {
    notes.push({ kind: 'couple', text: 'These results assume you both live to the end date. See the You die and Spouse dies results for the effect of an earlier death.' });
  }
  out.notes = notes;

  // What-if extras (spec 4.15): facts under the notes, and the goal-seek tiles.
  const youngerAge = (m) => ageWords(agesAt(people, m)[younger.id]);
  const who = people.length > 1 ? ` (${LABEL[younger.id]}'s age)` : '';
  const facts = [];
  if (analysis.band) {
    const { pessimistic: pe, optimistic: op } = analysis.band;
    const at = (o) => (o.fundsExhausted === null ? 'the end date (funds last)' : youngerAge(o.fundsExhausted));
    facts.push({ label: 'Scenario range', text: pe.fundsExhausted === null && op.fundsExhausted === null
      ? 'Funds last to the end date in both the pessimistic and optimistic scenarios.'
      : `Funds exhausted between age ${at(pe)} and ${at(op)}${who} across the pessimistic and optimistic scenarios.` });
  }
  if (analysis.marketFall) {
    const mf = analysis.marketFall, pct = `${Math.round(mf.fall * 1000) / 10}%`;
    facts.push({ label: 'Market fall at retirement', text: mf.fundsExhausted === null
      ? `After a ${pct} fall in DC pots and stocks-and-shares ISAs at retirement, funds still last to the end date.`
      : `After a ${pct} fall in DC pots and stocks-and-shares ISAs at retirement, funds are exhausted at age ${youngerAge(mf.fundsExhausted)}${who} (${monthName(ymOf(mf.fundsExhausted))}).` });
  }
  if (analysis.survival && markers.fundsExhausted !== null) {
    const { byPerson, atLeastOne } = analysis.survival, pct = (v) => `${Math.round(v * 100)}%`;
    if (atLeastOne !== null) {
      facts.push({ label: 'Survival odds on that date', text: people.length > 1
        ? `${people.map((p) => `${LABEL[p.id]} ${pct(byPerson[p.id])}`).join(', ')}; at least one of you ${pct(atLeastOne)}. Counted from the model start, people taken as independent.`
        : `${pct(byPerson[people[0].id])} chance of being alive at that age, counted from the model start.` });
    }
  }
  out.facts = facts;
  const amountNow = inBasis((first.flows['spend.outgoings'] ?? 0) * 12, first.priceIndex, basis);
  if (analysis.spending) {
    const sp = analysis.spending;
    out.tiles.spending = sp.status === 'ok'
      ? { label: 'Sustainable spending', value: gbp(amountNow * sp.multiplier), note: `${Math.round(sp.multiplier * 1000) / 10}% of the outgoings table (${basis === 'today' ? "today's money" : 'actual values'}, ${band} column) a year` }
      : sp.status === 'above'
        ? { label: 'Sustainable spending', value: `More than ${gbp(amountNow * sp.cap)}`, note: `Funds last even at ${sp.cap * 100}% of the outgoings table` }
        : { label: 'Sustainable spending', value: 'Not possible', note: 'Dated items alone exhaust funds', alert: true };
  }
  if (analysis.retirement) {
    for (const p of people) {
      const r = analysis.retirement[p.id];
      if (!r) continue;
      const label = `Earliest retirement${people.length > 1 ? `: ${LABEL[p.id]}` : ''}`;
      out.tiles[`retire_${p.id}`] = r.status === 'none'
        ? { label, value: 'Not workable', note: 'Funds run out even when retiring at the end date', alert: true }
        : { label, value: r.now ? 'Now' : ageWords(r.age), note: `${r.now ? 'Funds last if retiring now' : monthName(ymOf(r.month))}, entered age ${p.work.retireAge}` };
    }
  }

  // Warnings (never blocking).
  const warnings = [];
  const older = survivors.reduce((a, b) => (endAges[b.id].totalMonths > endAges[a.id].totalMonths ? b : a));
  if (endAges[older.id].years > 105) warnings.push(`${LABEL[older.id]} would be ${endAges[older.id].years} at the end date, above 105.`);
  const aa = new Map();
  for (const w of result.warnings.filter((x) => x.code === 'annualAllowance')) (aa.get(w.person) ?? aa.set(w.person, []).get(w.person)).push(w.detail.taxYear);
  for (const [id, years] of aa) warnings.push(`${LABEL[id]}: pension contributions are above the annual allowance in ${years.length === 1 ? years[0] : `${years.length} tax years, from ${years[0]}`}.`);
  out.warnings = warnings;
  return out;
}
