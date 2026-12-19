// src/engine/phases/growth.js — phase 7 (spec 7.5 step 7). Version 0.3, 19 December 2026 (stage 10: market fall overlay). Earlier: v0.2 (stage 6: lifetime mortgage interest).
// Stage 10: with overlays.marketFall the fall hits each person's DC pot and shares ISA in their retirement month (spec 4.15).
import { monthAtAge } from '../../core/clock.js';

// Every pot except taxable savings (its interest is income, phase 3). The lifetime mortgage is a liability:
// interest rolls up on its balance, and net equity never goes below zero (no-negative-equity guarantee, spec 4.10).

const STRESSED = new Set(['dc', 'sharesIsa']);

/** The month the market fall applies to a person: their retirement month, or the start month if already retired (owner, 19 Dec 2026). */
export const fallMonth = (p, ctx) => Math.max(ctx.horizon.startMonth, monthAtAge(p.dob, p.work.retireAge));

export function growth(state, ctx) {
  const i = state.month - ctx.horizon.startMonth;
  const postings = [];
  const fall = ctx.overlays?.marketFall?.fall ?? 0;
  if (fall > 0) {
    for (const p of ctx.inputs.people) {
      if (fallMonth(p, ctx) !== state.month) continue;
      for (const type of STRESSED) {
        const id = `${p.id}:${type}`;
        const loss = state.ledger.balance(id) * fall;
        if (loss > 1e-6) postings.push({ from: id, to: 'ext:growth', amount: loss, type: 'growth', owner: p.id });
      }
    }
  }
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
    const fallen = fall > 0 && STRESSED.has(type) && fallMonth(ctx.inputs.people.find((q) => q.id === owner), ctx) === state.month;
    const amount = state.ledger.balance(id) * (fallen ? 1 - fall : 1) * ctx.series[t.growthSeries][i];
    if (amount > 1e-6) postings.push({ from: 'ext:growth', to: id, amount, type: 'growth', owner });
    if (amount < -1e-6) postings.push({ from: id, to: 'ext:growth', amount: -amount, type: 'growth', owner });
  }
  return postings;
}
