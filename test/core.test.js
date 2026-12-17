// test/core.test.js — stage 1: clock, series, indices, ledger, rule loader. Version 0.2, 13 December 2026 (indexation).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { monthIndex, ymOf, dateAtAge, monthAtAge, ageInMonth, taxYearLabel, monthOfTaxYear } from '../src/core/clock.js';
import { monthlyRate, monthlySeries, buildSeries } from '../src/core/series.js';
import { makeIndex, uprate, aprilRef, dbRef } from '../src/core/indices.js';
import { createLedger } from '../src/core/ledger.js';
import { makeRules } from '../src/core/ruleSets.js';
import { config } from '../src/config/config.js';

const M = monthIndex;
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

test('month index, tax year label and month of tax year', () => {
  assert.deepEqual(ymOf(M(2027, 1)), { y: 2027, m: 1 });
  assert.equal(taxYearLabel(M(2027, 1)), '2026-27');
  assert.equal(taxYearLabel(M(2027, 4)), '2027-28');
  assert.equal(taxYearLabel(M(2099, 12)), '2099-00');
  assert.equal(monthOfTaxYear(M(2027, 4)), 1);
  assert.equal(monthOfTaxYear(M(2027, 1)), 10);
  assert.equal(monthOfTaxYear(M(2027, 3)), 12);
});

test('age in a month follows the first-of-month convention', () => {
  const dob = { y: 1976, m: 6, d: 15 };
  assert.deepEqual(ageInMonth(dob, M(2027, 1)), { years: 50, months: 7, totalMonths: 607 });
  assert.equal(ageInMonth(dob, M(2036, 5)).years, 59);
  assert.equal(ageInMonth(dob, M(2036, 6)).years, 60); // month containing the 60th birthday
  assert.equal(monthAtAge(dob, 60), M(2036, 6));
});

test('29 February birthday is 1 March in non-leap years (owner, stage 1)', () => {
  const dob = { y: 1964, m: 2, d: 29 };
  assert.deepEqual(dateAtAge(dob, 63), { y: 2027, m: 3, d: 1 });
  assert.equal(ageInMonth(dob, M(2027, 2)).years, 62);
  assert.equal(ageInMonth(dob, M(2027, 3)).years, 63);
  assert.equal(ageInMonth(dob, M(2028, 2)).years, 64); // leap year: birthday in February
});

test('State Pension age examples as pure date tests (spec 4.9, 10)', () => {
  assert.deepEqual(dateAtAge({ y: 1960, m: 4, d: 15 }, 66, 1), { y: 2026, m: 5, d: 15 });
  assert.deepEqual(dateAtAge({ y: 1960, m: 9, d: 10 }, 66, 6), { y: 2027, m: 3, d: 10 });
  assert.equal(monthAtAge({ y: 1966, m: 7, d: 1 }, 67), M(2033, 7));
  assert.equal(monthAtAge({ y: 1980, m: 2, d: 3 }, 68), M(2048, 2));
  // Missing day: 1st of the next month (owner, stage 1)
  assert.deepEqual(dateAtAge({ y: 1960, m: 12, d: 31 }, 66, 9), { y: 2027, m: 10, d: 1 });
  assert.equal(ageInMonth({ y: 1960, m: 12, d: 31 }, M(2027, 9)).totalMonths, 800);
  assert.equal(ageInMonth({ y: 1960, m: 12, d: 31 }, M(2027, 10)).totalMonths, 802); // 66y 10m (31 Oct) also falls in October
});

test('outgoings column switch for a couple uses the younger person (spec 10)', () => {
  const spouse = { y: 1980, m: 3, d: 1 };
  assert.equal(monthAtAge(spouse, 50), M(2030, 3));
  assert.equal(ageInMonth(spouse, M(2030, 2)).years, 49);
});

test('monthly rate: 2.5% gives about 0.2060% and compounds back to 2.5%', () => {
  const r = monthlyRate(0.025);
  near(r * 100, 0.2060, 0.00005);
  near(Math.pow(1 + r, 12) - 1, 0.025, 1e-12);
  const s = monthlySeries([0.01, 0.02], 3);
  near(s[2], monthlyRate(0.02), 1e-15);
  const shifted = buildSeries({ pension: 0.05 }, 2, [(x) => ({ ...x, pension: x.pension.map((v) => v - 0.001) })]);
  near(shifted.pension[0], monthlyRate(0.05) - 0.001, 1e-15);
});

test('DB revaluation: £10,000 over 84 months at 2.5% is about £11,887', () => {
  const start = M(2027, 1);
  const I = makeIndex(start, monthlySeries(0.025, 100));
  near(uprate(10000, I, start + 84), 11886.86, 0.01);
  const zero = makeIndex(start, monthlySeries(0, 100));
  assert.equal(uprate(10000, zero, start + 84), 10000);
});

