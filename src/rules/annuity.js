// src/rules/annuity.js — annuity pricing for one person (spec 4.7, 5.3). Version 0.1, 14 December 2026 (stage 6).

/** Annual rate per £100,000. Linear by age in months; held at the end rows outside the table (above 75: owner). */
export function annuityRate(ageMonths, type, table) {
  const rows = table.perHundredThousand;
  const age = Math.min(Math.max(ageMonths / 12, rows[0].age), table.holdAbove);
  const i = rows.findIndex((r) => r.age >= age);
  const hi = rows[i];
  if (hi.age === age) return hi[type];
  const lo = rows[i - 1];
  return lo[type] + (hi[type] - lo[type]) * (age - lo.age) / (hi.age - lo.age);
}

/** First-year annual income bought with `pot`. `type` is 'level' or 'linked'. */
export const annuityAnnual = (pot, ageMonths, type, table) => pot * annuityRate(ageMonths, type, table) / 100000;
