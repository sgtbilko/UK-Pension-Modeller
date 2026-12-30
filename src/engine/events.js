// src/engine/events.js — event handlers (architecture 4). Version 0.7, 28 December 2026 (stage 21: move to the retirement home; house events are in release.js). Earlier: v0.6, 21 December 2026 (stage 16: death, joint-life annuity). Earlier: v0.5 (stage 6).
// Each handler is { name, due(person, state, ctx), apply(person, state, ctx) → Posting[] }.
// `person` is the person's inputs.
import { downsizePending } from './release.js';
import { ageInMonth, monthAtAge } from '../core/clock.js';
import { CASH_ACCOUNT } from '../model/accounts.js';
import { dcAccessMonth, lumpSum } from '../rules/dc.js';
import { routeHousehold, routeSurplus } from '../strategy/routing.js';
import { aprilRef } from '../core/indices.js';
import { living } from './death.js';
import { annuityAnnual } from '../rules/annuity.js';

const retirement = {
  name: 'retirement',
  due: (p, state) => !state.persons[p.id].status.retired && state.month >= monthAtAge(p.dob, p.work.retireAge),
  apply: (p, state) => { state.persons[p.id].status.retired = true; return []; },
};

/** At access (or in the first month if already past it) the lump sum is paid and routed (spec 4.6). */
const dcAccess = {
  name: 'dcAccess',
  due: (p, state) => !state.persons[p.id].status.dcAccessed && state.month >= dcAccessMonth(p),
  apply(p, state, ctx) {
    const s = state.persons[p.id];
    s.status.dcAccessed = true;
    const from = `${p.id}:dc`;
    const pot = state.ledger.balance(from);
    if (pot <= 1e-6) return [];
    const annuity = p.dc.method === 'annuity';
    // The lump sum is mandatory with an annuity (spec 4.6).
    const wantsLump = annuity || p.dc.takeLumpSum;
    const amount = wantsLump ? lumpSum(pot, p.allowances.lumpSum, s.lifetime.lumpSumUsed) : 0;
    const postings = [];
    if (amount > 1e-6) {
      s.lifetime.lumpSumUsed += amount;
      const split = routeHousehold(amount, living(state, ctx.inputs.people), (id) => state.persons[id].ytd);
      const routed = Object.entries(split).flatMap(([id, parts]) => Object.entries(parts)
        .filter(([, v]) => v > 1e-6)
        .map(([type, v]) => ({ from: CASH_ACCOUNT, to: `${id}:${type}`, amount: v, type: 'route.surplus', owner: id })));
      postings.push({ from, to: CASH_ACCOUNT, amount, type: 'dc.lumpSum', owner: p.id }, ...routed);
    }
    if (annuity) {
      // The rest of the pot buys the annuity; ages above 75 use the age-75 rate (spec 4.7, 5.3).
      const bought = pot - Math.max(0, amount);
      if (bought > 1e-6) {
        const age = ageInMonth(p.dob, state.month).totalMonths;
        // Joint life only while there is a living spouse to protect (spec 4.17).
        const life = p.dc.annuityLife === 'joint' && living(state, ctx.inputs.people).length > 1 ? 'joint' : 'single';
        s.status.annuity = { amount: annuityAnnual(bought, age, p.dc.annuityType, ctx.tables.annuity, life), refMonth: state.month, joint: life === 'joint' };
        postings.push({ from, to: 'ext:costs', amount: bought, type: 'dc.annuityPurchase', owner: p.id });
      }
    }
    return postings;
  },
};

/** The move to the retirement home (spec 4.20): status only. */
const moveOut = {
  name: 'moveOut',
  due: (p, state, ctx) => !!ctx.care && !state.persons[p.id].status.moved && state.month >= ctx.care[p.id].move,
  apply: (p, state, ctx) => {
    // A move that comes before the downsize cancels it (spec 4.20); Results says so.
    if (downsizePending(state, ctx)) state.household.events.downsizeCancelled ??= state.month;
    state.persons[p.id].status.moved = true;
    return [];
  },
};

/** DB and State Pension start: status only. The payments are made by the income phase. */
const dbStart = {
  name: 'dbStart',
  due: (p, state, ctx) => !state.persons[p.id].status.dbStarted && state.month >= ctx.pensions[p.id].dbStart,
  apply: (p, state, ctx) => {
    const s = state.persons[p.id];
    s.status.dbStarted = true;
    s.refs.db = ctx.pensions[p.id].dbStart;
    return [];
  },
};

const statePensionStart = {
  name: 'statePensionStart',
  due: (p, state, ctx) => !state.persons[p.id].status.spStarted && state.month >= ctx.pensions[p.id].spStart,
  apply: (p, state) => { state.persons[p.id].status.spStarted = true; return []; },
};

/**
 * The death (spec 4.17), at the start of the month, before the other events. Savings and ISAs pass to the
 * survivor. The DC pot stays in its account, marked as inherited by the status. A death before retirement
 * pays the death-in-service sum into the survivor's ISAs, then taxable savings.
 * @returns {Object[]} postings
 */
export function deathEvent(state, ctx) {
  const d = ctx.death;
  if (!d || state.month !== d.month) return [];
  const p = ctx.inputs.people.find((q) => q.id === d.person);
  const to = d.survivor;
  const postings = [];
  state.persons[p.id].status.dead = true;
  for (const type of ['taxable', 'cashIsa', 'sharesIsa']) {
    const amount = state.ledger.balance(`${p.id}:${type}`);
    if (amount > 1e-6) postings.push({ from: `${p.id}:${type}`, to: `${to}:${type}`, amount, type: 'death.transfer', owner: to });
  }
  if (state.month < monthAtAge(p.dob, p.work.retireAge)) {
    const salary = p.work.salary * ctx.index.earnings.at(aprilRef(state.month, ctx.horizon.startMonth));
    const sum = salary * p.death.serviceMultiple;
    if (sum > 1e-6) {
      const survivor = ctx.inputs.people.find((q) => q.id === to);
      // The transfers above do not use the survivor's allowance (inherited ISA allowance).
      const split = routeSurplus(sum, survivor.allowances, state.persons[to].ytd);
      postings.push({ from: 'ext:income', to: CASH_ACCOUNT, amount: sum, type: 'death.inService', owner: to });
      for (const [type, amount] of Object.entries(split)) {
        if (amount > 1e-6) postings.push({ from: CASH_ACCOUNT, to: `${to}:${type}`, amount, type: 'route.surplus', owner: to });
      }
    }
  }
  return postings;
}

export const EVENT_HANDLERS = [retirement, dcAccess, dbStart, statePensionStart, moveOut];
