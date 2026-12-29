// src/schema/validate.js — validation and resolution of inputs (spec 3, 7.6; architecture 3.1).
// Version 0.4, 25 December 2026 (stage 20: dated items wholly before the start month are errors). Earlier: v0.3, 12 December 2026 (stage 2: 'number' type).
import { PERSON_FIELDS, HOUSEHOLD_FIELDS, DATED_ITEM_FIELDS, DATED_ITEM_DEFAULTS, PERSON_IDS, GIFT_FIELDS } from './inputs.js';
import { isValidDate, monthIndex, ageInMonth, monthAtAge } from '../core/clock.js';
import { statePensionMonth } from '../rules/statePension.js';
import { config } from '../config/config.js';

export const getPath = (o, path) => path.split('.').reduce((a, k) => (a == null ? undefined : a[k]), o);
export function setPath(o, path, v) {
  const ks = path.split('.'); const last = ks.pop();
  let a = o; for (const k of ks) { if (a[k] == null || typeof a[k] !== 'object') a[k] = {}; a = a[k]; }
  a[last] = v;
}

const isMonth = (v) => !!v && Number.isInteger(v.y) && Number.isInteger(v.m) && v.m >= 1 && v.m <= 12;
const FIRST_MONTH = monthIndex(2026, 4); // first tax year with rules in config

/** @returns {string|null} a message if the value is invalid */
export function checkValue(f, v) {
  if (v === undefined || v === null || v === '') {
    if (f.required && !f.nullable) return 'is required';
    return null;
  }
  const num = typeof v === 'number' && Number.isFinite(v);
  switch (f.type) {
    case 'money': if (!num || v < 0) return 'must be a number of £0 or more'; break;
    case 'number': if (!num || v < 0) return 'must be 0 or more'; break;
    case 'rate': if (!num || v <= -1) return 'must be a rate above −100%'; break;
    case 'fraction': if (!num || v < 0 || v > 1) return 'must be between 0% and 100%'; break;
    case 'delta': if (!num) return 'must be a number'; break;
    case 'count': if (!Number.isInteger(v) || v < 0) return 'must be a whole number, 0 or more'; break;
    case 'age': if (!Number.isInteger(v)) return 'must be a whole number of years'; break;
    case 'bool': if (typeof v !== 'boolean') return 'must be yes or no'; break;
    case 'enum': if (!f.values.includes(v)) return `must be one of ${f.values.join(', ')}`; break;
    case 'date': if (!isValidDate(v)) return 'must be a real date'; break;
    case 'month': if (!isMonth(v)) return 'must be a month'; break;
    case 'string': if (typeof v !== 'string' || !v.trim()) return 'must not be empty'; break;
    case 'list': if (!Array.isArray(v)) return 'must be a list'; break;
    default: return `unknown type ${f.type}`;
  }
  if (f.min !== undefined && v < f.min) return `must be at least ${f.min}`;
  if (f.max !== undefined && v > f.max) return `must be at most ${f.max}`;
  return null;
}

const includedPeople = (raw) => {
  const people = raw.people ?? [];
  const on = raw.household?.includeSpouse === true;
  return people.filter((p) => p.id === 'you' || (on && p.id === 'spouse'));
};

/**
 * Validates raw (saved-file shaped) inputs. Spouse fields are checked only when the spouse is on.
 * @returns {{ok:boolean, errors:Array<{path:string, message:string}>}}
 */
