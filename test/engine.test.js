// test/engine.test.js — engine skeleton, horizon, opening balances, modes.
// Version 0.3, 13 December 2026 (stage 4: the couple case has no salary, as two-person surplus routing is stage 7).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from '../src/schema/validate.js';
import { run } from '../src/engine/run.js';
import { annualRows } from '../src/output/annual.js';
import { monthIndex } from '../src/core/clock.js';

const fixture = JSON.parse(readFileSync(new URL('./fixtures/single.json', import.meta.url)));

test('single person: horizon, opening balances equal the inputs', () => {
  const res = run(resolve(fixture));
  assert.equal(res.horizon.startMonth, monthIndex(2027, 1));
  assert.equal(res.horizon.endMonth, monthIndex(2076, 6)); // month containing the 100th birthday, not modelled
  assert.equal(res.monthly.length, res.horizon.months);
  assert.equal(res.opening['you:taxable'], 30000);
  assert.equal(res.opening['you:cashIsa'], 50000);
  assert.equal(res.opening['you:dc'], 300000);
  assert.equal(res.opening['household:house'], 400000);
  assert.equal(res.monthly[0].taxYear, '2026-27');
  assert.equal(res.monthly.at(-1).ages.you.years, 99);
});

test('couple: the projection ends when the younger person reaches the end age', () => {
  const raw = structuredClone(fixture);
  raw.household.includeSpouse = true;
  delete raw.people[0].work;
  raw.people.push({ id: 'spouse', dob: { y: 1980, m: 3, d: 1 }, sex: 'female', isaUsedThisYear: 0 });
  const res = run(resolve(raw));
  assert.equal(res.horizon.endMonth, monthIndex(2080, 3));
  assert.ok('spouse:dc' in res.monthly[0].balances);
});

test('summary mode gives the same year-end balances as detail mode', () => {
  const inputs = resolve(fixture);
  const d = annualRows(run(inputs).monthly), s = annualRows(run(inputs, { mode: 'summary' }).monthly);
  assert.equal(s.length, d.length);
  assert.deepEqual(s.map((r) => r.balances), d.map((r) => r.balances));
  assert.equal(run(inputs, { mode: 'summary' }).postings, undefined);
});

test('the engine applies phase postings through the ledger and checks the invariant every month', () => {
  const inputs = resolve(fixture);
  const spendTooMuch = { cashPool: () => [{ from: 'you:taxable', to: 'ext:spend', amount: 1000, type: 'spend.outgoings', owner: 'household' }] };
  assert.throws(() => run(inputs, { phases: spendTooMuch }), /you:taxable below zero/);
  const res = run(inputs, { phases: { cashPool: () => [{ from: 'ext:income', to: 'you:taxable', amount: 10, type: 'income.interest', owner: 'you' }] } });
  assert.equal(res.postings.length, res.horizon.months);
});
