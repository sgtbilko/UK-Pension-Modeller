// src/solver/bisect.js — bisection for a rising function (spec 6: tolerance 1p, at most 40 iterations).
// Version 0.1, 13 December 2026 (stage 4).

/**
 * The x in [lo, hi] where f(x) reaches `target`. Needs f(lo) < target <= f(hi).
 * Returns the upper end of the bracket, so f(x) is never below the target.
 */
export function bisect(f, target, lo, hi, tol = 0.01, maxIter = 40) {
  for (let i = 0; i < maxIter && f(hi) - target > tol; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid) < target) lo = mid; else hi = mid;
  }
  return hi;
}
