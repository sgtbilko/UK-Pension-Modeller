// src/engine/step.js — the monthly step: named phases in a fixed order (spec 7.5; architecture 4).
// Version 0.1, 11 December 2026 (stage 1).

export const PHASE_ORDER = ['startOfMonth', 'events', 'income', 'plannedDrawdown', 'tax', 'cashPool', 'growth', 'yearEnd', 'record'];

/**
 * Runs each phase (state, ctx) → Posting[] in order, applying its postings before the next phase.
 * Missing phases are skipped (stubs until their stage).
 */
export function step(state, ctx, phases) {
  const ledger = state.ledger;
  ledger.beginMonth(state.month);
  for (const name of PHASE_ORDER) {
    const fn = phases[name];
    if (!fn) continue;
    const postings = fn(state, ctx) ?? [];
    if (postings.length) ledger.apply(postings.map((p) => ({ month: state.month, ...p })));
  }
  ledger.endMonth();
}