export function validate(raw) {
  const errors = [];
  const err = (path, message) => errors.push({ path, message });
  const h = raw.household ?? {};
  for (const f of HOUSEHOLD_FIELDS) {
    const m = checkValue(f, getPath(h, f.path)); if (m) err(`household.${f.path}`, m);
  }
  const people = raw.people ?? [];
  if (!people.some((p) => p.id === 'you')) err('people', 'You must be included');
  for (const p of people) if (!PERSON_IDS.includes(p.id)) err('people', `unknown person ${p.id}`);
  if (h.includeSpouse === true && !people.some((p) => p.id === 'spouse')) err('people', 'Spouse is switched on but has no inputs');

  for (const p of includedPeople(raw)) {
    for (const f of PERSON_FIELDS) {
      const m = checkValue(f, getPath(p, f.path)); if (m) err(`${p.id}.${f.path}`, m);
    }
  }
  if (errors.length) return { ok: false, errors };

  // Cross-field rules (only once every field is well formed).
  const start = monthIndex(h.startMonth.y, h.startMonth.m);
  if (start < FIRST_MONTH) err('household.startMonth', 'must be April 2026 or later (first tax year with rules)');
  const r = resolveValues(raw);
  for (const p of r.people) {
    const id = p.id;
    if (monthIndex(p.dob.y, p.dob.m) >= start) err(`${id}.dob`, 'must be before the model start');
    if (p.db.startAge < p.minPensionAge) err(`${id}.db.startAge`, 'cannot be below the minimum pension age');
    const who = id === 'you' ? 'You' : 'Spouse';
    if (monthAtAge(p.dob, p.work.retireAge) <= start) err(`${id}.work.retireAge`, `${who}: retirement must be after the model start month (this is a pre-retirement planner)`);
    if (p.db.amount > 0 && monthAtAge(p.dob, p.db.startAge) <= start) err(`${id}.db.startAge`, `${who}: the DB pension must start after the model start month`);
    if (statePensionMonth(p.dob, config.tables.statePensionAge) <= start) err(`${id}.dob`, `${who}: State Pension age is reached on or before the model start month, so a pension would already be in payment`);
    if (p.death.age !== null && monthAtAge(p.dob, p.death.age) <= start) err(`${id}.death.age`, `${who}: the age at death must be reached after the model start month`);
    if (p.work.eeContrib > p.work.salary) err(`${id}.work.eeContrib`, `${who}: the employee pension contribution cannot be more than the salary`);
    if (p.isaUsedThisYear > p.allowances.isa) err(`${id}.isaUsedThisYear`, 'cannot exceed the ISA allowance');
  }
  const youngest = Math.min(...r.people.map((p) => ageInMonth(p.dob, start).years));
  if (r.household.endAge <= youngest) err('household.endAge', 'must be above the younger person\'s current age');
  r.household.datedItems.forEach((item, i) => {
    for (const f of DATED_ITEM_FIELDS) {
      const m = checkValue(f, item[f.path]); if (m) err(`household.datedItems.${i}.${f.path}`, m);
    }
    if (item.type === 'annual' && !isMonth(item.endMonth)) err(`household.datedItems.${i}.endMonth`, 'is required for an annual item');
    if (isMonth(item.startMonth) && isMonth(item.endMonth)
      && monthIndex(item.endMonth.y, item.endMonth.m) < monthIndex(item.startMonth.y, item.startMonth.m)) {
      err(`household.datedItems.${i}.endMonth`, 'cannot be before the start month');
    } else if (item.type === 'annual' && isMonth(item.endMonth) && monthIndex(item.endMonth.y, item.endMonth.m) < start) {
      err(`household.datedItems.${i}.endMonth`, 'is before the model start month, so the item never applies: change it or delete the item');
    }
    if (item.type === 'oneoff' && isMonth(item.startMonth) && monthIndex(item.startMonth.y, item.startMonth.m) < start) {
      err(`household.datedItems.${i}.startMonth`, 'is before the model start month: change it or delete the item');
    }
  });
  r.household.gifts.forEach((gift, i) => {
    for (const f of GIFT_FIELDS) {
      const m = checkValue(f, gift[f.path]); if (m) err(`household.gifts.${i}.${f.path}`, m);
    }
  });
  return { ok: errors.length === 0, errors };
}

/** Fills defaults (no validation, no conversion). */
function resolveValues(raw) {
  const fill = (fields, src) => {
    const out = {};
    for (const f of fields) {
      const v = getPath(src, f.path);
      setPath(out, f.path, v === undefined || v === '' ? structuredClone(f.default ?? null) : structuredClone(v));
    }
    return out;
  };
  const household = fill(HOUSEHOLD_FIELDS, raw.household ?? {});
  household.datedItems = household.datedItems.map((it) => ({ ...DATED_ITEM_DEFAULTS, ...it }));
  const people = includedPeople(raw).map((p) => {
    const q = { id: p.id, ...fill(PERSON_FIELDS, p) };
    if (q.db.startAge === null) q.db.startAge = q.db.npa;
    return q;
  });
  return { household, people };
}

/**
 * Resolved inputs for the engine (architecture 3.1): defaults filled, months as month indices,
 * people limited to those included, display settings removed. Throws if the inputs are invalid.
 */
export function resolve(raw) {
  const v = validate(raw);
  if (!v.ok) throw new Error(`Invalid inputs: ${v.errors.map((e) => `${e.path} ${e.message}`).join('; ')}`);
  const r = resolveValues(raw);
  const mi = (x) => (x ? monthIndex(x.y, x.m) : null);
  r.household.startMonth = mi(r.household.startMonth);
  r.household.datedItems = r.household.datedItems.map((it) => ({ ...it, startMonth: mi(it.startMonth), endMonth: mi(it.endMonth) }));
  r.household.gifts = r.household.gifts.map((g) => ({ ...g, month: mi(g.month) }));
  delete r.household.display;
  return r;
}
