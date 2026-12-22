// src/engine/horizon.js — projection horizon (spec 4.1, 4.13 rule 1). Version 0.2, 21 December 2026 (stage 16: a death run ends at the survivor's end age). Earlier: v0.1 (stage 1).
import { monthAtAge } from '../core/clock.js';

/**
 * v1: the projection ends when the younger person reaches the end age. The end month is the month
 * containing that birthday and is not modelled (the age is reached on the first of that month).
 * A death run (spec 4.17) ends when the survivor reaches the end age.
 * @returns {{startMonth:number, endMonth:number, months:number}}
 */
export function horizon(inputs, survivorId = null) {
  const startMonth = inputs.household.startMonth;
  const endMonth = Math.max(...inputs.people.filter((p) => !survivorId || p.id === survivorId).map((p) => monthAtAge(p.dob, inputs.household.endAge)));
  return { startMonth, endMonth, months: endMonth - startMonth };
}
