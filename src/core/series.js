// src/core/series.js — rates as monthly series (spec 4.1, 6). Version 0.1, 11 December 2026 (stage 1).
// The only place annual rates are converted to monthly rates.

/** (1 + r)^(1/12) − 1. @param {number} annual fraction (0.025 = 2.5%) */
export const monthlyRate = (annual) => Math.pow(1 + annual, 1 / 12) - 1;

/**
 * Monthly series of length n. `annual` is a constant annual rate, or an array of annual
 * rates by month offset (the last value repeats).
 * @returns {Float64Array} element i is the rate applied during month start + i
 */
export function monthlySeries(annual, n) {
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    out[i] = monthlyRate(Array.isArray(annual) ? annual[Math.min(i, annual.length - 1)] : annual);
  }
  return out;
}

/**
 * Builds every series from the household rates, then applies overlays (scenario band,
 * market fall, later Monte Carlo). An overlay is (series, n) → series.
 * @param {Object<string, number|number[]>} rates annual fractions by name
 */
export function buildSeries(rates, n, overlays = []) {
  let series = {};
  for (const [name, r] of Object.entries(rates)) series[name] = monthlySeries(r, n);
  for (const overlay of overlays) series = overlay(series, n);
  return series;
}
