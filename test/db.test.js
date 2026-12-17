// test/db.test.js — stage 5: DB and State Pension (spec 10). Version 0.2, 14 December 2026. Reserve off.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from '../src/schema/validate.js';
import { run } from '../src/engine/run.js';
import { annualRows } from '../src/output/annual.js';
import { monthIndex as M } from '../src/core/clock.js';
import { DECADES, CATEGORIES } from '../src/schema/inputs.js';

const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
const ZERO = { inflation: 0, salaryGrowth: 0, cash: 0, sharesIsa: 0, pension: 0, house: 0, ltm: 0 };
const nothing = Object.fromEntries(DECADES.map((d) => [d, Object.fromEntries(CATEGORIES.map((c) => [c.id, 0]))]));
const PRICES = { ...ZERO, inflation: 0.025 };

/** Born 15 April 1969, start April 2027: NPA 65 is April 2034, 84 months on. State Pension off unless given. */
function inputs({ start = { y: 2027, m: 4 }, dob = { y: 1969, m: 4, d: 15 }, db, sp = 0, dc, work, rates = ZERO } = {}) {
  return resolve({
    household: { startMonth: start, rates, reserve: { mode: 'off' }, outgoingsTable: nothing },
    people: [{ id: 'you', dob, sex: 'male', isaUsedThisYear: 0, db, dc, work, statePension: { amount: sp } }],
  });
}
const flow = (res, m, type) => res.monthly[m - res.horizon.startMonth].flows[type] ?? 0;
const yearOf = (res, label) => annualRows(res.monthly).find((y) => y.taxYear === label).flows;

test('DB revaluation: £10,000 starting after 84 months at 2.5% pays about £11,887', () => {
  const res = run(inputs({ db: { amount: 10000 }, rates: PRICES }));
  assert.equal(flow(res, M(2034, 3), 'income.db'), 0);
  near(12 * flow(res, M(2034, 4), 'income.db'), 11887, 1);
});

test('DB early start at 60 with NPA 65: 80% of the revalued amount', () => {
  const res = run(inputs({ db: { amount: 10000, startAge: 60 }, rates: PRICES }));
  near(12 * flow(res, M(2029, 4), 'income.db'), 0.8 * 10000 * 1.025 ** 2, 0.01);
});

test('DB starting in November: the next April adds only November to April', () => {
  const res = run(inputs({ dob: { y: 1969, m: 11, d: 15 }, db: { amount: 10000 }, rates: PRICES }));
  const first = flow(res, M(2034, 11), 'income.db');
  near(flow(res, M(2035, 3), 'income.db'), first);
  near(flow(res, M(2035, 4), 'income.db'), first * 1.025 ** (5 / 12));
  near(flow(res, M(2036, 4), 'income.db'), first * 1.025 ** (17 / 12));
});

test('DB caps limit revaluation and increases separately', () => {
  const res = run(inputs({ db: { amount: 10000, revalCap: 0.01, increaseCap: 0 }, rates: PRICES }));
  near(12 * flow(res, M(2034, 4), 'income.db'), 10000 * 1.01 ** 7);
  near(12 * flow(res, M(2040, 4), 'income.db'), 10000 * 1.01 ** 7);
});

test('a late DB start gets revaluation only; a start age already past pays from month one', () => {
  near(12 * flow(run(inputs({ db: { amount: 10000, startAge: 67 } })), M(2036, 4), 'income.db'), 10000);
  near(12 * flow(run(inputs({ dob: { y: 1960, m: 1, d: 1 }, db: { amount: 9000 } })), M(2027, 4), 'income.db'), 9000);
});

test('DB is paid while still working, and taxed with the salary with no NI on it', () => {
  const base = { dob: { y: 1967, m: 4, d: 15 }, work: { salary: 30000, retireAge: 66 } };
  const without = yearOf(run(inputs(base)), '2027-28');
  const withDb = yearOf(run(inputs({ ...base, db: { amount: 6000, startAge: 60 } })), '2027-28');
  near(withDb['income.db'], 4800);
  near(withDb['tax.income'] - without['tax.income'], 960);
  near(withDb['tax.ni'], without['tax.ni']);
});

test('State Pension: from the month of State Pension age, stepping up each April with prices', () => {
  const res = run(inputs({ dob: { y: 1960, m: 9, d: 10 }, start: { y: 2027, m: 1 }, sp: 12000, rates: PRICES }));
  assert.equal(flow(res, M(2027, 2), 'income.sp'), 0);
  near(flow(res, M(2027, 3), 'income.sp'), 1000);       // no April since the start
  near(flow(res, M(2027, 4), 'income.sp'), 1000 * 1.025 ** (3 / 12));
  near(flow(res, M(2028, 3), 'income.sp'), 1000 * 1.025 ** (3 / 12));
  near(flow(res, M(2028, 4), 'income.sp'), 1000 * 1.025 ** (15 / 12));
});

test('the State Pension default is the full new State Pension', () => {
  const res = run(resolve({ household: { startMonth: { y: 2027, m: 4 }, rates: ZERO, reserve: { mode: 'off' }, outgoingsTable: nothing },
    people: [{ id: 'you', dob: { y: 1959, m: 1, d: 1 }, sex: 'male', isaUsedThisYear: 0 }] }));
  near(yearOf(res, '2027-28')['income.sp'], 12547.60);
});

test('fill allowance: a pension in payment reduces the planned draw', () => {
  const res = run(inputs({ dob: { y: 1960, m: 1, d: 1 }, sp: 6000, db: { amount: 3000 }, dc: { pot: 500000 } }));
  const y = yearOf(res, '2028-29');
  near(y['dc.planned'], (12570 - 9000) / 0.75);
  near(y['tax.income'] ?? 0, 0);
});

test('fill allowance: a pension starting later in the tax year is allowed for from April', () => {
  // DB from October 2029 (age 60): 6 months of £7,200 × 80% = £2,880 in 2029-30.
  const res = run(inputs({ dob: { y: 1969, m: 10, d: 15 }, db: { amount: 7200, startAge: 60 }, dc: { pot: 500000 } }));
  near(flow(res, M(2029, 4), 'dc.planned'), (12570 - 2880) / 12 / 0.75);
  near(yearOf(res, '2029-30')['dc.planned'], (12570 - 2880) / 0.75);
  near(yearOf(res, '2029-30')['tax.income'] ?? 0, 0);
});

test('DB already in payment before the start: the entered amount is what is paid (owner)', () => {
  const res = run(inputs({ dob: { y: 1965, m: 1, d: 15 }, db: { amount: 9000, startAge: 60 } }));
  near(12 * flow(res, M(2027, 4), 'income.db'), 9000);
});

test('first year: a pension counts in the earlier months only from when it started (owner)', () => {
  const tax = (dob) => yearOf(run(inputs({ start: { y: 2027, m: 1 }, dob, sp: 12000, work: { salary: 40000, retireAge: 70 } })), '2026-27')['tax.income'];
  near(tax({ y: 1960, m: 9, d: 10 }), 5686 * 11000 / 41000);  // State Pension from March: none earlier
  near(tax({ y: 1960, m: 6, d: 15 }), 6886 * 13000 / 47000);  // from September: four earlier months
  near(tax({ y: 1959, m: 1, d: 15 }), 8232 * 13000 / 52000);  // all nine earlier months
});
