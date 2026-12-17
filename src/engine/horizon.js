// src/engine/horizon.js — projection horizon (spec 4.1, 4.13 rule 1). Version 0.1, 11 December 2026 (stage 1).
import { monthAtAge } from '../core/clock.js';

/**
 * v1: the projection ends when the younger person reaches the end age. The end month is the month
 * containing that birthday and is not modelled (the age is reached on the first of that month).
 * 11a replaces this with per-person end months.
 * @returns {{startMonth:number, endMonth:number, months:number}}
 */
export function horizon(inputs) {
  const startMonth = inputs.household.startMonth;
  const endMonth = Math.max(...inputs.people.map((p) => monthAtAge(p.dob, inputs.household.endAge)));
  return { startMonth, endMonth, months: endMonth - startMonth };
}
