// src/schema/settingsFile.js — saving and loading settings (spec 7.6). Version 0.2, 25 December 2026 (stage 20: a past start month moves to next month). Earlier: v0.1, 19 December 2026 (stage 13).
// Pure functions, no screen code. The file is derived from the input schema:
//   - Required fields (start month, and each person's date of birth, sex and ISA used this year) are saved as they are,
//     with the dated spending items.
//   - Every other field that has a default (owner, 19 December 2026: "every optional field with a default") is saved as
//     { value, overridden, dv } under its key, for example "household.rates.inflation" or "you.allowances.isa".
//     `dv` is the default version id in force when the value was saved. The outgoings table cells are fields like any other.
//   - The display basis is saved as the display setting. Results are not saved.
// Loading keeps saved values. A field that was not overridden and whose saved dv differs from the current one is
// "pinned": its saved value is used, and it is offered as "Newer default available". `pins` is a Map of key → { dv }.
import { PERSON_FIELDS, HOUSEHOLD_FIELDS, DATED_ITEM_FIELDS, GIFT_FIELDS, PERSON_IDS } from './inputs.js';
import { checkValue, getPath, setPath } from './validate.js';
import { monthName } from '../output/display.js';
import { FORMAT_VERSION, MIGRATIONS, migrate } from './migrate.js';

export const FORMAT = 'uk-retirement-model-settings';
export const APP = { name: 'England Retirement Model', specVersion: '1.37' };

const TOP_KEYS = ['format', 'formatVersion', 'app', 'specVersion', 'savedAt', 'defaultsAsOf', 'display', 'household', 'people', 'values'];
const HOUSEHOLD_KEYS = ['startMonth', 'datedItems', 'gifts'];
const PERSON_KEYS = ['id', 'dob', 'sex', 'isaUsedThisYear'];
const NOT_TRACKED = new Set(['datedItems', 'gifts', 'display.basis']); // saved apart from the values

/** Every optional household and person field with a default: [{ key, scope, path, field }]. */
export function trackedFields() {
  const out = [];
  for (const f of HOUSEHOLD_FIELDS) if (!f.required && !NOT_TRACKED.has(f.path)) out.push({ key: `household.${f.path}`, scope: 'household', path: f.path, field: f });
  for (const id of PERSON_IDS) for (const f of PERSON_FIELDS) if (!f.required) out.push({ key: `${id}.${f.path}`, scope: id, path: f.path, field: f });
  return out;
}
const TRACKED = new Map(trackedFields().map((t) => [t.key, t]));

/** The tracked field for a key like "you.allowances.isa", or undefined. */
export const trackedFor = (key) => TRACKED.get(key);

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const targetOf = (raw, scope) => (scope === 'household' ? raw.household : (raw.people ?? []).find((p) => p.id === scope));

/**
 * The settings file as an object (the caller stringifies it with two-space indentation).
 * @param {{raw:Object, pins:Map, basis:string}} state the store's raw inputs, pinned fields and display basis
 */
export function buildSettingsFile({ raw, pins = new Map(), basis = 'today' }, now = new Date()) {
  const values = {};
  for (const t of TRACKED.values()) {
    const target = targetOf(raw, t.scope);
    const v = target ? getPath(target, t.path) : undefined;
    const pin = pins.get(t.key);
    if (v === undefined) values[t.key] = { value: t.field.default, overridden: false, dv: t.field.dv };
    else if (pin) values[t.key] = { value: structuredClone(v), overridden: false, dv: pin.dv }; // a kept older default
    else values[t.key] = { value: structuredClone(v), overridden: true, dv: t.field.dv };
  }
  const people = (raw.people ?? []).map((p) => {
    const o = {};
    for (const k of PERSON_KEYS) if (p[k] !== undefined) o[k] = structuredClone(p[k]);
    return o;
  });
  const household = {};
  if (raw.household?.startMonth !== undefined) household.startMonth = structuredClone(raw.household.startMonth);
  household.datedItems = structuredClone(raw.household?.datedItems ?? []);
  household.gifts = structuredClone(raw.household?.gifts ?? []);
  return {
    format: FORMAT, formatVersion: FORMAT_VERSION, app: APP.name, specVersion: APP.specVersion,
    savedAt: now.toISOString(), defaultsAsOf: [...TRACKED.values()].map((t) => t.field.asOf).filter(Boolean).sort().at(-1),
    display: { basis },
    household, people, values,
  };
}

export const settingsFileName = (now = new Date()) => {
  const p = (n) => String(n).padStart(2, '0');
  return `england-retirement-model-settings-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}.json`;
};

/**
 * Reads a settings file. Never throws. A file that cannot be used at all gives { ok:false, error } and the caller changes nothing.
 * @param {string} text the file's text
 * @param {{now?:Date, defaultStartMonth:{y:number,m:number}, migrations?:Object}} opts
 *   defaultStartMonth: used when the file has no start month (the page's default, first of next month; spec 3.1)
 * @returns {{ok:false,error:string} | {ok:true, raw:Object, pins:Map, basis:string, report:Object}}
 *   report: { loaded, overridden, newer, migrated[], defaulted[], ignored[], rejected[{key,message}], blank[], warnings[] }
 *   (migrated, warnings: text; defaulted, ignored, blank: keys or paths; rejected: key and message)
 */
