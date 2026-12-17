// src/rules/statePension.js — State Pension age and amount (spec 4.9, 4.14).
// Version 0.2, 14 December 2026 (stage 5: the amount, uprated by prices each April).
import { dateAtAge, monthIndex } from '../core/clock.js';
import { uprate, aprilRef } from '../core/indices.js';

const key = (d) => d.y * 10000 + d.m * 100 + d.d;

/**
 * @param {{y:number,m:number,d:number}} dob
 * @param {{bands:Object[]}} table config.tables.statePensionAge
 * @returns {{y:number,m:number,d:number}} date State Pension age is reached
 */
export function statePensionDate(dob, table) {
  const band = table.bands.find((b) => (!b.from || key(dob) >= key(b.from)) && (!b.to || key(dob) <= key(b.to)));
  if (band.date) return { ...band.date };
  if (band.rule === 'monthlyPhase66') {
    const f = band.firstBandStart;
    // 1 for the first monthly birth band (6th to 5th), rising by one a band.
    const n = monthIndex(dob.y, dob.m) - monthIndex(f.y, f.m) + (dob.d >= f.d ? 1 : 0);
    return dateAtAge(dob, 66, n);
  }
  return dateAtAge(dob, band.age.years, band.age.months);
}

/** Month index in which State Pension age is reached (effective from the first of that month). */
export function statePensionMonth(dob, table) {
  const d = statePensionDate(dob, table);
  return monthIndex(d.y, d.m);
}

/** Annual rate in a month: today's-money amount × prices at the latest April (the start before any April). */
export const statePensionAnnual = (amount, price, month) => uprate(amount, price, aprilRef(month, price.start));
