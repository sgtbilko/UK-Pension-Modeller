// src/output/headline.js — the headline, tiles and notes for the results screen (spec 4.1, 4.11, 7.2a).
// Version 0.7, 29 December 2026 (long shortfalls count everywhere, spec 4.20). Earlier: v0.6, 26 December 2026 (green or red on the asset tiles; green, amber or red on the outgoings tile; both asset tiles give the house value). Earlier: v0.5, 25 December 2026 (stage 20: funds-exhausted sentence in the tiles, one-offs flagged, range and market fall judged at the last projected death). Earlier: v0.4, 22 December 2026 (stage 18: inheritance tax). Earlier: v0.3 (stage 17: death tiles and death-run headline). Earlier: v0.2, 19 December 2026 (stage 10: scenario range, market-fall note, survival odds and goal-seek tiles). Earlier: v0.1 (stage 9).
// Returns plain data and text; the UI only lays it out.
import { ageInMonth, monthAtAge, ymOf } from '../core/clock.js';
import { survivorDeath, lastDeath, fundsLimit } from '../analysis/iht.js';
import { failsBy, failureMonth } from '../analysis/whatif.js';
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
/** Kinds of note that belong to one run, and are shown in its scenario tile (spec 7.2a). */
export const SCENARIO_NOTES = ['cashGap'];
export const DEATH_LABEL = { you: 'You die first', spouse: 'Spouse dies first' };

const monthsWords = (n) => `${n} month${n === 1 ? '' : 's'}`;

/** An age as written in the scenario tiles: "84 years", "99 years 4 months". */
const yearsWords = (years, months = 0) => `${years} years${months ? ` ${months} month${months === 1 ? '' : 's'}` : ''}`;

/** "you 103 years 1 month, spouse 99 years 4 months" in the given month. */
const agesWords = (people, month) => people.map((p) => { const a = ageInMonth(p.dob, month); return `${p.id === 'you' ? 'you' : 'spouse'} ${yearsWords(a.years, a.months)}`; }).join(', ');

/**
 * A scenario tile's result (spec 7.2a): red if the funds run out by the last projected death, amber if they run
 * out later but within the model, otherwise green. With no projected death the model end date is used.
 * @param {Array} alive the people still living in this run
 * @param {number|null} gone the month the funds are exhausted
 * @param {{id:string, age:number, month:number}|null} last the last projected death
 */
function verdict(alive, markers, last, endMonth, allowed) {
  const date = (m) => shortMonthName(ymOf(m));
  const early = !!last && last.month < endMonth;
  const limit = early ? last.month : endMonth;
  const { fundsExhausted: gone, longShortfall: long } = markers;
  const out = gone !== null && gone <= limit;
  const longShort = !!long && long.at <= limit;
  const short = out || longShort;
  const how = `Short for more than ${monthsWords(allowed)}`;
  const lines = [];
  if (out) {
    lines.push(`At ${date(gone)}: ${agesWords(alive, gone)}.`);
    if (longShort && long.from < gone) lines.push(`${how} from ${date(long.from)}.`);
  } else if (longShort) {
    lines.push(`${how} from ${date(long.from)}: ${agesWords(alive, long.from)}.`);
    if (gone !== null) lines.push(`Would run out in ${date(gone)} (${agesWords(alive, gone)}) if living longer.`);
  } else {
    lines.push(early
      ? `Funds last to the last death (${date(last.month)}): ${agesWords(alive, last.month)}.`
      : `Funds last to the model end (${date(endMonth)}): ${agesWords(alive, endMonth)}.`);
    // A long shortfall that starts when the money runs out is the same event: say it once.
    const own = !!long && (gone === null || long.from < gone);
    if (own) lines.push(`Would be ${how.toLowerCase()} from ${date(long.from)} if living longer.`);
    if (gone !== null) lines.push(`Would run out in ${date(gone)} (${agesWords(alive, gone)}) if living longer.`);
    else if (early && !own) lines.push(`They also last to the model end (${date(endMonth)}).`);
  }
  // Green whenever funds last to the last death; a later run-out is picked out in the text instead (owner, 26 December 2026).
  const value = out ? `Exhausted ${date(gone)}` : longShort ? `Short from ${date(long.from)}` : 'Funds last';
  return { value, alert: short, good: !short, lines };
}

