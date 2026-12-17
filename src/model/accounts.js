// src/model/accounts.js — pot registry and account ids (architecture 3.3). Version 0.3, 15 December 2026 (stage 6: pot lookup).
// Pot types are data. Adding a pot type means adding an entry here (and a rule if needed), not changing the engine.

/**
 * scope: 'person' (one per person) or 'household'. fundingTier: shortfall order (spec 4.13 rule 5).
 * routingOrder: surplus order (spec 4.8). growthSeries: name of the rate series. liability: balance held as negative.
 */
export const POT_TYPES = {
  taxable:   { scope: 'person', wrapper: 'none', growthSeries: 'cash', fundingTier: 1, routingOrder: 3, taxableInterest: true },
  cashIsa:   { scope: 'person', wrapper: 'isa', growthSeries: 'cash', fundingTier: 2, routingOrder: 1, taxableInterest: false },
  sharesIsa: { scope: 'person', wrapper: 'isa', growthSeries: 'sharesIsa', fundingTier: 3, routingOrder: 2, taxableInterest: false },
  dc:        { scope: 'person', wrapper: 'pension', growthSeries: 'pension', fundingTier: 4, routingOrder: null, taxableInterest: false },
  house:     { scope: 'household', wrapper: 'none', growthSeries: 'house', fundingTier: null, routingOrder: null, taxableInterest: false },
  ltm:       { scope: 'household', wrapper: 'none', growthSeries: 'ltm', fundingTier: 5, routingOrder: null, taxableInterest: false, liability: true },
};

export const EXTERNAL_ACCOUNTS = ['ext:income', 'ext:tax', 'ext:ni', 'ext:spend', 'ext:growth', 'ext:costs', 'ext:unfunded'];

/** Household cash pool (spec 4.13 rule 3): money passes through it and it ends every month at zero. Not a pot. */
export const CASH_ACCOUNT = 'household:cash';

export const accountId = (owner, type) => `${owner}:${type}`;

/**
 * Accounts for a household.
 * @param {Array<{id:string}>} people
 * @returns {{ids:string[], liabilities:string[], byType:(type:string)=>string[], typeOf:(id:string)=>string, ownerOf:(id:string)=>string}}
 */
export function makeRegistry(people) {
  const ids = [];
  for (const [type, t] of Object.entries(POT_TYPES)) {
    if (t.scope === 'person') for (const p of people) ids.push(accountId(p.id, type));
    else ids.push(accountId('household', type));
  }
  return {
    ids,
    liabilities: ids.filter((id) => POT_TYPES[id.split(':')[1]].liability),
    byType: (type) => ids.filter((id) => id.endsWith(`:${type}`)),
    typeOf: (id) => id.split(':')[1],
    ownerOf: (id) => id.split(':')[0],
    pot: (type) => POT_TYPES[type],
  };
}
