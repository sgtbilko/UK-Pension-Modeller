// src/engine/run.js — builds the context and runs the monthly loop (architecture 3.2, 4).
// Version 0.6, 21 December 2026 (stage 16: death overlay). Earlier: v0.5 (stage 5).
import { config } from '../config/config.js';
import { buildSeries } from '../core/series.js';
import { makeIndex } from '../core/indices.js';
import { makeRules } from '../core/ruleSets.js';
import { createLedger } from '../core/ledger.js';
import { makeRegistry } from '../model/accounts.js';
import { initialState } from '../model/state.js';
import { dbFactor, dbIndex, dbPayStart } from '../rules/db.js';
import { statePensionMonth } from '../rules/statePension.js';
import { horizon } from './horizon.js';
import { carePlan } from './care.js';
import { monthAtAge } from '../core/clock.js';
import { TAX_FREE_DEATH_AGE } from './death.js';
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
 * Per person: DB and State Pension start months, the DB factor and (possibly capped) indices.
 * No pension starts before the model start (spec 3.0a, stage 15), so nothing is received in the earlier
 * months of the first tax year.
 */
function pensionContext(people, startMonth, price, inflation) {
  return Object.fromEntries(people.map((p) => [p.id, {
    dbStart: dbPayStart(p, startMonth), spStart: statePensionMonth(p.dob, config.tables.statePensionAge),
    dbFactor: dbFactor(p),
    revaluation: dbIndex(price, inflation, p.db.revalCap),
    increase: dbIndex(price, inflation, p.db.increaseCap),
  }]));
}

/**
 * @param {Object} inputs resolved inputs (schema/validate.resolve)
 * @param {{mode?: 'detail'|'summary', overlays?: {series?: Function[], death?: {person: string, age: number}}}} opts
 */
/** The death in a death run (spec 4.17): in the month the given age is reached. Null without a spouse. */
function deathContext(people, death) {
  if (!death || people.length < 2) return null;
  const p = people.find((q) => q.id === death.person);
  return { person: p.id, survivor: people.find((q) => q.id !== p.id).id, age: death.age,
    month: monthAtAge(p.dob, death.age), taxFree: death.age < TAX_FREE_DEATH_AGE };
}

export function buildContext(inputs, { mode = 'detail', overlays = {} } = {}) {
  const death = deathContext(inputs.people, overlays.death);
  const h = horizon(inputs, death?.survivor);
  const series = buildSeries(inputs.household.rates, h.months, overlays.series ?? []);
  const index = { price: makeIndex(h.startMonth, series.inflation), earnings: makeIndex(h.startMonth, series.salaryGrowth) };
  return {
    inputs, horizon: h, series, index, death,
    care: carePlan(inputs, death),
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
  const { markers, events, unfunded, reserveBreachMonths } = state.household;
  const warnings = [...state.household.warnings];
  if (markers.reserveBreach !== null) {
    warnings.push({ code: 'reserveBreach', month: markers.reserveBreach, detail: { months: reserveBreachMonths } });
  }
  return {
    horizon: ctx.horizon,
    // `applied` is false when the survivor reaches the end age before the death.
    death: ctx.death && { ...ctx.death, applied: ctx.death.month < ctx.horizon.endMonth },
    markers,
    events,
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
