// src/engine/care.js — the home and care plan: who is where, what care costs, and the shares of the outgoings
// table still spent after a move (spec 4.20). Version 0.2, 30 December 2026 (stage 25: survivor's own ages when moving together). Earlier: v0.1, 28 December 2026 (stage 21).
import { monthAtAge, monthIndex } from '../core/clock.js';
import { living } from './death.js';

const born = (p) => monthIndex(p.dob.y, p.dob.m) * 100 + p.dob.d;

/**
 * The months each person's care, move and nursing care start. Null with the plan off.
 * Moving together, all three are on the younger person's birthdays. After a death the survivor's own ages apply to
 * anything not yet started, at once if already reached (owner, 30 December 2026: a younger carer's death).
 * @param {{survivor:string, month:number}|null} [death]
 */
export function carePlan(inputs, death = null) {
  const c = inputs.household.care;
  if (!c.enabled) return null;
  const younger = inputs.people.reduce((a, b) => (born(b) > born(a) ? b : a));
  const months = (who) => ({ care: monthAtAge(who.dob, c.careAge), move: monthAtAge(who.dob, c.moveAge), nursing: monthAtAge(who.dob, c.nursingAge) });
  return Object.fromEntries(inputs.people.map((p) => {
    if (c.move !== 'together') return [p.id, months(p)];
    const shared = months(younger);
    if (death?.survivor !== p.id) return [p.id, shared];
    const own = months(p);
    return [p.id, Object.fromEntries(Object.entries(shared).map(([k, m]) => [k, m < death.month ? m : Math.max(own[k], death.month)]))];
  }));
}

/** Living people who have not moved to the retirement home. */
export const atHome = (state, ctx) => living(state, ctx.inputs.people).filter((p) => !state.persons[p.id].status.moved);

/** Has anyone moved (whether or not they are still alive)? */
export const anyMoved = (state, ctx) => ctx.inputs.people.some((p) => state.persons[p.id].status.moved);

/** Nobody lives in the house because of a move: it is waiting to be sold. */
export const houseEmpty = (state, ctx) => !state.household.sold && ctx.inputs.household.house.value > 0
  && anyMoved(state, ctx) && atHome(state, ctx).length === 0;

/** `n` people in one setting: the first costs `one`, each further person `one × second`. */
const together = (n, one, second) => (n > 0 ? one * (1 + (n - 1) * second) : 0);

/**
 * This month's care costs in actual money. Retirement home and nursing costs include care.
 * @returns {{home:number, retirementHome:number, nursing:number}}
 */
export function careCosts(state, ctx) {
  const c = ctx.inputs.household.care;
  if (!ctx.care) return { home: 0, retirementHome: 0, nursing: 0 };
  const m = state.month;
  const count = { home: 0, retirementHome: 0, nursing: 0 };
  for (const p of living(state, ctx.inputs.people)) {
    const x = ctx.care[p.id];
    if (state.persons[p.id].status.moved) count[m >= x.nursing ? 'nursing' : 'retirementHome'] += 1;
    else if (m >= x.care) count.home += 1;
  }
  // Prices plus the growth above inflation, from the model start.
  const up = ctx.index.price.at(m) * Math.pow(1 + c.growth, (m - ctx.horizon.startMonth) / 12) / 12;
  const mixed = count.nursing > 0 && count.retirementHome > 0;
  return {
    home: together(count.home, c.homeCare, c.homeCareSecond) * up,
    // With one at the nursing rate and one not, the second pays only their second-person percentage.
    retirementHome: (mixed ? count.retirementHome * c.retirementHome * c.retirementHomeSecond
      : together(count.retirementHome, c.retirementHome, c.retirementHomeSecond)) * up,
    nursing: together(count.nursing, c.nursing, c.nursingSecond) * up,
  };
}

/** Share of each outgoings line still spent because of moves (1 with nobody moved). */
export function moveShare(state, ctx, category) {
  const alive = living(state, ctx.inputs.people);
  const away = alive.length - atHome(state, ctx).length;
  if (away === 0) return 1;
  return ctx.inputs.household.care[away === alive.length ? 'allMoved' : 'oneMoved'][category];
}
