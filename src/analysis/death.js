// src/analysis/death.js — the two death runs (spec 4.17). Version 0.1, 21 December 2026 (stage 16).
import { run } from '../engine/run.js';
import { ageInMonth } from '../core/clock.js';
import { chanceAlive } from './survival.js';

const LAST_MONTHS = 130 * 12;

/**
 * Life expectancy as a whole age at death, for someone alive at the model start (ONS tables).
 * Null below the first table age (30): an age must then be entered.
 */
export function lifeExpectancyAge(person, startMonth) {
  const from = ageInMonth(person.dob, startMonth).totalMonths;
  if (chanceAlive(person.sex, person.dob.y, from, from) === null) return null;
  let months = 0.5; // half of the first month
  for (let m = from + 1; m <= LAST_MONTHS; m++) months += chanceAlive(person.sex, person.dob.y, from, m);
  return Math.round((from + months) / 12);
}

/**
 * One run for each death: central assumptions only.
 * @param {Object} inputs resolved inputs
 * @returns {null|Object<string,{age:number|null, result:Object|null}>} by the person who dies; null with the spouse off
 */
export function deathRuns(inputs, opts = {}) {
  if (inputs.people.length < 2) return null;
  return Object.fromEntries(inputs.people.map((p) => {
    const age = p.death.age ?? lifeExpectancyAge(p, inputs.household.startMonth);
    const result = age === null ? null : run(inputs, { ...opts, overlays: { death: { person: p.id, age } } });
    return [p.id, { age, result }];
  }));
}
