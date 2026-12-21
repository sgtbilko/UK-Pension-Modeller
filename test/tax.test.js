// test/tax.test.js — stage 3: income tax, savings tax, NI, State Pension age, first tax year (spec 10).
// Version 0.1, 13 December 2026. Salary is added to the engine in stage 4, so pay is injected here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from '../src/schema/validate.js';
import { run, PHASES } from '../src/engine/run.js';
import { annualRows } from '../src/output/annual.js';
import { incomeTax } from '../src/rules/incomeTax.js';
import { monthlyNi } from '../src/rules/ni.js';
import { statePensionDate } from '../src/rules/statePension.js';
import { addIncome } from '../src/model/state.js';
import { monthIndex as M, ymOf } from '../src/core/clock.js';
import { config } from '../src/config/config.js';
import { DECADES, CATEGORIES } from '../src/schema/inputs.js';

const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
const R26 = config.rules.byTaxYear['2026-27'];
const R27 = config.rules.byTaxYear['2027-28'];
const due = (nonSavings, savings = 0, rules = R26) => incomeTax({ nonSavings, savings }, rules).due;

const ZERO = { inflation: 0, salaryGrowth: 0, cash: 0, sharesIsa: 0, pension: 0, house: 0, ltm: 0 };
const nothing = Object.fromEntries(DECADES.map((d) => [d, Object.fromEntries(CATEGORIES.map((c) => [c.id, 0]))]));

function inputs({ start = { y: 2027, m: 4 }, dob = { y: 1976, m: 6, d: 15 }, savings, soFar, outgoingsTable = nothing, rates = ZERO, work } = {}) {
  return resolve({
    household: { startMonth: start, rates, reserve: { mode: 'off' }, outgoingsTable },
    people: [{ id: 'you', dob, sex: 'male', isaUsedThisYear: 0, savings, soFar, work }],
  });
}

/** Pays taxable, NIable income each month: pay(month) → amount, or { amount, oneOff }. */
const paid = (pay) => ({ ...PHASES, income: (state, ctx) => {
  const postings = PHASES.income(state, ctx);
  const got = pay(state.month);
  const { amount, oneOff = false } = typeof got === 'number' ? { amount: got } : got;
  if (amount > 0) {
    addIncome(state.persons.you, { nonSavings: amount, niPay: oneOff ? 0 : amount, oneOff });
    postings.push({ from: 'ext:income', to: 'household:cash', amount, type: 'income.salary', owner: 'you' });
  }
  return postings;
} });
const flow = (res, month, type) => res.monthly[month - res.horizon.startMonth].flows[type] ?? 0;
const yearOf = (res, label) => annualRows(res.monthly).find((y) => y.taxYear === label).flows;

test('spec examples: allowance, basic and higher rate, State Pension alone', () => {
  assert.equal(due(12570), 0);
  near(due(50270), 7540);
  near(due(60000), 11432);
  assert.equal(due(12547.60), 0);
  near(due(13036.40, 0, R27), 93.28);
});

test('taper and additional rate', () => {
  near(due(110000), 33432);
  near(due(125140), 42516);
  near(due(150000), 53703);
});

test('savings: starting rate and personal savings allowance by band, at the year\'s rates', () => {
  assert.equal(due(12570, 6000), 0);            // £5,000 starting rate + £1,000 allowance
  near(due(17570, 2000), 1000 + 200);           // starting rate used up
  near(due(17570, 2000, R27), 1000 + 240);
  near(due(60000, 1000, R27), 11432 + 500 * 0.44);
  near(due(150000, 1000, R27), 53703 + 1000 * 0.49);
  assert.equal(due(0, 18570), 0);               // unused allowance covers savings
});

test('NI per monthly pay period', () => {
  near(12 * monthlyNi(50270 / 12, R26), 3016, 1);
  near(monthlyNi(3750 + 10000, R26), 442.50);   // April with a £10,000 bonus on £45,000
  assert.equal(monthlyNi(1000, R26), 0);
});

test('State Pension age from date of birth (spec 10)', () => {
  const at = (y, m, d) => statePensionDate({ y, m, d }, config.tables.statePensionAge);
  assert.deepEqual(at(1960, 4, 15), { y: 2026, m: 5, d: 15 });
  assert.deepEqual(at(1960, 9, 10), { y: 2027, m: 3, d: 10 });
  assert.deepEqual(at(1961, 3, 5), { y: 2028, m: 2, d: 5 });
  assert.equal(at(1966, 7, 1).y, 2033);
  assert.deepEqual(at(1977, 4, 15), { y: 2044, m: 5, d: 6 });
  assert.deepEqual(at(1978, 3, 20), { y: 2046, m: 3, d: 6 });
  assert.equal(at(1980, 2, 3).y, 2048);
});

