// src/output/display.js — display basis and number formats (spec 4.1, 4.11; architecture 8).
// Version 0.1, 18 December 2026 (stage 9). The engine runs in actual values; today's money is applied here only.

export const BASES = ['today', 'actual'];

/** An actual value in the chosen basis: divided by the price index (1 at the model start) for today's money. */
export const inBasis = (actual, priceIndex, basis) => (basis === 'today' ? actual / priceIndex : actual);

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** @param {{y:number,m:number}} ym @returns {string} for example 'July 2068' */
export const monthName = ({ y, m }) => `${MONTHS[m - 1]} ${y}`;
export const shortMonthName = ({ y, m }) => `${MONTHS[m - 1].slice(0, 3)} ${y}`;

/** Whole pounds with a thousands separator, for example '£1,234'; negative as '−£1,234'. */
export function gbp(n) {
  const r = Math.round(n);
  return `${r < 0 ? '−' : ''}£${Math.abs(r).toLocaleString('en-GB')}`;
}

/** Compact pounds for tiles: £1.19m, £516k, £950. */
export function gbpShort(n) {
  const a = Math.abs(n), sign = n < 0 ? '−' : '';
  if (a >= 1e6) return `${sign}£${(a / 1e6).toFixed(2)}m`;
  if (a >= 1e4) return `${sign}£${Math.round(a / 1e3)}k`;
  if (a >= 1e3) return `${sign}£${(a / 1e3).toFixed(1).replace(/\.0$/, '')}k`;
  return `${sign}£${Math.round(a)}`;
}

/** Age as words: '88 and 4 months', '92 and 1 month', '100'. */
export const ageWords = ({ years, months }) => (months ? `${years} and ${months} month${months === 1 ? '' : 's'}` : `${years}`);
