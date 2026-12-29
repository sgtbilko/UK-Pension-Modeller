// src/ui/labels.js — plain-language names and value formats for settings keys (stage 13).
// Version 0.1, 19 December 2026. Labels are read from the screens' own field lists, so a renamed label follows.
import { PERSON_CARDS, HOUSEHOLD_CARDS } from './render/fields.js';
import { HOUSEHOLD_ASSUMPTIONS, PERSON_ASSUMPTIONS } from './render/assumptions.js';
import { CATEGORIES } from '../schema/inputs.js';
import { gbp } from '../output/display.js';

const WHO = { household: 'Household', you: 'You', spouse: 'Spouse' };
// Built on first use: assumptions.js imports this file, so the lists cannot be read while the modules load.
let maps = null;
function labelMaps() {
  if (maps) return maps;
  const personLabels = new Map([...PERSON_CARDS.flatMap((c) => c.fields), ...PERSON_ASSUMPTIONS].map((f) => [f[0], f[1]]));
  const householdLabels = new Map([...HOUSEHOLD_CARDS.flatMap((c) => c.fields), ...HOUSEHOLD_ASSUMPTIONS].map((f) => [f[0], f[1]]));
  householdLabels.set('startMonth', 'Model start month'); householdLabels.set('house.value', 'House value (£)');
  householdLabels.set('endAge', 'End age (the younger person)'); householdLabels.set('includeSpouse', 'Include spouse');
  householdLabels.set('datedItems', 'Dated spending items');
  personLabels.set('dc.annuityLife', 'Annuity: single or joint life'); personLabels.set('db.survivorPct', 'DB survivor pension');
  personLabels.set('death.age', 'Projected age at death');
  personLabels.set('iht.widowed', 'Widowed from an earlier marriage');
  personLabels.set('iht.lateSpousePct', "Late spouse's unused main allowance"); personLabels.set('iht.lateSpouseHomePct', "Late spouse's unused home allowance");
  householdLabels.set('iht.descendants', 'Children or grandchildren inherit'); householdLabels.set('iht.otherAssets', 'Other assets');
  householdLabels.set('gifts', 'Gifts'); personLabels.set('death.serviceMultiple', 'Death-in-service (multiple of salary)');
  for (const c of CATEGORIES) householdLabels.set(`survivorShare.${c.id}`, `Survivor share of ${c.name}`);
  maps = { personLabels, householdLabels };
  return maps;
}

/** A name for a key such as "you.allowances.isa", "household.outgoingsTable.70-74.bills" or "display.basis". */
export function labelFor(key) {
  if (key === 'display.basis') return 'Display basis';
  const dot = key.indexOf('.');
  if (dot < 0) return key;
  const scope = key.slice(0, dot), path = key.slice(dot + 1);
  const out = /^outgoingsTable\.([^.]+)\.(.+)$/.exec(path);
  if (scope === 'household' && out) return `Outgoings: ${CATEGORIES.find((c) => c.id === out[2])?.name ?? out[2]}, ${out[1].replace('-', '–')}`;
  const { personLabels, householdLabels } = labelMaps();
  const label = (scope === 'household' ? householdLabels : personLabels).get(path);
  return `${WHO[scope] ?? scope}: ${label ?? path}`;
}

/** The on-screen name of a choice, for example 'Fill personal allowance' for fillPersonalAllowance. */
function optionLabel(path, v) {
  const fields = [...PERSON_CARDS, ...HOUSEHOLD_CARDS].flatMap((c) => c.fields);
  const options = fields.find((f) => f[0] === path)?.[4]?.options ?? [];
  return options.find(([id]) => id === v)?.[1] ?? String(v);
}

const PCT_TYPES = new Set(['rate', 'fraction', 'delta']);
const pct = (v) => `${Number((v * 100).toFixed(4))}%`;

/** A value as the person would read it: pounds, percentages, yes or no, or the option name. */
export function formatValue(field, v) {
  if (v === null || v === undefined) return 'none';
  if (field.type === 'money') return gbp(v);
  // Some percentages are held as plain numbers (a second person's extra can be above 100%).
  if (/^care\.\w+Second$/.test(field.path)) return pct(v);
  if (PCT_TYPES.has(field.type)) return field.type === 'delta' ? `${Number((v * 100).toFixed(4))} points` : pct(v);
  if (field.type === 'bool') return v ? 'Yes' : 'No';
  if (field.type === 'enum') return optionLabel(field.path, v);
  return String(v);
}