export function loadSettings(text, { now = new Date(), defaultStartMonth, migrations = MIGRATIONS } = {}) {
  let file;
  try { file = JSON.parse(text); } catch { return { ok: false, error: 'This is not a settings file: it could not be read as JSON. Nothing was changed.' }; }
  if (!isObj(file) || file.format !== FORMAT) return { ok: false, error: 'This is not a settings file for this app (the "format" field is missing or different). Nothing was changed.' };
  const mig = migrate(file, migrations);
  if (mig.error) return { ok: false, error: `${mig.error} Nothing was changed.` };
  file = mig.file;

  const report = { loaded: 0, overridden: 0, newer: 0, migrated: mig.notes, defaulted: [], ignored: [], rejected: [], blank: [], warnings: [] };
  if (mig.newer) report.warnings.push(`This file was saved by a newer version of the app (format version ${file.formatVersion}). Fields this version does not know are ignored.`);
  const reject = (key, message) => report.rejected.push({ key, message });
  const raw = { household: { startMonth: structuredClone(defaultStartMonth) }, people: PERSON_IDS.map((id) => ({ id })) };
  const pins = new Map();

  for (const k of Object.keys(file)) if (!TOP_KEYS.includes(k)) report.ignored.push(k);

  // Display setting.
  let basis = 'today';
  const dispField = HOUSEHOLD_FIELDS.find((f) => f.path === 'display.basis');
  const savedBasis = isObj(file.display) ? file.display.basis : undefined;
  if (savedBasis === undefined) report.defaulted.push('display.basis');
  else { const m = checkValue(dispField, savedBasis); if (m) { reject('display.basis', m); report.defaulted.push('display.basis'); } else { basis = savedBasis; report.loaded += 1; } }
  if (isObj(file.display)) for (const k of Object.keys(file.display)) if (k !== 'basis') report.ignored.push(`display.${k}`);

  // Household: start month and dated items.
  const hh = isObj(file.household) ? file.household : {};
  if (file.household !== undefined && !isObj(file.household)) reject('household', 'must be an object');
  for (const k of Object.keys(hh)) if (!HOUSEHOLD_KEYS.includes(k)) report.ignored.push(`household.${k}`);
  const startField = HOUSEHOLD_FIELDS.find((f) => f.path === 'startMonth');
  if (hh.startMonth === undefined) report.defaulted.push('household.startMonth');
  else {
    const m = checkValue(startField, hh.startMonth);
    if (m) { reject('household.startMonth', m); report.defaulted.push('household.startMonth'); } else { raw.household.startMonth = structuredClone(hh.startMonth); report.loaded += 1; }
  }
  raw.household.datedItems = loadItems(hh.datedItems, report);
  raw.household.gifts = loadItems(hh.gifts, report, 'gifts', GIFT_FIELDS, 'gift');
  const sm = raw.household.startMonth;
  if (sm.y * 12 + (sm.m - 1) < now.getFullYear() * 12 + now.getMonth()) {
    // Spec 4.19 item 3: moved to the first of next month.
    const name = (m) => monthName(m);
    raw.household.startMonth = structuredClone(defaultStartMonth);
    report.startMoved = true;
    report.warnings.push(`The saved model start month (${name(sm)}) was in the past, so it has been changed to ${name(defaultStartMonth)}. Check the balances: they were entered as at ${name(sm)}.`);
  }

  // People: required fields.
  const saved = Array.isArray(file.people) ? file.people : [];
  if (file.people !== undefined && !Array.isArray(file.people)) reject('people', 'must be a list');
  const seen = new Set();
  for (const sp of saved) {
    if (!isObj(sp) || !PERSON_IDS.includes(sp.id) || seen.has(sp.id)) { report.ignored.push(`people[${isObj(sp) ? sp.id : '?'}]`); continue; }
    seen.add(sp.id);
    const person = raw.people.find((p) => p.id === sp.id);
    for (const k of Object.keys(sp)) if (!PERSON_KEYS.includes(k)) report.ignored.push(`${sp.id}.${k}`);
    for (const f of PERSON_FIELDS.filter((x) => x.required)) {
      const v = sp[f.path];
      if (v === undefined) continue;
      const m = checkValue(f, v);
      if (m) reject(`${sp.id}.${f.path}`, m); else { person[f.path] = structuredClone(v); report.loaded += 1; }
    }
  }

  // Every other field with a default.
  const values = isObj(file.values) ? { ...file.values } : {};
  oldEquityRelease(values, report);
  if (file.values !== undefined && !isObj(file.values)) reject('values', 'must be an object');
  for (const k of Object.keys(values)) if (!TRACKED.has(k)) report.ignored.push(`values.${k}`);
  for (const t of TRACKED.values()) {
    const e = values[t.key];
    if (e === undefined) { report.defaulted.push(t.key); continue; }
    if (!isObj(e) || typeof e.overridden !== 'boolean' || !('value' in e)) { reject(t.key, 'entry must hold a value and an overridden flag'); report.defaulted.push(t.key); continue; }
    const target = targetOf(raw, t.scope);
    if (e.overridden) {
      if (e.value === null && t.field.nullable) { report.loaded += 1; continue; } // null means the default, which is null
      const m = e.value === null ? 'must not be empty' : checkValue(t.field, e.value);
      if (m) { reject(t.key, m); report.defaulted.push(t.key); continue; }
      setPath(target, t.path, structuredClone(e.value)); report.loaded += 1; report.overridden += 1;
    } else if (e.dv === t.field.dv) {
      report.loaded += 1; // the current default applies; a different saved value is not used
      if (!sameValue(e.value, t.field.default)) report.ignored.push(`${t.key} (saved default value; the default has not changed)`);
    } else {
      const m = e.value === null && t.field.nullable ? null : e.value === null ? 'must not be empty' : checkValue(t.field, e.value);
      if (m) { reject(t.key, m); report.defaulted.push(t.key); continue; }
      report.loaded += 1;
      if (e.value === null) continue; // a null default; nothing to keep
      setPath(target, t.path, structuredClone(e.value)); pins.set(t.key, { dv: typeof e.dv === 'string' ? e.dv : null });
      report.newer += 1;
    }
  }
  // A file with no downsize choice was saved before downsizing was on by default: it stays off (owner, 29 December 2026).
  const downsize = 'household.equityRelease.downsize';
  if (values[downsize] === undefined) {
    setPath(raw.household, 'equityRelease.downsize', false);
    report.defaulted = report.defaulted.filter((k) => k !== downsize);
    report.migrated.push('The file has no downsize choice, so downsizing is off.');
  }
  // A blank required field is reported only for people in the model: the spouse's only when the switch is on.
  // Worked out here because the switch is one of the values read above.
  for (const id of raw.household.includeSpouse ? PERSON_IDS : PERSON_IDS.slice(0, 1)) {
    const person = raw.people.find((p) => p.id === id);
    for (const f of PERSON_FIELDS.filter((x) => x.required)) if (person[f.path] === undefined) report.blank.push(`${id}.${f.path}`);
  }
  return { ok: true, raw, pins, basis, report };
}