test('steady pay: an even charge each month, adding to the annual figure', () => {
  const res = run(inputs(), { phases: paid(() => 5000) });
  near(flow(res, M(2027, 4), 'tax.income'), 11432 / 12);
  near(yearOf(res, '2027-28')['tax.income'], 11432);
});

test('a bonus is settled to the exact annual liability by March; April NI is per period', () => {
  const res = run(inputs(), { phases: paid((m) => 3750 + (ymOf(m).m === 4 ? 10000 : 0)) });
  near(yearOf(res, '2027-28')['tax.income'], due(55000));
  near(flow(res, M(2027, 4), 'tax.ni'), 442.50);
});

test('true-up: lumpy income is charged exactly, with refunds netted off', () => {
  const res = run(inputs({ savings: { taxable: 500000 } }),
    { phases: paid((m) => ({ 4: 60000, 9: 2000, 3: 500 }[ymOf(m).m] ?? 0)) });
  near(yearOf(res, '2027-28')['tax.income'], due(62500));
  assert.ok(flow(res, M(2027, 9), 'tax.income') < 0 || flow(res, M(2027, 5), 'tax.income') < 0, 'a refund shows as negative');
});

test('no NI from the month containing State Pension age', () => {
  const res = run(inputs({ start: { y: 2027, m: 1 }, dob: { y: 1960, m: 9, d: 10 }, work: { retireAge: 70 } }), { phases: paid(() => 4000) });
  assert.ok(flow(res, M(2027, 2), 'tax.ni') > 0);
  assert.equal(flow(res, M(2027, 3), 'tax.ni'), 0);
  assert.ok(flow(res, M(2027, 3), 'tax.income') > 0);
});

test('first year, no "so far" figures: full-year liability at the run rate × 3/12', () => {
  const res = run(inputs({ start: { y: 2027, m: 1 } }), { phases: paid(() => 40000 / 12) });
  for (const m of [1, 2, 3]) near(flow(res, M(2027, m), 'tax.income'), due(40000) / 12);
});

test('first year with "so far" figures (spec 10): £1,371.50 for January to March', () => {
  const res = run(inputs({ start: { y: 2027, m: 1 }, soFar: { income: 30000, taxPaid: 4114.50 } }), { phases: paid(() => 40000 / 12) });
  near(yearOf(res, '2026-27')['tax.income'], 1371.50);
});

test('first year: a one-off is not scaled up in the estimate of earlier income', () => {
  const res = run(inputs({ start: { y: 2027, m: 1 } }),
    { phases: { ...PHASES, income: (state, ctx) => {
      const regular = state.month <= M(2027, 3) ? 40000 / 12 : 0;
      const postings = paid(() => regular).income(state, ctx);
      if (state.month === M(2027, 2)) {
        addIncome(state.persons.you, { nonSavings: 9000, oneOff: true });
        postings.push({ from: 'ext:income', to: 'household:cash', amount: 9000, type: 'income.salary', owner: 'you' });
      }
      return postings;
    } } });
  // earlier 9 months at £3,333.33 = £30,000; modelled £19,000
  near(yearOf(res, '2026-27')['tax.income'], due(49000) * 19000 / 49000);
});

test('first year: an April start has no earlier months', () => {
  const res = run(inputs({ soFar: { income: 30000, taxPaid: 4000 } }), { phases: paid(() => 5000) });
  near(yearOf(res, '2027-28')['tax.income'], 11432);
});

test('interest on taxable savings is taxed and paid from the household', () => {
  const res = run(inputs({ savings: { taxable: 600000 }, rates: { ...ZERO, cash: 0.04 } }));
  const year = yearOf(res, '2027-28');
  assert.ok(year['tax.income'] > 0);
  near(year['tax.income'], due(0, year['income.interest'], R27));
});

test('tax with no cash is met from savings in the usual order', () => {
  const res = run(inputs({ savings: { cashIsa: 30000 } }), { phases: { ...PHASES, income: (state) => {
    if (state.month === M(2027, 4)) addIncome(state.persons.you, { nonSavings: 60000 });
    return [];
  } } });
  near(yearOf(res, '2027-28')['fund.withdraw'] - yearOf(res, '2027-28')['route.surplus'], due(60000), 1);
});
