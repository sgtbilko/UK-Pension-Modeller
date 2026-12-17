// test/config.test.js — stage 0 checks on config data. Version 0.2, 10 December 2026.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { config } from '../src/config/config.js';

const years = Object.keys(config.rules.byTaxYear);

test('every explicit tax year has the full rule set', () => {
  assert.deepEqual(years, ['2026-27', '2027-28', '2028-29', '2029-30', '2030-31']);
  for (const y of years) {
    const r = config.rules.byTaxYear[y];
    for (const k of ['incomeTax', 'savingsTax', 'ni', 'isa', 'pensions', 'statePension']) assert.ok(r[k], `${y} ${k}`);
    assert.ok(r.incomeTax.source.every((s) => config.sources[s]), `${y} sources resolve`);
  }
});

test('every source has a URL and an as-of date', () => {
  for (const [id, s] of Object.entries(config.sources)) {
    assert.match(s.url, /^https:\/\//, id);
    assert.match(s.asOf, /^\d{4}-\d{2}-\d{2}$/, id);
  }
});

test('frozen thresholds and dated changes', () => {
  const r = config.rules.byTaxYear;
  for (const y of years) {
    assert.equal(r[y].incomeTax.personalAllowance, 12570);
    assert.equal(r[y].incomeTax.personalAllowance + r[y].incomeTax.basicRateBand, 50270);
    assert.equal(r[y].isa.cashLimit, 20000);
  }
  assert.equal(r['2026-27'].savingsTax.rates.basic, 0.20);
  assert.equal(r['2027-28'].savingsTax.rates.basic, 0.24);
  assert.equal(r['2028-29'].ni.salarySacrificeNiFreeCap, null);
  assert.equal(r['2029-30'].ni.salarySacrificeNiFreeCap, 2000);
  assert.equal(r['2027-28'].pensions.normalMinimumPensionAge, 55);
  assert.equal(r['2028-29'].pensions.normalMinimumPensionAge, 57);
  assert.equal(r['2027-28'].pensionTaxAllowance.modelled, false);
});

test('spec tax examples hold with the 2026-27 bands', () => {
  const t = config.rules.byTaxYear['2026-27'].incomeTax;
  const tax = (inc) => Math.min(Math.max(inc - t.personalAllowance, 0), t.basicRateBand) * t.rates.basic
    + Math.max(inc - t.personalAllowance - t.basicRateBand, 0) * t.rates.higher;
  assert.equal(tax(12570), 0);
  assert.equal(tax(50270), 7540);
  assert.equal(tax(60000), 11432);
});

test('NI on a steady £50,270 salary is about £3,016 (monthly periods)', () => {
  const n = config.rules.byTaxYear['2026-27'].ni;
  const m = 50270 / 12;
  const perMonth = (Math.min(m, n.monthly.upperEarningsLimit) - n.monthly.primaryThreshold) * n.rates.main
    + Math.max(m - n.monthly.upperEarningsLimit, 0) * n.rates.upper;
  assert.ok(Math.abs(perMonth * 12 - 3016) <= 1);
});

test('SDLT on £240,000 is £2,300 (spec downsize example)', () => {
  let tax = 0, lower = 0;
  for (const b of config.tables.sdlt.byEffectiveFrom[0].bands) {
    const upper = b.upTo ?? Infinity;
    tax += Math.max(Math.min(240000, upper) - lower, 0) * b.rate;
    lower = upper;
  }
  assert.equal(tax, 2300);
});

test('LTV tables cover 55 upward and joint is never above single', () => {
  const { single, joint } = config.tables.ltv;
  for (let a = 55; a <= 83; a++) {
    assert.ok(single[a] > 0 && joint[a] > 0, `age ${a}`);
    assert.ok(joint[a] <= single[a], `age ${a}`);
  }
});

test('State Pension age bands are contiguous', () => {
  const b = config.tables.statePensionAge.bands;
  const key = (d) => d.y * 10000 + d.m * 100 + d.d;
  for (let i = 1; i < b.length; i++) {
    const prevEnd = b[i - 1].to, start = b[i].from;
    const next = new Date(Date.UTC(prevEnd.y, prevEnd.m - 1, prevEnd.d + 1)); // test-only date arithmetic
    assert.equal(key(start), key({ y: next.getUTCFullYear(), m: next.getUTCMonth() + 1, d: next.getUTCDate() }), `band ${i}`);
  }
});

test('life tables rebuild the ONS cohort for 1981 births (age 45 to 80)', () => {
  const lt = config.tables.lifeTables;
  const surv = (sex, birthYear, from, to) => {
    let s = 1;
    for (let x = from; x < to; x++) s *= 1 - lt.periodQx[sex][birthYear + x - lt.firstYear][x - lt.firstAge];
    return s;
  };
  // ONS cohort lx sheet: l80 / l45 for year of birth 1981
  assert.ok(Math.abs(surv('male', 1981, 45, 80) - 65876.74 / 95255.54) < 1e-5);
  assert.ok(Math.abs(surv('female', 1981, 45, 80) - 76278.55 / 97165.96) < 1e-5);
});
