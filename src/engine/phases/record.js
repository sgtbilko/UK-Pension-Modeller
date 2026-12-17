// src/engine/phases/record.js — phase 9 (spec 7.5 step 9).
// Version 0.3, 17 December 2026 (stage 7: per-person flows). Earlier: summary-mode rows carry all flows since the previous row.
import { isMarch, ageInMonth } from '../../core/clock.js';

/**
 * Builds the row. Detail mode keeps every month; summary mode keeps only March
 * (year end) and the last modelled month.
 */
export function record(state, ctx) {
  for (const [k, v] of Object.entries(state.ledger.monthTotals())) {
    state.pendingFlows[k] = (state.pendingFlows[k] ?? 0) + v;
  }
  for (const [owner, flows] of Object.entries(state.ledger.monthTotalsByOwner())) {
    const by = (state.pendingByOwner[owner] ??= {});
    for (const [k, v] of Object.entries(flows)) by[k] = (by[k] ?? 0) + v;
  }
  const last = state.month === ctx.horizon.endMonth - 1;
  if (ctx.mode === 'summary' && !isMarch(state.month) && !last) return [];
  state.rows.push({
    month: state.month,
    taxYear: state.taxYear,
    ages: Object.fromEntries(ctx.inputs.people.map((p) => [p.id, ageInMonth(p.dob, state.month)])),
    priceIndex: ctx.index.price.at(state.month),
    balances: state.ledger.balances(),
    flows: state.pendingFlows,
    flowsByOwner: state.pendingByOwner, // you, spouse, household: add up to `flows`
  });
  state.pendingFlows = {};
  state.pendingByOwner = {};
  return [];
}
