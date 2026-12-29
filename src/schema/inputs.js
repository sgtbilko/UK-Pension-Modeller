// src/schema/inputs.js — the input schema: field rules (spec 3.0 to 3.2, 4.16, 6).
// Version 0.6, 28 December 2026 (stage 21: home and care plan; care and residential lines removed). Earlier: v0.5 (stage 6).
// Every input is defined once here. Forms, validation, the Assumptions panel, the save file and
// migrations are all derived from it. Rates and percentages are held as fractions (0.025 = 2.5%).
// This file holds the field RULES only. Default values, their sources, as-of dates and default version
// ids are in src/config/defaults.js (read through config/config.js) and are merged into each field below.
//
// Field: { path, type, scope, default, required, nullable, min, max, values, source, asOf, dv }
//   type: money (≥ 0), number (≥ 0), rate (> −100%), fraction (0 to 1), delta (any number), age (whole years),
//         bool, enum, date ({y,m,d}), month ({y,m}), list
//   scope: 'person' (path inside each person) or 'household' (path inside household)
//   default, source, asOf, dv: from defaults.js (absent for a required field, which has no default).
//   dv: default version id, compared on load for "Newer default available" (spec 7.6)
//   Only logical limits are enforced (no arbitrary caps): owner's rule, stage 1.
import { config } from '../config/config.js';

export const SCHEMA_VERSION = 1;

const getIn = (o, path) => path.split('.').reduce((a, k) => (a == null ? undefined : a[k]), o);

/**
 * The default entry for a path, as { value, source, asOf, dv }. A statutory default ({ fromRules })
 * is read from that tax year's rules, with source and as-of date taken from the rules' own sources.
 */
function defaultFor(table, path) {
  const e = table[path];
  if (!e) throw new Error(`defaults.js has no default for ${path} (a required field needs required: true)`);
  if (!e.fromRules) return e;
  const { year, path: rulePath } = e.fromRules;
  const rules = config.rules.byTaxYear[year];
  const value = getIn(rules, rulePath);
  if (value === undefined) throw new Error(`defaults.js: no rule ${rulePath} in ${year} (for ${path})`);
  const ids = rules[rulePath.split('.')[0]].source ?? [];
  const asOf = ids.map((id) => config.sources[id].asOf).sort().at(-1);
  return { value, source: `Rules ${year} (${ids.join(', ')})`, asOf, dv: e.dv };
}

const field = (scope, table) => (path, type, opts = {}) => {
  const f = {
    path, type, scope, required: !!opts.required, nullable: !!opts.nullable,
    min: opts.min, max: opts.max, values: opts.values,
  };
  if (!f.required) {
    const d = defaultFor(table, path);
    Object.assign(f, { default: d.value, source: d.source, asOf: d.asOf, dv: d.dv });
  }
  return f;
};
const P = field('person', config.defaults.person);
const H = field('household', config.defaults.household);

