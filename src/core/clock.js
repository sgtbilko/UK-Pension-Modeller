// src/core/clock.js — integer month clock (spec 4.1, 6). Version 0.1, 11 December 2026 (stage 1).
// A month index is year × 12 + month − 1. Dates are { y, m, d }. No JavaScript Date objects.

/** @param {number} y @param {number} m 1–12 @returns {number} */
export const monthIndex = (y, m) => y * 12 + m - 1;

/** @param {number} idx @returns {{y:number, m:number}} */
export const ymOf = (idx) => ({ y: Math.floor(idx / 12), m: (((idx % 12) + 12) % 12) + 1 });

export const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

export const daysInMonth = (y, m) => [31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];

/** @param {{y:number,m:number,d:number}} date @returns {boolean} */
export const isValidDate = (date) => !!date && [date.y, date.m, date.d].every(Number.isInteger)
  && date.m >= 1 && date.m <= 12 && date.d >= 1 && date.d <= daysInMonth(date.y, date.m);

/**
 * Date on which a person born on `dob` reaches `years` and `months` of age.
 * A day that does not exist in the target month is taken as the 1st of the next month
 * (owner, stage 1): a 29 February birthday is 1 March in non-leap years, and 31 September is 1 October.
 * @returns {{y:number,m:number,d:number}}
 */
export function dateAtAge(dob, years, months = 0) {
  // A fractional number of years (for example 55.25) is taken as whole months, for the retirement search (stage 10).
  const total = Math.round(years * 12) + months;
  const idx = monthIndex(dob.y, dob.m) + total;
  const { y, m } = ymOf(idx);
  if (dob.d <= daysInMonth(y, m)) return { y, m, d: dob.d };
  return { ...ymOf(idx + 1), d: 1 };
}

/** Month index of the month containing that date (events take effect from the first of that month, spec 4.1). */
export const monthAtAge = (dob, years, months = 0) => {
  const d = dateAtAge(dob, years, months);
  return monthIndex(d.y, d.m);
};

/**
 * Completed age in a month under the first-of-month convention: an age is reached
 * in the month containing the birthday (or month-anniversary).
 * @returns {{years:number, months:number, totalMonths:number}}
 */
export function ageInMonth(dob, idx) {
  let k = idx - monthIndex(dob.y, dob.m);
  if (k > 0 && monthAtAge(dob, 0, k) > idx) k -= 1;
  return { years: Math.floor(k / 12), months: k % 12, totalMonths: k };
}

/** Start year of the tax year containing the month (the April month starts it). */
export const taxYearStart = (idx) => { const { y, m } = ymOf(idx); return m >= 4 ? y : y - 1; };

/** Tax year label, for example '2026-27'. */
export const taxYearLabel = (idx) => { const s = taxYearStart(idx); return `${s}-${String((s + 1) % 100).padStart(2, '0')}`; };

/** Month number within the tax year: April = 1, March = 12. */
export const monthOfTaxYear = (idx) => ((ymOf(idx).m + 8) % 12) + 1;

export const isApril = (idx) => ymOf(idx).m === 4;
export const isMarch = (idx) => ymOf(idx).m === 3;