/** What a death run assumes: who dies first, and both ages and dates of death (spec 4.17). */
function assumes(inputs, id, age, month) {
  const date = (m) => shortMonthName(ymOf(m));
  const s = survivorDeath(inputs, id, month);
  const first = `Results assume ${id === 'you' ? 'you die' : 'spouse dies'} first at age ${yearsWords(age)} (${date(month)}).`;
  const [other, name, verb] = id === 'you' ? ['spouse', 'Spouse', 'dies'] : ['you', 'You', 'die'];
  if (!s) return `${first} ${name} ${verb} at an unknown age: no ONS life expectancy under 30.`;
  if (s.month <= month) return `${first} The age at death entered for ${other} (${yearsWords(s.age)}) is not later, so it is not used.`;
  return `${first} ${name} ${verb} at age ${yearsWords(s.age)} (${date(s.month)}).`;
}

/**
 * One tile for each death run (spec 4.17).
 * @param {Object} deaths analysis/death.js deathRuns output
 */
export function deathTiles(inputs, deaths) {
  return Object.fromEntries(inputs.people.map((p) => {
    const { age, result } = deaths[p.id], label = DEATH_LABEL[p.id];
    let tile;
    if (age === null) tile = { label, value: 'No run', note: 'No ONS life expectancy under 30: enter an age at death on Assumptions', alert: false };
    else if (!result.death.applied) tile = { label, value: 'No effect', note: `${assumes(inputs, p.id, age, monthAtAge(p.dob, age))} The model ends before the first death.`, alert: false };
    else {
      const survivors = inputs.people.filter((x) => x.id !== p.id);
      const s = survivorDeath(inputs, p.id, result.death.month);
      tile = {
        label, note: assumes(inputs, p.id, age, result.death.month),
        ...verdict(survivors, result.markers, s && s.month > result.death.month ? s : null, result.horizon.endMonth, inputs.household.whatIf.shortfallMonths),
      };
    }
    return [`death_${p.id}`, tile];
  }));
}

/**
 * What happens when the funds run out (spec 4.19 item 1): guaranteed income and actual spending (outgoings table and
 * dated items, one-offs included) over the same 12 months, starting with that month, or the months left in the model.
 */
function fundsSentence(monthly, from, basis) {
  const rows = monthly.filter((r) => r.month >= from && r.month < from + 12);
  const total = (types) => rows.reduce((s, r) => s + inBasis(types.reduce((t, k) => t + (r.flows[k] ?? 0), 0), r.priceIndex, basis), 0);
  const income = total(['income.db', 'income.sp', 'income.annuity']);
  const spending = total(['spend.outgoings', 'spend.care', 'spend.dated']);
  const month = monthName(ymOf(from)), n = rows.length;
  const span = n === 12 ? `In the 12 months from ${month}`
    : n === 1 ? `In the 1 month left in the model (${month})` : `In the ${n} months left in the model, from ${month}`;
  return `Savings, ISAs and DC pots run out. ${span}, guaranteed income is ${gbp(income)} and spending, one-offs included, is ${gbp(spending)}.`;
}

/** One-off items paid in the first 12 months from the model start (spec 4.19 item 2). */
function earlyOneOffs(inputs, monthly, basis) {
  const ids = oneOffIdsOf(inputs);
  return monthly.slice(0, 12).reduce((s, r) => s + inBasis(Object.entries(r.refs?.['spend.dated'] ?? {})
    .reduce((t, [id, v]) => t + (ids.has(id) ? v : 0), 0), r.priceIndex, basis), 0);
}