test('no double counting: a DB starting in November gets only Nov to April inflation at April', () => {
  const start = M(2027, 1), pay = M(2027, 11), april = M(2028, 4);
  const I = makeIndex(start, monthlySeries(0.025, 40));
  assert.equal(dbRef(M(2027, 5), pay), pay);
  assert.equal(dbRef(M(2028, 3), pay), pay);
  assert.equal(dbRef(april, pay), april);
  const rise = uprate(1, I, dbRef(april, pay)) / uprate(1, I, dbRef(M(2028, 3), pay));
  near(rise, Math.pow(1.025, 5 / 12), 1e-12);
});

test('State Pension reference month: start until the first April, then each April', () => {
  const start = M(2027, 1);
  assert.equal(aprilRef(M(2027, 3), start), start);
  assert.equal(aprilRef(M(2027, 4), start), M(2027, 4));
  assert.equal(aprilRef(M(2028, 2), start), M(2027, 4));
  assert.equal(aprilRef(M(2027, 6), M(2027, 4)), M(2027, 4)); // start in April
});

test('ledger: balances from postings, reconciliation, external flows', () => {
  const L = createLedger();
  L.open({ 'you:taxable': 1000, 'you:dc': 5000 });
  L.beginMonth(1);
  L.apply([
    { from: 'ext:income', to: 'you:taxable', amount: 3000, type: 'income.salary', owner: 'you' },
    { from: 'you:taxable', to: 'ext:spend', amount: 2500, type: 'spend.outgoings', owner: 'household' },
    { from: 'ext:growth', to: 'you:dc', amount: 20, type: 'growth', owner: 'you' },
  ]);
  L.endMonth();
  assert.equal(L.balance('you:taxable'), 1500);
  assert.equal(L.balance('you:dc'), 5020);
  assert.equal(L.balance('ext:spend'), 2500);
  assert.equal(L.postings().length, 3);
  assert.equal(L.totals()['income.salary'], 3000);
});

test('ledger: negative asset throws naming the month and account; liabilities may go negative; bad postings rejected', () => {
  const L = createLedger({ liabilities: ['household:ltm'] });
  L.open({ 'you:taxable': 100, 'household:ltm': 0 });
  L.beginMonth(7);
  L.apply([{ from: 'household:ltm', to: 'you:taxable', amount: 50, type: 'ltm.draw', owner: 'household' }]);
  L.endMonth();
  assert.equal(L.balance('household:ltm'), -50);
  L.beginMonth(8);
  L.apply([{ from: 'you:taxable', to: 'ext:spend', amount: 200, type: 'spend.outgoings', owner: 'household' }]);
  assert.throws(() => L.endMonth(), /you:taxable below zero .* month 8/);
  assert.throws(() => L.apply([{ from: 'you:taxable', to: 'ext:spend', amount: 0, type: 'spend.outgoings', owner: 'h' }]), /amount/);
  assert.throws(() => L.apply([{ from: 'you:taxable', to: 'ext:spend', amount: 1, type: 'nope', owner: 'h' }]), /unknown type/);
  assert.throws(() => L.apply([{ from: 'you:taxable', to: 'ext:spend', amount: NaN, type: 'growth', owner: 'h' }]), /amount/);
});

test('ledger summary mode keeps totals but no postings', () => {
  const L = createLedger({ mode: 'summary' });
  L.open({ 'you:taxable': 0 });
  L.beginMonth(1);
  L.apply([{ from: 'ext:income', to: 'you:taxable', amount: 10, type: 'income.interest', owner: 'you' }]);
  L.endMonth();
  assert.equal(L.postings(), null);
  assert.equal(L.totals()['income.interest'], 10);
  assert.equal(L.balance('you:taxable'), 10);
});

test('rule loader: explicit years, freeze, then indexation from April 2031', () => {
  const start = M(2027, 1);
  const I = makeIndex(start, monthlySeries(0.025, 12 * 20));
  const rules = makeRules(config, I);
  assert.equal(rules('2027-28').savingsTax.rates.basic, 0.24);
  assert.equal(rules('2031-32').incomeTax.personalAllowance, 12570);
  near(rules('2032-33').incomeTax.personalAllowance, 12570 * 1.025, 1e-6);
  near(rules('2033-34').ni.monthly.upperEarningsLimit, 4189 * 1.025 ** 2, 1e-6);
  near(rules('2033-34').incomeTax.additionalRateThreshold, 125140 * 1.025 ** 2, 1e-6);
  near(rules('2033-34').savingsTax.personalSavingsAllowance.higher, 500 * 1.025 ** 2, 1e-6);
  assert.equal(rules('2033-34').isa.totalAllowance, 20000);
  assert.equal(rules('2033-34').ni.salarySacrificeNiFreeCap, 2000);
  assert.equal(config.rules.byTaxYear['2030-31'].incomeTax.personalAllowance, 12570); // config unchanged
  assert.throws(() => rules('2025-26'), /No tax rules before/);
});
