// src/engine/phases/growth.js — phase 7 (spec 7.5 step 7). Version 0.2, 15 December 2026 (stage 6: lifetime mortgage interest).
// Every pot except taxable savings (its interest is income, phase 3). The lifetime mortgage is a liability:
// interest rolls up on its balance, and net equity never goes below zero (no-negative-equity guarantee, spec 4.10).

export function growth(state, ctx) {
  const i = state.month - ctx.horizon.startMonth;
  const postings = [];
  const house = 'household:house';
  for (const id of ctx.accounts.ids) {
    const type = ctx.accounts.typeOf(id);
    const t = ctx.accounts.pot(type);
    if (t.taxableInterest) continue;
    const owner = ctx.accounts.ownerOf(id);
    if (t.liability) {
      const debt = -state.ledger.balance(id);
      if (debt <= 1e-6) continue;
      const interest = debt * ctx.series[t.growthSeries][i];
      if (interest > 1e-6) postings.push({ from: id, to: 'ext:costs', amount: interest, type: 'ltm.interest', owner });
      // Debt after interest against the house after this month's growth: anything above is written off.
      const value = state.ledger.balance(house) * (1 + ctx.series.house[i]);
      const excess = debt + Math.max(0, interest) - value;
      if (excess > 1e-6) postings.push({ from: 'ext:growth', to: id, amount: excess, type: 'growth', owner });
      continue;
    }
    const amount = state.ledger.balance(id) * ctx.series[t.growthSeries][i];
    if (amount > 1e-6) postings.push({ from: 'ext:growth', to: id, amount, type: 'growth', owner });
    if (amount < -1e-6) postings.push({ from: id, to: 'ext:growth', amount: -amount, type: 'growth', owner });
  }
  return postings;
}
