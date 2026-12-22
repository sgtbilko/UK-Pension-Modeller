// src/engine/phases/record.js — phase 9 (spec 7.5 step 9).
// Version 0.6, 22 December 2026 (month-end price index for balances). Earlier: v0.5, 20 December 2026 (stage 14: refs and withdrawals by account). Earlier: v0.4 (stage 9: withdrawals by pot type). Earlier: v0.3 (stage 7: per-person flows). Earlier: summary-mode rows carry all flows since the previous row.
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
  for (const [k, v] of Object.entries(state.ledger.monthWithdrawnByPot())) {
    state.pendingWithdrawn[k] = (state.pendingWithdrawn[k] ?? 0) + v;
  }
  for (const [type, refs] of Object.entries(state.ledger.monthRefTotals())) {
    const by = (state.pendingRefs[type] ??= {});
    for (const [k, v] of Object.entries(refs)) by[k] = (by[k] ?? 0) + v;
  }
  for (const [k, v] of Object.entries(state.ledger.monthWithdrawnByAccount())) {
    state.pendingWithdrawnByAccount[k] = (state.pendingWithdrawnByAccount[k] ?? 0) + v;
  }
  const last = state.month === ctx.horizon.endMonth - 1;
  if (ctx.mode === 'summary' && !isMarch(state.month) && !last) return [];
  state.rows.push({
    month: state.month,
    taxYear: state.taxYear,
    ages: Object.fromEntries(ctx.inputs.people.map((p) => [p.id, ageInMonth(p.dob, state.month)])),
    priceIndex: ctx.index.price.at(state.month), // this month's prices: for flows
    balancePriceIndex: ctx.index.price.at(state.month + 1), // prices at the month end: for balances
    balances: state.ledger.balances(),
    flows: state.pendingFlows,
    flowsByOwner: state.pendingByOwner, // you, spouse, household: add up to `flows`
    withdrawnByPot: state.pendingWithdrawn, // the 'fund.withdraw' flow split by pot type
    refs: state.pendingRefs, // flows split by posting type then ref: spend.outgoings by category, spend.dated by item id
    withdrawnByAccount: state.pendingWithdrawnByAccount, // the 'fund.withdraw' flow split by source account
  });
  state.pendingFlows = {};
  state.pendingByOwner = {};
  state.pendingWithdrawn = {};
  state.pendingRefs = {};
  state.pendingWithdrawnByAccount = {};
  return [];
}
