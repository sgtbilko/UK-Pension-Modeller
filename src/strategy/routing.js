// src/strategy/routing.js — surplus routing and the March ISA top-up (spec 4.8, 4.13 rule 4).
// Version 0.2, 17 December 2026 (stage 7: household routing across two people's ISA allowances).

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

/**
 * Routes one household amount (spec 4.13 rule 4): into ISAs shared in proportion to each person's remaining
 * total ISA allowance (nobody gets more than their remaining allowance), each person's share cash ISA first
 * and then stocks-and-shares ISA; any excess to taxable savings, split equally. Records the ISA use in each `ytd`.
 * With one person this is the same as `routeSurplus`.
 * @param {number} amount
 * @param {Array<{id:string, allowances:{isa:number, cashIsa:number}}>} people
 * @param {(id:string)=>{isaUsed:number, cashIsaUsed:number}} ytdOf changed in place
 * @returns {Object<string,{cashIsa:number, sharesIsa:number, taxable:number}>} by person id
 */
export function routeHousehold(amount, people, ytdOf) {
  const left = people.map((p) => Math.max(0, p.allowances.isa - ytdOf(p.id).isaUsed));
  const totalLeft = left.reduce((a, b) => a + b, 0);
  const isaTotal = Math.min(amount, totalLeft);
  const excess = amount - isaTotal;
  const out = {};
  people.forEach((p, i) => {
    const share = left[i] === totalLeft ? isaTotal : isaTotal * left[i] / totalLeft;
    const { cashIsa, sharesIsa } = routeSurplus(share, p.allowances, ytdOf(p.id));
    out[p.id] = { cashIsa, sharesIsa, taxable: excess / people.length };
  });
  return out;
}

/** The top-up from a person's own taxable balance: the same routing, with anything over staying put. */
export function isaTopUp(taxableBalance, allowances, ytd) {
  const { cashIsa, sharesIsa } = routeSurplus(Math.max(0, taxableBalance), allowances, ytd);
  return { cashIsa, sharesIsa };
}
