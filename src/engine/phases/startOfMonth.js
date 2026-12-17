// src/engine/phases/startOfMonth.js — phase 1 (spec 7.5 step 1). Version 0.2, 13 December 2026 (stage 3: month figures reset).
import { taxYearLabel, isApril } from '../../core/clock.js';
import { aprilRef } from '../../core/indices.js';
import { emptyYtd, emptyMonth } from '../../model/state.js';

/**
 * Sets the tax year; in April resets each person's year-to-date figures. Each month clears the month's
 * income figures and moves the State Pension reference month.
 */
export function startOfMonth(state, ctx) {
  state.taxYear = taxYearLabel(state.month);
  if (isApril(state.month) && state.month !== ctx.horizon.startMonth) {
    for (const p of Object.values(state.persons)) p.ytd = emptyYtd();
  }
  for (const p of Object.values(state.persons)) {
    p.now = emptyMonth();
    p.refs.sp = aprilRef(state.month, ctx.horizon.startMonth);
  }
  return [];
}
