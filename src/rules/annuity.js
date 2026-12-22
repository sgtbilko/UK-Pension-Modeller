// src/rules/annuity.js — annuity pricing for one person (spec 4.7, 5.3). Version 0.2, 21 December 2026 (stage 16: joint life). Earlier: v0.1 (stage 6).

/** Annual rate per £100,000. Linear by age in months; held at the end rows outside the table (above 75: owner). */
export function annuityRate(ageMonths, type, table, life = 'single') {
  const key = life === 'joint' ? (type === 'linked' ? 'jointLinked' : 'jointLevel') : type;
  const rows = table.perHundredThousand;
  const age = Math.min(Math.max(ageMonths / 12, rows[0].age), table.holdAbove);
  const i = rows.findIndex((r) => r.age >= age);
  const hi = rows[i];
  if (hi.age === age) return hi[key];
  const lo = rows[i - 1];
  return lo[key] + (hi[key] - lo[key]) * (age - lo.age) / (hi.age - lo.age);
}

/** First-year annual income bought with `pot`. `type` is 'level' or 'linked'. */
export const annuityAnnual = (pot, ageMonths, type, table, life) => pot * annuityRate(ageMonths, type, table, life) / 100000;
