// src/rules/db.js — one person's DB pension (spec 4.7, 4.14). Version 0.2, 14 December 2026 (stage 5: a pension already in payment is not reduced again).
// The stated amount is at the scheme normal pension age (NPA), in today's money.
import { monthAtAge } from '../core/clock.js';
import { makeIndex, dbRef } from '../core/indices.js';

/** First month of payment: the month the start age is reached, or the model start if already past it. */
export const dbPayStart = (person, startMonth) => Math.max(startMonth, monthAtAge(person.dob, person.db.startAge));

/** 4% (by default) off for each year the start age is before the NPA; no increase for starting late. */
export const earlyFactor = (db) => Math.max(0, 1 - db.earlyReductionPct * Math.max(0, db.npa - db.startAge));

/**
 * The factor applied to the entered amount. A pension already in payment before the model start is
 * entered as actually received, so it is not reduced again (owner, 14 Dec 2026).
 */
export const dbFactor = (person, startMonth) => (monthAtAge(person.dob, person.db.startAge) < startMonth
  ? 1 : earlyFactor(person.db));

/**
 * The price index with each month's rise limited to an annual cap (the price index itself if no cap).
 * @param {Object} price price index (core/indices)
 * @param {ArrayLike<number>} inflation monthly inflation series
 * @param {number|null} cap annual cap as a fraction
 */
export function dbIndex(price, inflation, cap) {
  if (cap === null) return price;
  const max = Math.pow(1 + cap, 1 / 12) - 1;
  return makeIndex(price.start, Array.from(inflation, (r) => Math.min(r, max)));
}

/**
 * Annual rate of pension in a month (0 before payment). Revalued from the model start to the payment
 * start, then stepped up each April, so the first April covers only the months since payment began.
 */
export function dbAnnual(db, month, payStart, revaluation, increase, factor = earlyFactor(db)) {
  if (month < payStart) return 0;
  return db.amount * factor
    * (revaluation.at(payStart) / revaluation.at(revaluation.start))
    * (increase.at(dbRef(month, payStart)) / increase.at(payStart));
}
