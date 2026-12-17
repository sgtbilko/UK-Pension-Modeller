// src/core/indices.js — price and earnings indices and uprating (spec 4.14). Version 0.1, 11 December 2026 (stage 1).
import { ymOf, monthIndex } from './clock.js';

/**
 * Index with I(start) = 1, built from a monthly rate series: I(start + i + 1) = I(start + i) × (1 + rate[i]).
 * Valid from the start month to start + rates.length. Months before the start (needed only for
 * the April 2031 base when the model starts later) extrapolate backwards at the first month's
 * rate (owner, stage 1).
 * @param {number} startMonth month index
 * @param {Float64Array|number[]} monthly
 */
export function makeIndex(startMonth, monthly) {
  const values = new Float64Array(monthly.length + 1);
  values[0] = 1;
  for (let i = 0; i < monthly.length; i++) values[i + 1] = values[i] * (1 + monthly[i]);
  const first = monthly.length ? monthly[0] : 0;
  return {
    start: startMonth,
    end: startMonth + monthly.length,
    at(month) {
      const o = month - startMonth;
      if (o < 0) return Math.pow(1 + first, o);
      if (o >= values.length) throw new Error(`Index: month ${month} is after the horizon`);
      return values[o];
    },
  };
}

/** base × I(r) / I(start): an amount in today's money at reference month r. */
export const uprate = (base, index, refMonth) => base * index.at(refMonth) / index.at(index.start);

/**
 * Reference month that steps each April: the anchor until the first April after it,
 * then the latest April on or before the month.
 * Used for the State Pension (anchor = start), salary (earnings index), DB and linked annuities in payment.
 */
export function aprilRef(month, anchor) {
  if (month <= anchor) return anchor;
  const { y, m } = ymOf(month);
  const april = monthIndex(m >= 4 ? y : y - 1, 4);
  return april > anchor ? april : anchor;
}

/** DB reference month: the payment start month before payment, then each April (spec 4.14). */
export const dbRef = (month, payStart) => (month < payStart ? payStart : aprilRef(month, payStart));
