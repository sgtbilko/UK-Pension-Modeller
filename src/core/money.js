// src/core/money.js — money helpers. Version 0.1, 11 December 2026 (stage 1).
// Money is held in pounds at full precision; rounding happens only in output/ (architecture 6).

/** @param {number[]} xs */
export const sum = (xs) => xs.reduce((a, b) => a + b, 0);

/** True when a and b differ by no more than tol (default 1p). */
export const near = (a, b, tol = 0.01) => Math.abs(a - b) <= tol;
