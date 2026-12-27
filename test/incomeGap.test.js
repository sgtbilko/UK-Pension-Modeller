// test/incomeGap.test.js — spec 4.1a: spending that income and savings cannot cover before the first retirement.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from '../src/schema/validate.js';
import { run } from '../src/engine/run.js';
import { incomeGap } from '../src/output/incomeGap.js';
import { createStore } from '../src/ui/store.js';
import { DECADES, CATEGORIES } from '../src/schema/inputs.js';

const ZERO = { inflation: 0, salaryGrowth: 0, cash: 0, sharesIsa: 0, pension: 0, house: 0, ltm: 0 };
const table = (total) => Object.fromEntries(DECADES.map((d) => [d, Object.fromEntries(CATEGORIES.map((c) => [c.id, c.id === 'bills' ? total : 0]))]));
const person = (id, over = {}) => ({ id, dob: { y: 1970, m: 6, d: 15 }, sex: 'male', isaUsedThisYear: 0, statePension: { amount: 0 }, ...over });
const model = (people, household = {}) => {
  const inputs = resolve({ household: { startMonth: { y: 2027, m: 4 }, rates: ZERO, reserve: { mode: 'off' },
    outgoingsTable: table(24000), includeSpouse: people.length > 1, ...household }, people });
  return { inputs, result: run(inputs) };
};
const gapOf = (m) => incomeGap(m.inputs, m.result, 'today');
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} vs ${b}`);

// Born June 1970, retiring at 60: retires June 2030, after 38 months from April 2027.
test('income gap: no salary and no savings is short by every month of spending before retirement, by tax year', () => {
  const g = gapOf(model([person('you', { work: { retireAge: 60 } })]));
  assert.deepEqual(g.years.map((y) => y.taxYear), ['2027-28', '2028-29', '2029-30', '2030-31']);
  g.years.slice(0, 3).forEach((y) => near(y.amount, 24000));
  near(g.years[3].amount, 4000); // April and May 2030 only
  near(g.total, 76000);
  assert.match(g.text, /^Before you retire, .*4 tax years from 2027-28 to 2030-31: £76,000 short/);
});

test('income gap: none while savings cover the difference, even though pay is below spending', () => {
  assert.equal(gapOf(model([person('you', { work: { retireAge: 60 }, savings: { taxable: 76000 } })])), null);
  const g = gapOf(model([person('you', { work: { retireAge: 60 }, savings: { taxable: 74000 } })]));
  near(g.total, 2000);
  assert.match(g.text, /in 2030-31: £2,000 short/);
});

test('income gap: a shortfall that starts only after retirement is not reported', () => {
  const m = model([person('you', { work: { retireAge: 58, salary: 60000 } })]);
  assert.ok(m.result.unfundedTotal.real > 0, 'the run does fall short later');
  assert.equal(gapOf(m), null);
});

test('income gap: one-off dated items count', () => {
  const g = gapOf(model([person('you', { work: { retireAge: 60 }, savings: { taxable: 76000 } })],
    { datedItems: [{ id: 'a', name: 'Car', type: 'oneoff', amount: 5000, startMonth: { y: 2028, m: 1 } }] }));
  near(g.total, 5000);
});

test('income gap: a couple is checked only to the first retirement', () => {
  // You retire June 2030; the spouse carries on, with no pay, to June 2040.
  const g = gapOf(model([person('you', { work: { retireAge: 60 } }), person('spouse', { work: { retireAge: 70 } })]));
  near(g.total, 76000);
  assert.match(g.text, /^Before the first of you retires/);
});

test('income gap: shown on Results and not by the example household', async () => {
  const s = createStore(new Date(2026, 11, 24));
  await s.loadExample();
  assert.equal(s.view().headline.incomeGap, null);
  for (const id of ['you', 'spouse']) { await s.set(id, 'work.eeContrib', 0); await s.set(id, 'work.salary', 0); }
  await s.set('you', 'savings.taxable', 0); await s.set('you', 'savings.cashIsa', 0); await s.set('you', 'savings.sharesIsa', 0);
  await s.set('spouse', 'savings.taxable', 0); await s.set('spouse', 'savings.cashIsa', 0); await s.set('spouse', 'savings.sharesIsa', 0);
  assert.match(s.view().headline.incomeGap.text, /^Before the first of you retires/);
});
