// src/engine/release.js — downsize, lifetime mortgage and sale: when each may happen, and applying it to the
// state (spec 4.10, 4.20). Version 0.3, 28 December 2026 (stage 21: separate downsize and mortgage, fixed mortgage
// limit, sale after the move; the chosen full sale is removed). Earlier: v0.2 (stage 16). The sums are in rules/equityRelease.js.
import { ageInMonth } from '../core/clock.js';
import { facilityRoom, maxLtv, downsize, fullSale } from '../rules/equityRelease.js';
import { living } from './death.js';
import { atHome, anyMoved, houseEmpty } from './care.js';

const EPS = 1e-6;
const HOUSE = 'household:house';
const LTM = 'household:ltm';
export const MIN_RELEASE_AGE = 55; // no downsize or mortgage before the younger person is 55 (owner)

/** The younger person's age in whole years in a month. */
export const youngestYears = (people, month) => Math.min(...people.map((p) => ageInMonth(p.dob, month).years));

const ageNow = (state, ctx) => youngestYears(living(state, ctx.inputs.people), state.month);
const reached = (age, trigger, at) => age >= MIN_RELEASE_AGE && (trigger === 'auto' || age >= at);

/** Is a downsize still to come? A move that comes first cancels it. */
export const downsizePending = (state, ctx) => {
  const { equityRelease: er, house } = ctx.inputs.household;
  return er.downsize && house.value > 0 && !state.household.downsized && !state.household.sold && !anyMoved(state, ctx);
};

export const downsizeAgeReached = (state, ctx) => {
  const er = ctx.inputs.household.equityRelease;
  return reached(ageNow(state, ctx), er.downsizeTrigger, er.downsizeAge);
};

/** A mortgage can be held and drawn: someone lives at home and any downsize has happened. */
const mortgageAvailable = (state, ctx) => {
  const { equityRelease: er, house } = ctx.inputs.household;
  return er.lifetimeMortgage && house.value > 0 && !state.household.sold && !downsizePending(state, ctx) && atHome(state, ctx).length > 0;
};

const mortgageAgeReached = (state, ctx) => {
  const er = ctx.inputs.household.equityRelease;
  return reached(ageNow(state, ctx), er.ltmTrigger, er.ltmAge);
};

/** The limit if taken out now: the LTV for the age times the house value (joint table with two living). */
const limitNow = (state, ctx, houseValue) =>
  houseValue * maxLtv(ageNow(state, ctx), living(state, ctx.inputs.people).length > 1, ctx.tables.ltv);

/** Takes the mortgage out: the limit is fixed in cash from here (spec 4.20). */
export function openFacility(state, ctx, houseValue = state.ledger.balance(HOUSE)) {
  state.household.events.mortgage ??= state.month;
  return (state.household.facility ??= { open: true, limit: limitNow(state, ctx, houseValue), principal: 0, balance: 0 });
}

/** Takes the mortgage out once its set age is reached and nothing stands in the way. */
export function openDueMortgage(state, ctx, houseValue) {
  if (ctx.inputs.household.equityRelease.ltmTrigger === 'age' && mortgageAvailable(state, ctx) && mortgageAgeReached(state, ctx)) {
    openFacility(state, ctx, houseValue);
  }
}

/**
 * How much more the lifetime mortgage may lend now. With the automatic trigger it is taken out at the first draw;
 * with an age trigger it is taken out at that age (owner's skipped question, stage 21 reading).
 */
export function facilityRoomNow(state, ctx, houseValue = state.ledger.balance(HOUSE)) {
  if (!mortgageAvailable(state, ctx)) return 0;
  const f = state.household.facility;
  if (f) return facilityRoom(f.principal, f.limit, 1);
  if (ctx.inputs.household.equityRelease.ltmTrigger !== 'auto' || !mortgageAgeReached(state, ctx)) return 0;
  return limitNow(state, ctx, houseValue);
}

const post = (from, to, amount, type) => ({ from, to, amount, type, owner: 'household' });

/**
 * Downsizes this month. Proceeds go to the household cash pool, where they are routed as a surplus (spec 4.8, 4.13).
 * Stamp Duty bands move with prices after 2030/31 (owner).
 * @returns {{postings:Object[], released:number, newValue:number}}
 */
export function doDownsize(state, ctx) {
  const { equityRelease: er } = ctx.inputs.household;
  const value = state.ledger.balance(HOUSE);
  const bands = ctx.tables.sdlt.byEffectiveFrom.at(-1).bands;
  const d = downsize({ houseValue: value, pct: er.downsizePct, costs: er.movingCosts, priceIndex: ctx.index.price.at(state.month),
    bands, indexFactor: ctx.rules(state.taxYear).indexFactor ?? 1 });
  state.household.downsized = true;
  state.household.events.downsize = state.month;
  const postings = [];
  if (value - d.newValue > EPS) postings.push(post(HOUSE, 'household:cash', value - d.newValue, 'property.release'));
  if (d.costs > EPS) postings.push(post('household:cash', 'ext:costs', d.costs, 'property.costs'));
  return { postings, released: d.released, newValue: d.newValue };
}

/**
 * Sells the house: selling costs, then the mortgage with its interest, then cash. Nothing more than the net
 * proceeds is ever repaid (no-negative-equity guarantee).
 */
function sell(state, ctx) {
  const { equityRelease: er } = ctx.inputs.household;
  const projected = state.ledger.balance(HOUSE);
  const value = projected * (ctx.overlays.salePrice ?? 1); // the late-sale what-if sells below the projected value
  const s = fullSale({ houseValue: value, costs: er.movingCosts, priceIndex: ctx.index.price.at(state.month) });
  const debt = Math.max(0, -state.ledger.balance(LTM));
  const repaid = Math.min(debt, Math.max(0, value - s.costs));
  state.household.sold = true;
  const postings = [];
  state.household.events.sale = { month: state.month, price: value, costs: s.costs, repaid, cash: value - s.costs - repaid };
  if (projected - value > EPS) postings.push(post(HOUSE, 'ext:growth', projected - value, 'growth'));
  if (value > EPS) postings.push(post(HOUSE, 'household:cash', value, 'property.release'));
  if (s.costs > EPS) postings.push(post('household:cash', 'ext:costs', s.costs, 'property.costs'));
  if (repaid > EPS) postings.push(post('household:cash', LTM, repaid, 'ltm.repay'));
  if (debt - repaid > EPS) postings.push(post('ext:growth', LTM, debt - repaid, 'growth'));
  return postings;
}

/** The household's house events for a month, after each person's own: sale, age-triggered downsize and mortgage. */
export function houseEvents(state, ctx) {
  const { equityRelease: er, care } = ctx.inputs.household;
  if (ctx.care && houseEmpty(state, ctx)) {
    state.household.emptySince ??= state.month;
    state.household.events.emptied ??= state.household.emptySince;
    if (state.month >= state.household.emptySince + care.saleMonths) return sell(state, ctx);
  }
  const postings = [];
  let value = state.ledger.balance(HOUSE);
  if (er.downsizeTrigger === 'age' && downsizePending(state, ctx) && downsizeAgeReached(state, ctx)) {
    const d = doDownsize(state, ctx);
    postings.push(...d.postings);
    value = d.newValue;
  }
  openDueMortgage(state, ctx, value);
  return postings;
}
