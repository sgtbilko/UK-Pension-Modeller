// src/engine/phases/yearEnd.js — phase 8 (spec 7.5 step 8). Version 0.1, 12 December 2026 (stage 2).
// The March ISA top-up, per person. The tax true-up is added before it in stage 3.
import { isMarch } from '../../core/clock.js';
import { isaTopUp } from '../../strategy/routing.js';

export function yearEnd(state, ctx) {
  if (!isMarch(state.month)) return [];
  const postings = [];
  for (const p of ctx.inputs.people) {
    const from = `${p.id}:taxable`;
    const moves = isaTopUp(state.ledger.balance(from), p.allowances, state.persons[p.id].ytd);
    for (const [type, amount] of Object.entries(moves)) {
      if (amount > 1e-6) postings.push({ from, to: `${p.id}:${type}`, amount, type: 'isa.topup', owner: p.id });
    }
  }
  return postings;
}