export const PERSON_FIELDS = [
  P('dob', 'date', { required: true }),
  P('sex', 'enum', { required: true, values: ['male', 'female'] }), // used only for survival odds (spec 3.1, 4.15)
  P('savings.taxable', 'money'),
  P('savings.cashIsa', 'money'),
  P('savings.sharesIsa', 'money'),
  P('isaUsedThisYear', 'money', { required: true }), // required: the start date falls part-way through a tax year (spec 3.1)
  P('soFar.income', 'money', { nullable: true }),
  P('soFar.taxPaid', 'money', { nullable: true }),
  P('work.salary', 'money'),
  P('work.eeContrib', 'money'),
  P('work.erContrib', 'money'),
  P('work.bonus', 'money'),
  P('work.bonusToPension', 'fraction'),
  P('work.retireAge', 'age', { min: 0, max: 120 }),
  P('minPensionAge', 'age', { min: 0, max: 120 }),
  P('dc.pot', 'money'),
  P('dc.method', 'enum', { values: ['drawdown', 'annuity'] }),
  P('dc.takeLumpSum', 'bool'),
  P('dc.annuityType', 'enum', { values: ['level', 'linked'] }),
  P('dc.annuityLife', 'enum', { values: ['single', 'joint'] }), // joint needs a living spouse (spec 4.17)
  P('db.survivorPct', 'fraction'),
  P('death.age', 'age', { nullable: true, min: 0, max: 130 }), // used only by the death runs
  P('death.serviceMultiple', 'number'),
  P('iht.widowed', 'bool'),             // widowed from an earlier marriage or civil partnership (spec 4.18)
  P('iht.lateSpousePct', 'fraction'),     // their unused nil-rate band
  P('iht.lateSpouseHomePct', 'fraction'), // their unused residence nil-rate band
  P('db.amount', 'money'),
  P('db.npa', 'age', { min: 0, max: 120 }),
  P('db.startAge', 'age', { nullable: true, min: 0, max: 120 }),
  P('db.earlyReductionPct', 'fraction'),
  P('db.revalCap', 'fraction', { nullable: true }),
  P('db.increaseCap', 'fraction', { nullable: true }),
  P('statePension.amount', 'money'),
  P('allowances.isa', 'money'),
  P('allowances.cashIsa', 'money'),
  P('allowances.lumpSum', 'money'),
  P('allowances.annual', 'money'),
];

/** Outgoings table columns: decades to 69, then five-year age bands (owner, stage 6). */
export const DECADES = ['20s', '30s', '40s', '50s', '60s', '70-74', '75-79', '80-84', '85-89', '90-94', '95-99', '100+'];
export const CATEGORIES = [
  { id: 'bills', name: 'Household Bills' },
  { id: 'food', name: 'Food & Drink' },
  { id: 'holidays', name: 'Holidays' },
  { id: 'car', name: 'Car & Travel' },
  { id: 'extras', name: 'Extras' },
];

