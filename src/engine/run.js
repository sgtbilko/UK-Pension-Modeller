// src/engine/run.js — builds the context and runs the monthly loop (architecture 3.2, 4).
// Version 0.5, 14 December 2026 (stage 5: pension figures per person in the context).
import { config } from '../config/config.js';
import { buildSeries } from '../core/series.js';
import { makeIndex } from '../core/indices.js';
import { makeRules } from '../core/ruleSets.js';
import { createLedger } from '../core/ledger.js';
import { makeRegistry } from '../model/accounts.js';
import { initialState } from '../model/state.js';
import { dbFactor, dbIndex, dbPayStart } from '../rules/db.js';
import { statePensionMonth } from '../rules/statePension.js';
import { monthAtAge, monthIndex, taxYearStart } from '../core/clock.js';
import { horizon } from './horizon.js';
import { step } from './step.js';
import { EVENT_HANDLERS } from './events.js';
import { startOfMonth } from './phases/startOfMonth.js';
import { events } from './phases/events.js';
import { income } from './phases/income.js';
import { plannedDrawdown } from './phases/plannedDrawdown.js';
import { tax } from './phases/tax.js';
import { cashPool } from './phases/cashPool.js';
import { growth } from './phases/growth.js';
import { yearEnd } from './phases/yearEnd.js';
import { record } from './phases/record.js';

export const PHASES = { startOfMonth, events, income, plannedDrawdown, tax, cashPool, growth, yearEnd, record };

/**
 * Per person: DB and State Pension start months, the DB factor and (possibly capped) indices, and
 * `earlier`: pension received this tax year before the model start, for the first-year tax estimate.
 * Only months from the one in which each pension's age was reached count (owner, 14 Dec 2026).
 */
function pensionContext(people, startMonth, price, inflation) {
  const april = monthIndex(taxYearStart(startMonth), 4);
  const before = (ageMonth) => Math.max(0, startMonth - Math.max(april, ageMonth));
  return Object.fromEntries(people.map((p) => {
    const spStart = statePensionMonth(p.dob, config.tables.statePensionAge);
    const factor = dbFactor(p, startMonth);
    const earlier = (p.db.amount * factor * before(monthAtAge(p.dob, p.db.startAge))
      + p.statePension.amount * before(spStart)) / 12;
    return [p.id, {
      dbStart: dbPayStart(p, startMonth), spStart, dbFactor: factor, earlier,
      revaluation: dbIndex(price, inflation, p.db.revalCap),
      increase: dbIndex(price, inflation, p.db.increaseCap),
    }];
  }));
}

/**
 * @param {Object} inputs resolved inputs (schema/validate.resolve)
 * @param {{mode?: 'detail'|'summary', overlays?: {series?: Function[]}}} opts
 */
export function buildContext(inputs, { mode = 'detail', overlays = {} } = {}) {
  const h = horizon(inputs);
  const series = buildSeries(inputs.household.rates, h.months, overlays.series ?? []);
  const index = { price: makeIndex(h.startMonth, series.inflation), earnings: makeIndex(h.startMonth, series.salaryGrowth) };
  return {
    inputs, horizon: h, series, index,
    rules: makeRules(config, index.price),
    tables: config.tables,
    accounts: makeRegistry(inputs.people),
    pensions: pensionContext(inputs.people, h.startMonth, index.price, series.inflation),
    strategies: {}, eventHandlers: EVENT_HANDLERS, overlays, mode,
  };
}

/** Runs the model synchronously. @returns {Object} Result (architecture 3.6) */
export function run(inputs, opts = {}) {
  const ctx = buildContext(inputs, opts);
  const { state, opening } = initialState(inputs);
  state.ledger = createLedger({ mode: ctx.mode, liabilities: ctx.accounts.liabilities });
  state.ledger.open(opening);
  for (let m = ctx.horizon.startMonth; m < ctx.horizon.endMonth; m++) {
    state.month = m;
    step(state, ctx, opts.phases ?? PHASES);
  }
  const { markers, unfunded, reserveBreachMonths } = state.household;
  const warnings = [...state.household.warnings];
  if (markers.reserveBreach !== null) {
    warnings.push({ code: 'reserveBreach', month: markers.reserveBreach, detail: { months: reserveBreachMonths } });
  }
  return {
    horizon: ctx.horizon,
    markers,
    unfundedTotal: unfunded,
    reserveBreachMonths,
    warnings,
    monthly: state.rows,
    postings: state.ledger.postings() ?? undefined,
    opening,
  };
}

/** Async form for the UI (architecture 8), so it can move to a Web Worker later. */
export const runModel = async (inputs, opts) => run(inputs, opts);
