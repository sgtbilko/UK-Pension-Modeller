// src/engine/events.js — event handlers (architecture 4). Version 0.5, 15 December 2026 (stage 6: annuity purchase, age-triggered sale).
// Each handler is { name, due(person, state, ctx), apply(person, state, ctx) → Posting[] }.
// `person` is the person's inputs.
import { ageInMonth, monthAtAge } from '../core/clock.js';
import { CASH_ACCOUNT } from '../model/accounts.js';
import { dcAccessMonth, lumpSum } from '../rules/dc.js';
import { routeSurplus } from '../strategy/routing.js';
import { annuityAnnual } from '../rules/annuity.js';
import { doRelease, saleAgeReached, saleStillPossible } from './release.js';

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
    // The lump sum is mandatory with an annuity (spec 4.6), unless tax-free cash was already taken (owner, stage 6).
    const wantsLump = (annuity || p.dc.takeLumpSum) && !p.dc.lumpSumTaken;
    const amount = wantsLump ? lumpSum(pot, p.allowances.lumpSum, s.lifetime.lumpSumUsed) : 0;
    const postings = [];
    if (amount > 1e-6) {
      s.lifetime.lumpSumUsed += amount;
      if (ctx.inputs.people.length > 1) throw new Error('Surplus routing for two people is built in stage 7');
      const routed = Object.entries(routeSurplus(amount, p.allowances, s.ytd))
        .filter(([, v]) => v > 1e-6)
        .map(([type, v]) => ({ from: CASH_ACCOUNT, to: `${p.id}:${type}`, amount: v, type: 'route.surplus', owner: p.id }));
      postings.push({ from, to: CASH_ACCOUNT, amount, type: 'dc.lumpSum', owner: p.id }, ...routed);
    }
    if (annuity) {
      // The rest of the pot buys the annuity; ages above 75 use the age-75 rate (spec 4.7, 5.3).
      const bought = pot - Math.max(0, amount);
      if (bought > 1e-6) {
        const age = ageInMonth(p.dob, state.month).totalMonths;
        s.status.annuity = { amount: annuityAnnual(bought, age, p.dc.annuityType, ctx.tables.annuity), refMonth: state.month };
        postings.push({ from, to: 'ext:costs', amount: bought, type: 'dc.annuityPurchase', owner: p.id });
      }
    }
    return postings;
  },
};

/** Age-triggered downsize or full sale, once, for the household (the younger person's age, never before 55). */
const equitySale = {
  name: 'equitySale',
  due: (p, state, ctx) => p.id === ctx.inputs.people[0].id && ctx.inputs.household.equityRelease.trigger === 'age'
    && saleStillPossible(state, ctx) && saleAgeReached(state, ctx),
  apply: (p, state, ctx) => doRelease(state, ctx).postings,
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

export const EVENT_HANDLERS = [retirement, dcAccess, dbStart, statePensionStart, equitySale];
