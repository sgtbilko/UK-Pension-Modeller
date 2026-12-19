// src/analysis/survival.js — survival odds from the ONS life tables (spec 4.15). Version 0.1, 19 December 2026 (stage 10).
// Owner decisions (19 Dec 2026): odds are conditional on being alive at the model start; partial years are
// interpolated by month; the age-99 death rate is held above 99; years after 2074 improve the 2074 rate by 1.1% a year.
import { LIFE_TABLES as T } from '../config/lifeTables.js';

export const IMPROVEMENT_AFTER_LAST_YEAR = 0.011;

/** Death rate for someone aged `age` (whole years) in calendar `year`. */
export function qx(sex, year, age) {
  const a = Math.min(Math.max(age, T.firstAge), T.lastAge);
  const y = Math.max(year, T.firstYear);
  const row = T.periodQx[sex][Math.min(y, T.lastYear) - T.firstYear];
  const q = row[a - T.firstAge];
  return y > T.lastYear ? q * Math.pow(1 - IMPROVEMENT_AFTER_LAST_YEAR, y - T.lastYear) : q;
}

/** Log of the chance of surviving from birth-cohort age 0... only differences are used: log S(age), ages in months. */
function logS(sex, birthYear, ageMonths) {
  const whole = Math.floor(ageMonths / 12), frac = (ageMonths % 12) / 12;
  let s = 0;
  for (let x = T.firstAge; x < whole; x++) s += Math.log(1 - qx(sex, birthYear + x, x));
  if (frac > 0) s += frac * Math.log(1 - qx(sex, birthYear + whole, whole));
  return s;
}

/**
 * Chance of being alive at `toMonths` of age given alive at `fromMonths`.
 * Returns null when the starting age is below the first table age (30).
 */
export function chanceAlive(sex, birthYear, fromMonths, toMonths) {
  if (fromMonths < T.firstAge * 12 || toMonths < fromMonths) return null;
  return Math.exp(logS(sex, birthYear, toMonths) - logS(sex, birthYear, fromMonths));
}

/**
 * @param {Object[]} people resolved people (dob, sex, id)
 * @param {Object<string,number>} fromAges age in months by id at the start; @param {Object<string,number>} toAges at the date
 * @returns {{byPerson:Object<string,number|null>, atLeastOne:number|null}} people are taken as independent
 */
export function survivalOdds(people, fromAges, toAges) {
  const byPerson = {};
  for (const p of people) byPerson[p.id] = chanceAlive(p.sex, p.dob.y, fromAges[p.id], toAges[p.id]);
  const all = Object.values(byPerson);
  const atLeastOne = all.some((v) => v === null) ? null : 1 - all.reduce((n, v) => n * (1 - v), 1);
  return { byPerson, atLeastOne };
}
