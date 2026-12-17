// src/rules/equityRelease.js — lifetime mortgage limit, Stamp Duty and moving costs (spec 4.10, 5.3).
// Version 0.1, 14 December 2026 (stage 6). Pure functions; tables are passed in.

/** Maximum loan-to-value for the younger person's age in whole years; joint table with the spouse on (owner). */
export function maxLtv(years, joint, table) {
  if (years < table.minAge) return 0;
  const column = joint ? table.joint : table.single;
  const last = Math.max(...Object.keys(column).map(Number));
  return column[Math.min(years, last)];
}

/** Further drawing allowed: principal may not exceed the LTV limit on the current house value. */
export const facilityRoom = (principal, houseValue, ltv) => Math.max(0, houseValue * ltv - principal);

/**
 * Stamp Duty on a home-mover purchase, no surcharges or reliefs (owner).
 * @param {number} indexFactor band thresholds are multiplied by this: 1 to 2030/31, then
 *   I(April of the tax year) / I(April 2031) (owner, stage 6)
 */
export function stampDuty(price, bands, indexFactor = 1) {
  let duty = 0;
  let from = 0;
  for (const { upTo, rate } of bands) {
    const to = upTo === null ? Infinity : upTo * indexFactor;
    if (price <= from) break;
    duty += (Math.min(price, to) - from) * rate;
    from = to;
  }
  return duty;
}

/** Fixed part (today's money, inflated to the move) + share of the sale price. */
const sellingCosts = (salePrice, costs, priceIndex) => costs.fixed * priceIndex + salePrice * costs.pct;

/** `released` can be negative if costs exceed the difference in value. */
export function downsize({ houseValue, pct, costs, priceIndex, bands, indexFactor = 1 }) {
  const newValue = houseValue * pct;
  const duty = stampDuty(newValue, bands, indexFactor);
  const moving = sellingCosts(houseValue, costs, priceIndex) + duty;
  return { newValue, duty, costs: moving, released: houseValue - newValue - moving };
}

export function fullSale({ houseValue, costs, priceIndex }) {
  const moving = sellingCosts(houseValue, costs, priceIndex);
  return { costs: moving, released: houseValue - moving };
}
