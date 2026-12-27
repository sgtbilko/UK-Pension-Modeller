// src/rules/earlierPay.js — one person's taxable pay before the model start in the first tax year, estimated
// from the entered figures (spec 4.2; owner, 27 December 2026). Version 0.1.
import { monthOfTaxYear } from '../core/clock.js';

/** Salary less the employee contribution for the earlier months, plus the April bonus paid as cash. */
export function earlierPay(person, startMonth) {
  const earlier = monthOfTaxYear(startMonth) - 1;
  if (earlier === 0) return 0; // an April start: April's bonus is paid in the model
  const { salary, eeContrib, bonus, bonusToPension } = person.work;
  return Math.max(0, salary - eeContrib) * earlier / 12 + bonus * (1 - bonusToPension);
}