export const HOUSEHOLD_FIELDS = [
  H('startMonth', 'month', { required: true }), // default (first of next month) is set by the UI (spec 3.1)
  H('endAge', 'age', { min: 0, max: 130 }),
  H('includeSpouse', 'bool'),
  H('house.value', 'money'),
  H('iht.descendants', 'bool'),    // children or grandchildren inherit (spec 4.18)
  H('iht.otherAssets', 'money'),   // today's money, used only for inheritance tax
  H('gifts', 'list'),
  // Downsize and lifetime mortgage are separate options, each with its own trigger (spec 4.20; owner, 28 December 2026).
  H('equityRelease.downsize', 'bool'),
  H('equityRelease.downsizeTrigger', 'enum', { values: ['age', 'auto'] }),
  H('equityRelease.downsizeAge', 'age', { min: 55, max: 130 }), // younger person; none before 55
  H('equityRelease.downsizePct', 'fraction'),
  H('equityRelease.lifetimeMortgage', 'bool'),
  H('equityRelease.ltmTrigger', 'enum', { values: ['age', 'auto'] }),
  H('equityRelease.ltmAge', 'age', { min: 55, max: 130 }),
  H('equityRelease.movingCosts.fixed', 'money'),
  H('equityRelease.movingCosts.pct', 'fraction'),

  // Home and care plan (spec 4.20). Costs are a year, today's money; 'second' is the increase for a second person.
  H('care.enabled', 'bool'),
  H('care.move', 'enum', { values: ['separate', 'together'] }),
  H('care.careAge', 'age', { min: 0, max: 130 }),
  H('care.moveAge', 'age', { min: 0, max: 130 }),
  H('care.nursingAge', 'age', { min: 0, max: 130 }),
  H('care.homeCare', 'money'),
  H('care.homeCareSecond', 'number'),
  H('care.retirementHome', 'money'),
  H('care.retirementHomeSecond', 'number'),
  H('care.nursing', 'money'),
  H('care.nursingSecond', 'number'),
  H('care.growth', 'rate'),                 // above inflation
  H('care.saleMonths', 'count'),            // from leaving home to the sale
  H('care.emptyBills', 'fraction'),         // share of household bills while the empty house is unsold
  ...['oneMoved', 'allMoved'].flatMap((k) => CATEGORIES.map((c) => H(`care.${k}.${c.id}`, 'fraction'))),

  H('rates.inflation', 'rate'),
  H('rates.salaryGrowth', 'rate'),
  H('rates.cash', 'rate'),
  H('rates.sharesIsa', 'rate'),
  H('rates.pension', 'rate'),
  H('rates.house', 'rate'),
  H('rates.ltm', 'rate'),
  H('strategy.drawdown', 'enum', { values: ['fillPersonalAllowance', 'savingsFirst'] }),
  H('reserve.mode', 'enum', { values: ['off', 'amount', 'months'] }), // cash reserve (spec 4.16)
  H('reserve.amount', 'money'),                                      // today's money
  H('reserve.months', 'number'),                                     // months of outgoings
  H('whatIf.band.pessimistic.growth', 'delta'),
  H('whatIf.band.pessimistic.inflation', 'delta'),
  H('whatIf.band.optimistic.growth', 'delta'),
  H('whatIf.band.optimistic.inflation', 'delta'),
  H('whatIf.marketFall.fall', 'fraction'),
  H('whatIf.enabled.band', 'bool'),
  H('whatIf.enabled.marketFall', 'bool'),
  H('whatIf.enabled.goalSeek', 'bool'),
  H('whatIf.enabled.survival', 'bool'),
  H('whatIf.enabled.moveDate', 'bool'),     // move to a retirement home earlier and later (spec 4.20)
  H('whatIf.enabled.sale', 'bool'),         // a late, lower house sale
  H('whatIf.move.years', 'count'),
  H('whatIf.sale.months', 'count'),         // from the house emptying to the sale
  H('whatIf.sale.priceShare', 'fraction'),  // of the projected value
  H('whatIf.shortfallMonths', 'count'),     // a shortfall lasting more than this counts as failure
  H('display.basis', 'enum', { values: ['today', 'actual'] }), // UI only, not passed to the engine
  ...DECADES.flatMap((dec) => CATEGORIES.map((c) => H(`outgoingsTable.${dec}.${c.id}`, 'money'))),
  ...CATEGORIES.map((c) => H(`survivorShare.${c.id}`, 'fraction')), // share of each outgoings line after a death
  H('datedItems', 'list'),
];

const D = config.defaults.datedItem;

/** Fields of one dated spending item (spec 3.1c). Defaults come from defaults.js. */
export const DATED_ITEM_FIELDS = [
  { path: 'id', type: 'string', required: true },
  { path: 'name', type: 'string', required: true },
  { path: 'type', type: 'enum', values: ['annual', 'oneoff'], required: true },
  { path: 'amount', type: 'money', required: true },
  { path: 'startMonth', type: 'month', required: true },
  { path: 'endMonth', type: 'month', nullable: true, default: D.endMonth.value },
  { path: 'inflationLinked', type: 'bool', default: D.inflationLinked.value },
];

/** Default values for the optional fields of a dated item. */
export const DATED_ITEM_DEFAULTS = Object.fromEntries(
  DATED_ITEM_FIELDS.filter((f) => 'default' in f).map((f) => [f.path, f.default]));

export const PERSON_IDS = ['you', 'spouse'];

/** Fields of one gift (spec 4.18). Used only for inheritance tax. */
export const GIFT_FIELDS = [
  { path: 'id', type: 'string', required: true },
  { path: 'giver', type: 'enum', values: PERSON_IDS, required: true },
  { path: 'month', type: 'month', required: true },
  { path: 'amount', type: 'money', required: true },
];
