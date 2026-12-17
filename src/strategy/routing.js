// src/strategy/routing.js — surplus routing and the March ISA top-up (spec 4.8). Version 0.1, 12 December 2026 (stage 2).
// One person's share. The split of a household amount between two people (spec 4.13 rule 4) is added in stage 7.

/**
 * Cash ISA first (up to the lower of the total and cash limits left), then stocks-and-shares ISA, then taxable.
 * Records the ISA use in `ytd`.
 * @param {number} amount
 * @param {{isa:number, cashIsa:number}} allowances annual limits
 * @param {{isaUsed:number, cashIsaUsed:number}} ytd changed in place
 * @returns {{cashIsa:number, sharesIsa:number, taxable:number}}
 */
export function routeSurplus(amount, allowances, ytd) {
  const isaLeft = Math.max(0, allowances.isa - ytd.isaUsed);
  const cashLeft = Math.max(0, allowances.cashIsa - ytd.cashIsaUsed);
  const cashIsa = Math.min(amount, isaLeft, cashLeft);
  const sharesIsa = Math.min(amount - cashIsa, isaLeft - cashIsa);
  ytd.isaUsed += cashIsa + sharesIsa;
  ytd.cashIsaUsed += cashIsa;
  return { cashIsa, sharesIsa, taxable: amount - cashIsa - sharesIsa };
}

/** The top-up from a person's own taxable balance: the same routing, with anything over staying put. */
export function isaTopUp(taxableBalance, allowances, ytd) {
  const { cashIsa, sharesIsa } = routeSurplus(Math.max(0, taxableBalance), allowances, ytd);
  return { cashIsa, sharesIsa };
}