/**
 * The outgoings tile's check (owner, 26 December 2026), over the first 12 months, stopping at the first retirement:
 * red if pay and savings cannot cover spending, or regular spending (outgoings table and annual dated items) is more
 * than income after tax; amber if only the one-offs take spending above it; otherwise green.
 */
function payCheck(inputs, monthly, basis, oneOffIds) {
  const firstRetirement = Math.min(...inputs.people.map((p) => monthAtAge(p.dob, p.work.retireAge)));
  const rows = monthly.slice(0, 12).filter((r) => r.month < firstRetirement);
  const total = (r, types) => types.reduce((t, k) => t + (r.flows[k] ?? 0), 0);
  const sum = (amount) => rows.reduce((s, r) => s + inBasis(amount(r), r.priceIndex, basis), 0);
  // All income (pay, pensions and taxable interest), less tax, NI and the employee pension contribution.
  const income = sum((r) => total(r, ['income.salary', 'income.bonus', 'income.db', 'income.sp', 'income.annuity', 'income.interest']) - total(r, ['tax.income', 'tax.trueup', 'tax.ni', 'contrib.employee']));
  const spending = sum((r) => total(r, ['spend.outgoings', 'spend.residential', 'spend.care', 'spend.dated']));
  const oneOffs = sum((r) => Object.entries(r.refs?.['spend.dated'] ?? {}).reduce((t, [id, v]) => t + (oneOffIds.has(id) ? v : 0), 0));
  const unmet = sum((r) => r.flows.unfunded ?? 0);
  const n = rows.length;
  const span = n === 12 ? 'in the first 12 months'
    : `in the ${n} month${n === 1 ? '' : 's'} before ${inputs.people.length > 1 ? 'the first of you retires' : 'you retire'}`;
  const regular = spending - oneOffs;
  if (unmet >= 1) return { colour: 'alert', text: `Pay and savings do not cover spending ${span}: ${gbp(unmet)} short. ` };
  if (regular - income > 0.5) return { colour: 'alert', text: `Regular spending of ${gbp(regular)} is more than income after tax of ${gbp(income)} ${span}. ` };
  if (oneOffs > 0.5 && spending - income > 0.5) {
    return { colour: 'warn', text: `Savings are needed for one-offs: ${gbp(spending)} spending against ${gbp(income)} income after tax ${span}. ` };
  }
  return { colour: 'good', text: oneOffs > 0.5 ? `Income after tax covers all spending ${span}, one-offs included. ` : '' };
}

/** The ids of the one-off dated items. */
const oneOffIdsOf = (inputs) => new Set(inputs.household.datedItems.filter((it) => it.type === 'oneoff').map((it) => it.id));

/** What a red asset tile says: when the money goes, and what it goes before. */
function runsOutText(inputs, horizon, death, month, long) {
  const last = death ? survivorDeath(inputs, death.person, death.month) : lastDeath(inputs, horizon.startMonth);
  const early = !!last && last.month < horizon.endMonth && (!death || last.month > death.month);
  const before = !early ? 'the model end' : inputs.people.length > 1 ? 'the last death' : 'your death';
  return long
    ? `Short for more than ${monthsWords(inputs.household.whatIf.shortfallMonths)} from ${monthName(ymOf(month))}, before ${before}.`
    : `Funds run out in ${monthName(ymOf(month))}, before ${before}.`;
}