/**
 * A file saved before the home and care plan held one method and one trigger (spec 4.20). A downsize or lifetime
 * mortgage choice switches that option on, with the saved trigger and age; a full sale choice is ignored and listed.
 */
function oldEquityRelease(values, report) {
  const key = (k) => `household.equityRelease.${k}`;
  const read = (k) => (isObj(values[key(k)]) ? values[key(k)].value : undefined);
  const enabled = read('enabled') === true, mode = read('mode') ?? 'ltm';
  const names = { downsize: ['downsize', 'downsizeTrigger', 'downsizeAge'], ltm: ['lifetimeMortgage', 'ltmTrigger', 'ltmAge'] }[mode];
  if (enabled && names) {
    const [on, trigger, age] = names;
    const put = (k, value) => {
      if (value !== undefined && values[key(k)] === undefined) values[key(k)] = { value, overridden: true };
    };
    put(on, true); put(trigger, read('trigger')); put(age, read('triggerAge'));
    for (const k of ['enabled', 'mode', 'trigger', 'triggerAge']) delete values[key(k)];
    report.migrated.push(`The saved ${mode === 'ltm' ? 'lifetime mortgage' : 'downsize'} choice has switched that option on.`);
  } else if (enabled && mode === 'sale') {
    report.warnings.push('The saved full sale choice is no longer available: the house is now sold after the move to a retirement home.');
  }
}

const sameValue = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Dated spending items or gifts from a file: known fields only, invalid fields rejected one by one. */
function loadItems(list, report, name = 'datedItems', fields = DATED_ITEM_FIELDS, prefix = 'item') {
  if (list === undefined) { report.defaulted.push(`household.${name}`); return []; }
  if (!Array.isArray(list)) { report.rejected.push({ key: `household.${name}`, message: 'must be a list' }); return []; }
  const items = [], known = fields.map((f) => f.path);
  list.forEach((src, i) => {
    const tag = `household.${name}[${i + 1}]`;
    if (!isObj(src)) { report.rejected.push({ key: tag, message: 'must be an object' }); return; }
    const it = {};
    for (const k of Object.keys(src)) if (!known.includes(k)) report.ignored.push(`${tag}.${k}`);
    for (const f of fields) {
      const v = src[f.path];
      if (v === undefined) continue;
      const m = checkValue(f, v);
      if (m) report.rejected.push({ key: `${tag}.${f.path}`, message: m }); else { it[f.path] = structuredClone(v); report.loaded += 1; }
    }
    if (it.id === undefined || items.some((x) => x.id === it.id)) {
      let n = items.length + 1; while (items.some((x) => x.id === `${prefix}-${n}`)) n += 1;
      it.id = `${prefix}-${n}`; report.defaulted.push(`${tag}.id`);
    }
    items.push(it);
  });
  return items;
}
