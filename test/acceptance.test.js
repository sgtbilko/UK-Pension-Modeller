// test/acceptance.test.js — stage 14: spec section 10 items that no earlier test covered (the mapping is in docs/STATUS.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from '../src/schema/validate.js';
import { run } from '../src/engine/run.js';
import { monthIndex as M } from '../src/core/clock.js';
import { yearTable } from '../src/output/table.js';
import { inBasis } from '../src/output/display.js';
import { createStore } from '../src/ui/store.js';
import { DECADES, CATEGORIES } from '../src/schema/inputs.js';

const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
const ZERO = { inflation: 0, salaryGrowth: 0, cash: 0, sharesIsa: 0, pension: 0, house: 0, ltm: 0 };
const table = (total) => Object.fromEntries(DECADES.map((d) => [d, Object.fromEntries(CATEGORIES.map((c) => [c.id, c.id === 'bills' ? total : 0]))]));
const person = (over = {}) => ({ id: 'you', dob: { y: 1976, m: 6, d: 15 }, sex: 'male', isaUsedThisYear: 0, statePension: { amount: 0 }, ...over });

test('invariant: with inflation 0% and growth 0% the real and nominal views are identical, in the table and the monthly flows', () => {
  const inputs = resolve({ household: { startMonth: { y: 2027, m: 1 }, rates: ZERO, reserve: { mode: 'off' } },
    people: [person({ savings: { taxable: 30000, cashIsa: 50000, sharesIsa: 20000 }, dc: { pot: 300000 }, work: { salary: 60000 } })] });
  const res = run(inputs);
  assert.deepEqual(yearTable(res.monthly, 'today'), yearTable(res.monthly, 'actual'));
  assert.ok(res.monthly.every((r) => r.priceIndex === 1));
});

test('display: in today\'s money a monthly outgoings total is unchanged across an age band, and rises with prices in actual values', () => {
  const res = run(resolve({ household: { startMonth: { y: 2027, m: 1 }, reserve: { mode: 'off' } },
    people: [person({ savings: { taxable: 5e6 } })] }));
  // born 15 June 1976: the 50s column runs from June 2026 to May 2036, so 2027-01 to 2036-05 is one band
  const band = res.monthly.filter((r) => r.month < M(2036, 6));
  const today = band.map((r) => inBasis(r.flows['spend.outgoings'], r.priceIndex, 'today'));
  today.forEach((v) => near(v, today[0], 1e-6));
  assert.ok(band.at(-1).flows['spend.outgoings'] > band[0].flows['spend.outgoings'] * 1.2, 'actual values rise with prices');
});

test('defaults: with care off the table gives about £3,333 a month (today\'s money) both sides of the 80th birthday (spec 4.20)', () => {
  const res = run(resolve({ household: { startMonth: { y: 2027, m: 1 }, reserve: { mode: 'off' }, care: { enabled: false }, equityRelease: { downsize: false } },
    people: [person({ savings: { taxable: 5e6 } })] }));
  const t = (y, m) => { const r = res.monthly[M(y, m) - res.horizon.startMonth]; return inBasis(r.flows['spend.outgoings'], r.priceIndex, 'today'); };
  near(t(2056, 5), 40000 / 12, 0.01); // 79 years 11 months
  near(t(2056, 6), 40000 / 12, 0.01); // the month containing the 80th birthday
});

test('spec 4.10 correction (v0.17): turning on a lifetime mortgage can only delay, never bring forward, funds exhausted', () => {
  const base = (er) => run(resolve({ household: { startMonth: { y: 2027, m: 1 }, rates: ZERO, reserve: { mode: 'off' }, care: { enabled: false }, outgoingsTable: table(30000),
    house: { value: 400000 }, equityRelease: { downsize: false, ...er } }, people: [person({ dob: { y: 1962, m: 6, d: 15 }, savings: { taxable: 60000 }, work: { retireAge: 70 } })] }));
  const off = base(undefined), on = base({ lifetimeMortgage: true, ltmTrigger: 'auto' });
  assert.ok(off.markers.fundsExhausted !== null, 'without the facility the funds run out');
  assert.ok(on.markers.fundsExhausted === null || on.markers.fundsExhausted >= off.markers.fundsExhausted);
  assert.ok(on.markers.fundsExhausted === null || on.markers.fundsExhausted > off.markers.fundsExhausted, 'and with it, later (or never)');
});

test('dates: nothing is recorded before the start date; the first month has one month of growth only', () => {
  const res = run(resolve({ household: { startMonth: { y: 2027, m: 1 }, rates: { ...ZERO, cash: 0.035 }, reserve: { mode: 'off' } },
    people: [person({ savings: { taxable: 100000 } })] }));
  assert.ok(res.monthly.every((r) => r.month >= M(2027, 1)));
  assert.equal(res.monthly[0].month, M(2027, 1));
  const g = res.monthly[0].flows.growth ?? 0;
  near(g + (res.monthly[0].flows['income.interest'] ?? 0), 100000 * (1.035 ** (1 / 12) - 1), 0.05);
});

test('outgoings: values in hidden columns survive a save and load (spec 10)', async () => {
  const NOW = new Date(2026, 11, 20);
  const a = createStore(NOW);
  await a.set('you', 'dob', { y: 1976, m: 6, d: 15 }); await a.set('you', 'sex', 'male'); await a.set('you', 'isaUsedThisYear', 0);
  await a.set('household', 'outgoingsTable.20s.bills', 1234);
  const text = a.settingsText(NOW);
  const b = createStore(NOW);
  await b.loadSettingsText(text, 'saved.json');
  assert.equal(b.get('household', 'outgoingsTable.20s.bills'), 1234);
  assert.equal(JSON.parse(b.settingsText(NOW)).values['household.outgoingsTable.20s.bills'].value, 1234);
});