/** How an asset tile says what the house is worth in its total (owner, 26 December 2026). */
const houseWords = (value, basis) => `includes house at ${gbpShort(value)} in ${basis === 'today' ? "today's money" : 'actual values'}`;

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
    const m = markers.fundsExhausted, ages = agesAt(people, m);
    const lead = leadAt(m);
    const others = (death && m >= death.month ? [] : people.filter((p) => p.id !== lead.id)).map((p) => `${LABEL[p.id]} will be ${ageWords(ages[p.id])}`);
    const endOthers = survivors.map((p) => `${LABEL[p.id]} ${be(p.id)} ${ageWords(endAges[p.id])}`);
    const sentence = fundsSentence(monthly, m, basis);
    out.exhausted = {
      month: m, sentence, title: `Funds exhausted at age ${ageWords(ages[lead.id])} (${monthName(ymOf(m))})`,
      text: [
        death && m >= death.month ? `That is the survivor, ${LABEL[lead.id]}.` : people.length > 1 ? `That is the younger person, ${LABEL[lead.id]}. ${others.join('. ')}.` : '',
        `At the model end date (${monthName(endYm)}) ${endOthers.join(' and ')}.`,
        sentence,
      ].filter(Boolean).join(' '),
    };
  } else if (markers.longShortfall) {
    const { from } = markers.longShortfall;
    const allowedWords = monthsWords(inputs.household.whatIf.shortfallMonths);
    out.exhausted = null;
    out.lasts = {
      title: `Short for more than ${allowedWords} from ${monthName(ymOf(from))}`,
      text: `Spending cannot be paid in full for more than ${allowedWords} in a row, although savings, ISAs and DC pots do not run out before the end date (${monthName(endYm)}).`,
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
  const yrs = ageInMonth(younger.dob, horizon.startMonth).years;
  const band = decadeKey(yrs);
  const oneOffs = earlyOneOffs(inputs, monthly, basis);
  // Red asset tiles when the funds run out by the last projected death of this run (owner, 26 December 2026).
  const gone = markers.fundsExhausted;
  const assetLimit = fundsLimit(inputs, horizon.startMonth, horizon.endMonth, death);
  out.runsOut = failsBy(markers, assetLimit)
    ? runsOutText(inputs, horizon, death, failureMonth(markers, assetLimit), !(gone !== null && gone <= assetLimit)) : null;
  const check = payCheck(inputs, monthly, basis, oneOffIdsOf(inputs));
  out.tiles = {
    // The overall position: on screen it is the first scenario tile (spec 7.2a).
    exhausted: {
      label: people.length > 1 ? 'Both alive' : 'Overall position',
      note: people.length > 1 ? 'Results assume both alive.' : 'Results assume you are alive.',
      ...verdict(people, markers, death ? null : lastDeath(inputs, horizon.startMonth), horizon.endMonth, inputs.household.whatIf.shortfallMonths),
    },
    assets: assets ? {
      label: 'Total assets at retirement', value: gbpShort(assets.amount), alert: !!out.runsOut, good: !out.runsOut,
      note: (out.runsOut ? `${out.runsOut} ` : '') + (people.length > 1
        ? `When the last working person retires (${LABEL[assets.who]}, ${shortMonthName(ymOf(assets.month))})`
        : `At retirement (${shortMonthName(ymOf(assets.month))})`) + (assets.house > 0.5 ? `, ${houseWords(assets.house, basis)}` : ''),
    } : { label: 'Total assets at retirement', value: 'After the end date', note: '' },
    outgoings: {
      label: 'Annual outgoings now', value: gbp(inBasis((first.flows['spend.outgoings'] ?? 0) * 12, first.priceIndex, basis)),
      alert: check.colour === 'alert', warn: check.colour === 'warn', good: check.colour === 'good',
      note: `${check.text}${basis === 'today' ? "Today's money" : 'Actual values'}, ${band} column${people.length > 1 ? ` (${LABEL[younger.id]}'s age)` : ''}${oneOffs > 0.5 ? `. Leaves out ${gbp(oneOffs)} of one-off items in the first 12 months` : ''}`,
    },
  };

  // Cash reserve (spec 4.16): always a tile under the graph, green if kept and red if breached.
  const reserve = inputs.household.reserve;
  const size = reserve.mode === 'months' ? `${reserve.months} months of outgoings` : `${gbp(reserve.amount)} (today's money)`;
  const breachMonths = result.reserveBreachMonths, breach = markers.reserveBreach;
  // Judged at the last projected death, like the scenario tiles.
  const limit = fundsLimit(inputs, horizon.startMonth, horizon.endMonth, death);
  const inAll = `${breachMonths} month${breachMonths === 1 ? '' : 's'} in all to the model end`;
  out.tiles = {
    reserve: reserve.mode === 'off'
      ? { label: 'Cash reserve', value: 'Off', note: 'No cash reserve is set' }
      : breach !== null && breach <= limit
        ? { label: 'Cash reserve', value: 'Breached', alert: true, note: `${size}: breached from ${monthName(ymOf(breach))}, ${inAll}.` }
        : { label: 'Cash reserve', value: 'Not breached', good: true,
          note: `${size}: kept to ${limit < horizon.endMonth ? 'the last death' : 'the model end'} (${monthName(ymOf(limit))}).${breach === null ? '' : ` Would be breached from ${monthName(ymOf(breach))} if living longer, ${inAll}.`}` },
    ...out.tiles,
  };

  // Notes.
  const notes = [];
  if (markers.cashGap !== null) {
    notes.push({ kind: 'cashGap', text: `Cash gap from ${monthName(ymOf(markers.cashGap))} to ${monthName(ymOf(runEnd(monthly, markers.cashGap)))} while pensions or house equity are locked.` });
  }
  const cancelled = result.events.downsizeCancelled;
  if (cancelled !== null) {
    notes.push({ kind: 'downsizeCancelled', text: `No downsize: a move to a retirement home in ${monthName(ymOf(cancelled))} came first, so the planned downsize is cancelled.` });
  }
  out.notes = notes;

  // What-if extras (spec 4.15): facts under the notes, and the goal-seek tiles.
  const youngerAge = (m) => ageWords(agesAt(people, m)[younger.id]);
  const who = people.length > 1 ? ` (${LABEL[younger.id]}'s age)` : '';
  const facts = [];
  // Range and market fall are judged at the last projected death, like the tiles (spec 4.19 item 8).
  const lastOne = lastDeath(inputs, horizon.startMonth);
  const limitName = lastOne && lastOne.month < horizon.endMonth ? 'the last death' : 'the end date';
  const isShort = (o) => o.fundsExhausted !== null && o.fundsExhausted <= limit;
  const allowed = monthsWords(inputs.household.whatIf.shortfallMonths);
  // A long shortfall that starts when the money runs out is the same event, so only an earlier one changes the wording.
  const ownLong = (o) => !!o.longShortfall && (o.fundsExhausted === null || o.longShortfall.from < o.fundsExhausted);
  const outcomeText = (o) => {
    const at = (m) => `age ${youngerAge(m)}${who} (${monthName(ymOf(m))})`;
    if (isShort(o)) return `funds are exhausted at ${at(o.fundsExhausted)}`;
    if (failsBy(o, limit)) return `there is a shortfall of more than ${allowed} from ${at(o.longShortfall.from)}`;
    const later = o.fundsExhausted !== null ? `run out at ${at(o.fundsExhausted)}`
      : o.longShortfall ? `be short for more than ${allowed} from ${at(o.longShortfall.from)}` : null;
    return `funds last to ${limitName}${later ? ` (they would ${later} if living longer)` : ''}`;
  };
  if (analysis.band && (ownLong(analysis.band.pessimistic) || ownLong(analysis.band.optimistic))) {
    const { pessimistic: pe, optimistic: op } = analysis.band;
    facts.push({ label: 'Scenario range', text: `Pessimistic: ${outcomeText(pe)}. Optimistic: ${outcomeText(op)}.` });
  } else if (analysis.band) {
    const { pessimistic: pe, optimistic: op } = analysis.band;
    const later = [['pessimistic', pe], ['optimistic', op]].filter(([, o]) => !isShort(o) && o.fundsExhausted !== null)
      .map(([name, o]) => `at age ${youngerAge(o.fundsExhausted)} in the ${name} scenario`);
    const one = isShort(pe) ? [pe, 'pessimistic', 'optimistic'] : [op, 'optimistic', 'pessimistic'];
    const main = !isShort(pe) && !isShort(op)
      ? `Funds last to ${limitName} in both the pessimistic and optimistic scenarios.`
      : isShort(pe) && isShort(op)
        ? `Funds exhausted between age ${youngerAge(pe.fundsExhausted)} and ${youngerAge(op.fundsExhausted)}${who} across the pessimistic and optimistic scenarios.`
        : `Funds exhausted at age ${youngerAge(one[0].fundsExhausted)}${who} in the ${one[1]} scenario; they last to ${limitName} in the ${one[2]} scenario.`;
    facts.push({ label: 'Scenario range', text: later.length ? `${main} If living longer, funds would run out ${later.join(' and ')}${who}.` : main });
  }
  if (analysis.marketFall) {
    const mf = analysis.marketFall, pct = `${Math.round(mf.fall * 1000) / 10}%`;
    const when = mf.fundsExhausted === null ? '' : `at age ${youngerAge(mf.fundsExhausted)}${who} (${monthName(ymOf(mf.fundsExhausted))})`;
    const lead = `After a ${pct} fall in DC pots and stocks-and-shares ISAs at retirement,`;
    facts.push({ label: 'Market fall at retirement', text: ownLong(mf) ? `${lead} ${outcomeText(mf)}.` : isShort(mf)
      ? `${lead} funds are exhausted ${when}.`
      : `${lead} funds still last to ${limitName}.${when ? ` Would run out ${when} if living longer.` : ''}` });
  }
  // Move date and late sale (spec 4.20): judged like the scenario tiles, long shortfalls included.
  if (analysis.moveDate) {
    const { years, earlier, later } = analysis.moveDate;
    const one = (name, o) => `${years} years ${name} (care at home from ${o.ages.careAge}, move at ${o.ages.moveAge}, nursing care from ${o.ages.nursingAge}): ${outcomeText(o)}.`;
    facts.push({ label: 'Care and move dates', text: `${one('earlier', earlier)} ${one('later', later)}` });
  }
  if (analysis.sale) {
    const sale = analysis.sale, share = `${Math.round(sale.priceShare * 1000) / 10}%`;
    const terms = `${monthsWords(sale.months)} after the house empties, at ${share} of its projected value`;
    facts.push({ label: 'Late, lower house sale', text: sale.events.sale
      ? `Sold ${terms} (${monthName(ymOf(sale.events.sale.month))}): ${outcomeText(sale)}.`
      : `With a sale ${terms}, there is no sale before the model ends: ${outcomeText(sale)}.` });
  }
  if (analysis.survival) {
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
      ? { label: 'Sustainable spending', value: gbp(amountNow * sp.multiplier), note: `${Math.round(sp.multiplier * 1000) / 10}% of the outgoings table (${basis === 'today' ? "today's money" : 'actual values'}, ${band} column) a year, lasting to the last death` }
      : sp.status === 'above'
        ? { label: 'Sustainable spending', value: `More than ${gbp(amountNow * sp.cap)}`, note: `Funds last even at ${sp.cap * 100}% of the outgoings table` }
        : { label: 'Sustainable spending', value: 'Not possible', note: `Even with no spending from the outgoings table, funds run out or are short for more than ${allowed}`, alert: true };
  }
  if (analysis.retirement) {
    for (const p of people) {
      const r = analysis.retirement[p.id];
      if (!r) continue;
      const label = `Earliest retirement${people.length > 1 ? `: ${LABEL[p.id]}` : ''}`;
      out.tiles[`retire_${p.id}`] = r.status === 'none'
        ? { label, value: 'Not workable', note: `Even retiring at the end date, funds run out or are short for more than ${allowed} before the last death`, alert: true }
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

/**
 * The inheritance tax tile and breakdown for the viewed run (spec 4.18).
 * @param {Object} inputs resolved inputs
 * @param {Object} iht analysis/iht.js result for the run
 * @param {'both'|'you'|'spouse'} runId
 */
export function ihtView(inputs, iht, runId, basis, runsOut = null) {
  // The tile shows the estate at the last death; the tax on it is in the note (spec 4.18, 7.2a).
  const label = 'Total assets at last death';
  const couple = inputs.people.length > 1;
  if (iht.status === 'noAge') {
    const note = 'No ONS life expectancy under 30: enter a projected age at death on Assumptions';
    return { tile: { label, value: 'No figure', note }, rows: null, notes: [] };
  }
  if (iht.status === 'earlier') {
    const note = `The age at death entered for ${iht.who === 'you' ? 'you' : 'your spouse'} is not after the first death in this run`;
    return { tile: { label, value: 'No figure', note }, rows: null, notes: [] };
  }
  const v = (n) => inBasis(n, iht.priceIndex, basis);
  const l = iht.lines;
  const when = monthName(ymOf(iht.month));
  const whose = iht.who === 'you' ? 'your' : couple ? "your spouse's" : 'your';
  const at = iht.capped ? `at the model end date (${when}, age ${iht.age})` : `at age ${iht.age} (${when})`;
  const occasion = `On ${whose} death ${at}${couple ? ', the last of you' : ''}`;
  const tile = { label: `${label} (${LABEL[iht.who]})`, value: gbpShort(v(l.estate)), alert: !!runsOut, good: !runsOut,
    note: `${runsOut ? `${runsOut} ` : ''}Inheritance tax ${gbp(v(l.tax))}, leaving ${gbp(v(l.estate - l.tax))}. ${occasion}${v(l.home) > 0.5 ? `, ${houseWords(v(l.home), basis)}` : ''}${l.mortgage > 0.5 ? ` less a ${gbpShort(v(l.mortgage))} lifetime mortgage` : ''}` };
  const rows = [
    ['Savings and ISAs', v(l.savings)],
    ['Pension pots', v(l.pensions)],
    ['Home', v(l.home)],
    l.mortgage > 0.5 ? ['Less lifetime mortgage', -v(l.mortgage)] : null,
    ['Other assets', v(l.other)],
    ['Estate', v(l.estate), 'total'],
    ['Less tax-free allowance (nil-rate band)', -v(Math.min(l.nilRate, l.estate))],
    ['Less home allowance (residence nil-rate band)', -v(l.residence)],
    ['Taxable estate', v(l.taxable), 'total'],
    [`Inheritance tax at ${Math.round(iht.rate * 100)}%`, v(l.tax), 'total'],
    ['Left after tax', v(l.estate - l.tax), 'total'],
  ].filter(Boolean).map(([name, amount, kind]) => ({ name, amount, total: kind === 'total' }));
  const notes = [`${basis === 'today' ? "Today's money" : 'Actual values'}. Tax is only reported: it does not change any other result.`];
  if (couple) notes.push('Nothing is due on the first death: everything passes to the surviving spouse.');
  if (couple && runId === 'both') notes.push('This view uses the both-alive figures, so spending and pensions ignore the first death. The You die first and Spouse dies first views allow for it.');
  if (!iht.pensionsIncluded) notes.push('Pension pots are not counted: this death is before 6 April 2027.');
  if (l.gifts > 0.5) notes.push(`Gifts in the 7 years before death use ${gbp(v(l.gifts))} of the tax-free allowance. Tax on the gifts themselves is not calculated.`);
  if (iht.heirsIncomeTax) notes.push('Death at 75 or over: heirs also pay income tax when they draw an inherited pension. This is not included.');
  notes.push('No gifts to charity or funeral costs are allowed for.');
  return { tile, when: occasion, rows, notes };
}
