// src/engine/release.js — equity release helpers for the events and cash pool phases (spec 4.10).
// Version 0.1, 15 December 2026 (stage 6). v0.2, 21 December 2026 (stage 16: ages and LTV table follow the living).
// The sums are in rules/equityRelease.js; this applies them to the state.
import { ageInMonth } from '../core/clock.js';
import { facilityRoom, maxLtv, downsize, fullSale } from '../rules/equityRelease.js';

import { living } from './death.js';

const EPS = 1e-6;
const HOUSE = 'household:house';
const LTM = 'household:ltm';
export const MIN_RELEASE_AGE = 55; // no release of any kind before the younger person is 55 (owner)

/** The younger person's age in whole years in a month. */
export const youngestYears = (people, month) => Math.min(...people.map((p) => ageInMonth(p.dob, month).years));

/** How much more the lifetime mortgage facility may lend now: principal ≤ max LTV for the younger person's age × house value. */
export function facilityRoomNow(state, ctx) {
  const { equityRelease: er } = ctx.inputs.household;
  const people = living(state, ctx.inputs.people);
  if (!er.enabled || er.mode !== 'ltm') return 0;
  const age = youngestYears(people, state.month);
  if (age < MIN_RELEASE_AGE || (er.trigger === 'age' && age < er.triggerAge)) return 0;
  const ltv = maxLtv(age, people.length > 1, ctx.tables.ltv); // joint table with the spouse on (owner)
  return facilityRoom(state.household.facility?.principal ?? 0, state.ledger.balance(HOUSE), ltv);
}

/** Can a downsize or full sale still happen (or is it only waiting for the age)? */
export const saleStillPossible = (state, ctx) => {
  const { equityRelease: er, house } = ctx.inputs.household;
  return er.enabled && er.mode !== 'ltm' && house.value > 0 && !state.household.downsized && !state.household.sold;
};

/** Age trigger reached for a downsize or full sale (no earlier than 55). */
export const saleAgeReached = (state, ctx) => {
  const { equityRelease: er } = ctx.inputs.household;
  const age = youngestYears(living(state, ctx.inputs.people), state.month);
  return age >= MIN_RELEASE_AGE && (er.trigger === 'auto' || age >= er.triggerAge);
};

/**
 * Does the downsize or full sale this month and returns its postings and the net cash it adds.
 * Proceeds go to the household cash pool, where the cash pool phase routes them as a surplus (spec 4.8, 4.13).
 * Stamp Duty bands move with prices after 2030/31 (owner): `indexFactor` is set on rules for those years.
 * @returns {{postings:Object[], released:number}}
 */
export function doRelease(state, ctx) {
  const { equityRelease: er } = ctx.inputs.household;
  const m = state.month;
  const value = state.ledger.balance(HOUSE);
  const priceIndex = ctx.index.price.at(m);
  const costs = er.movingCosts;
  const post = (from, to, amount, type) => ({ from, to, amount, type, owner: 'household' });
  let moved, moving, released;

  if (er.mode === 'downsize') {
    const bands = ctx.tables.sdlt.byEffectiveFrom.at(-1).bands;
    const d = downsize({ houseValue: value, pct: er.downsizePct, costs, priceIndex, bands,
      indexFactor: ctx.rules(state.taxYear).indexFactor ?? 1 });
    moved = value - d.newValue; moving = d.costs; released = d.released;
    state.household.downsized = true;
  } else {
    const s = fullSale({ houseValue: value, costs, priceIndex });
    moved = value; moving = s.costs; released = s.released;
    state.household.sold = true;
  }
  const postings = [];
  if (moved > EPS) postings.push(post(HOUSE, 'household:cash', moved, 'property.release'));
  if (moving > EPS) postings.push(post('household:cash', 'ext:costs', moving, 'property.costs'));
  return { postings, released };
}

export { LTM };
