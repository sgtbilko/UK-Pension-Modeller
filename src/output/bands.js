// src/output/bands.js — which outgoings table columns apply (spec 3.1a "Relevant columns only"). Version 0.1, 19 December 2026 (stage 11).
// A column is relevant if the younger person is in that age band in at least one modelled month: from the model start
// until the younger person reaches the end age (the end month is included, as in engine/horizon.js).
// With a date of birth or start month missing, every column is shown (nothing to hide yet).
import { DECADES } from '../schema/inputs.js';
import { decadeKey } from '../engine/phases/cashPool.js';
import { ageInMonth, isValidDate, monthIndex } from '../core/clock.js';

const isMonth = (v) => !!v && Number.isInteger(v.y) && Number.isInteger(v.m) && v.m >= 1 && v.m <= 12;

/**
 * @param {Object} raw  save-file shaped inputs ({ household, people })
 * @param {number} defaultEndAge
 * @returns {string[]} the visible column keys, in table order
 */
export function relevantBands(raw, defaultEndAge) {
  const h = raw.household ?? {};
  const on = h.includeSpouse === true;
  const people = (raw.people ?? []).filter((p) => p.id === 'you' || (on && p.id === 'spouse'));
  const dobs = people.map((p) => p.dob).filter(isValidDate);
  if (!dobs.length || !isMonth(h.startMonth) || dobs.length < people.length) return [...DECADES];
  const start = monthIndex(h.startMonth.y, h.startMonth.m);
  const startAges = dobs.map((d) => ageInMonth(d, start).years);
  const from = Math.min(...startAges);                       // the younger person is the one with the lower age
  const to = h.endAge ?? defaultEndAge;
  if (!Number.isInteger(to) || to < from) return [...DECADES];
  const keys = new Set();
  for (let a = from; a <= to; a += 1) keys.add(decadeKey(a));
  return DECADES.filter((d) => keys.has(d));
}
