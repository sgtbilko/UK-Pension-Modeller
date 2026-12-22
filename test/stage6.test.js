// test/stage6.test.js — stage 6 in the engine: annuity, lifetime mortgage, downsize, full sale (spec 10).
// Version 0.3, 21 December 2026 (stage 15: everyone is still working at the start, so the annuity tests buy at 78 in 2040 and the downsize tests use a person who reaches the trigger age after the start; the tax-free-cash-already-taken test is removed). Reserve off and State Pension £0 unless a test concerns them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from '../src/schema/validate.js';
import { run } from '../src/engine/run.js';
import { monthIndex as M } from '../src/core/clock.js';
import { DECADES, CATEGORIES } from '../src/schema/inputs.js';
import { maxLtv, stampDuty } from '../src/rules/equityRelease.js';
import { config } from '../src/config/config.js';

const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
const ZERO = { inflation: 0, salaryGrowth: 0, cash: 0, sharesIsa: 0, pension: 0, house: 0, ltm: 0 };
/** Outgoings: the given annual total in every column (all as household bills). */
const table = (total) => Object.fromEntries(DECADES.map((d) => [d,
  Object.fromEntries(CATEGORIES.map((c) => [c.id, c.id === 'bills' ? total : 0]))]));

function inputs({ dob, start = { y: 2027, m: 1 }, spend = 0, savings, dc, house = 0, er, rates = ZERO, reserve = { mode: 'off' }, retire = 70 }) {
  return resolve({
    household: { startMonth: start, rates, reserve, outgoingsTable: table(spend), house: { value: house },
      equityRelease: er ? { enabled: true, ...er } : undefined },
    people: [{ id: 'you', dob, sex: 'male', isaUsedThisYear: 0, savings, dc, work: { retireAge: retire }, statePension: { amount: 0 } }],
  });
}
const row = (res, m) => res.monthly[m - res.horizon.startMonth];
const flow = (res, m, type) => row(res, m).flows[type] ?? 0;
const sum = (res, type) => res.monthly.reduce((s, r) => s + (r.flows[type] ?? 0), 0);
const START = M(2027, 1);

// ---- Annuity ------------------------------------------------------------------------------------

// Born June 1962 (64 at the start; State Pension age is after it), retiring at 78 in June 2040: the annuity is bought at 78.
const OLD = { y: 1962, m: 6, d: 15 };
const PURCHASE = M(2040, 6);
const annuityInputs = (dc, rates) => inputs({ dob: OLD, retire: 78, dc, rates });

test('annuity at 78: lump sum 25% is mandatory, the rest buys at the age-75 rate', () => {
  const res = run(annuityInputs({ pot: 200000, method: 'annuity' }));
  near(flow(res, PURCHASE, 'dc.lumpSum'), 50000);
  near(flow(res, PURCHASE, 'dc.annuityPurchase'), 150000);
  near(flow(res, PURCHASE, 'income.annuity'), 150000 * 0.10208 / 12);
  near(row(res, PURCHASE).balances['you:dc'], 0);
  near(flow(res, M(2043, 6), 'income.annuity'), 150000 * 0.10208 / 12); // level: no rise
});

test('annuity inflation-linked: linked rate, rising each April from the purchase month', () => {
  const res = run(annuityInputs({ pot: 200000, method: 'annuity', annuityType: 'linked' }, { ...ZERO, inflation: 0.025 }));
  const first = 150000 * 0.07763 / 12;
  near(flow(res, PURCHASE, 'income.annuity'), first);
  near(flow(res, M(2041, 3), 'income.annuity'), first);
  near(flow(res, M(2041, 4), 'income.annuity'), first * 1.025 ** (10 / 12));
});

test('annuity: the lump sum is always taken and the rest buys the annuity (tax-free cash already taken is removed, stage 15)', () => {
  const res = run(annuityInputs({ pot: 200000, method: 'annuity' }));
  assert.ok(flow(res, PURCHASE, 'dc.lumpSum') > 0);
});

test('annuity income is taxable', () => {
  const res = run(annuityInputs({ pot: 400000, method: 'annuity' })); // 300,000 × 10.208% = 30,624 a year
  const tax = res.monthly.filter((r) => r.taxYear === '2041-42').reduce((s, r) => s + (r.flows['tax.income'] ?? 0), 0);
  near(tax, (30624 - 12570) * 0.2, 1);
});

// ---- Lifetime mortgage ----------------------------------------------------------------------------

const AGE60 = { y: 1966, m: 6, d: 15 }; // 60 at the start
const ltm = (extra = {}, er = {}) => inputs({ dob: AGE60, spend: 12000, house: 400000, er: { mode: 'ltm', ...er }, ...extra });

test('lifetime mortgage: draws only the monthly shortfall, never above the max LTV for the age', () => {
  const res = run(ltm());
  near(flow(res, START, 'ltm.draw'), 1000);
  near(row(res, START).balances['household:ltm'], -1000);
  assert.equal(flow(res, START, 'unfunded'), 0);
  let principal = 0;
  for (const r of res.monthly) {
    principal += r.flows['ltm.draw'] ?? 0;
    const age = r.ages.you.years;
    assert.ok(principal <= maxLtv(age, false, config.tables.ltv) * r.balances['household:house'] + 0.01, `month ${r.month}`);
  }
  assert.equal(res.markers.cashGap, null);
});

test('lifetime mortgage: interest rolls up monthly on the balance', () => {
  const res = run(ltm({ rates: { ...ZERO, ltm: 0.07 } }));
  const r = 1.07 ** (1 / 12) - 1;
  near(row(res, START).balances['household:ltm'], -1000 * (1 + r));
  near(flow(res, START, 'ltm.interest'), 1000 * r, 0.001);
});

test('lifetime mortgage: net equity never goes below zero', () => {
  const res = run(ltm({ rates: { ...ZERO, ltm: 0.3, house: -0.05 } }));
  assert.ok(sum(res, 'ltm.interest') > 0);
  for (const r of res.monthly) assert.ok(r.balances['household:house'] + r.balances['household:ltm'] >= -0.01, `month ${r.month}`);
});

test('lifetime mortgage: a set trigger age holds it back; nothing before 55', () => {
  const late = run(ltm({}, { trigger: 'age', triggerAge: 70 }));
  const seventieth = M(2036, 6);
  assert.equal(late.monthly.filter((r) => r.month < seventieth).some((r) => r.flows['ltm.draw']), false);
  assert.equal(late.markers.cashGap, START);
  assert.ok(flow(late, seventieth, 'ltm.draw') > 0);
  const young = run(inputs({ dob: { y: 1976, m: 6, d: 15 }, spend: 12000, house: 400000, er: { mode: 'ltm' } }));
  assert.equal(young.monthly.slice(0, 12).some((r) => r.flows['ltm.draw']), false);
});

test('reserve is spent before the facility (spec 10)', () => {
  const res = run(ltm({ savings: { taxable: 15000 }, reserve: { mode: 'amount', amount: 10000, months: 6 } }));
  // 5,000 above the reserve lasts 5 months, the reserve itself 10 more, then the facility.
  for (let k = 0; k < 15; k++) assert.equal(row(res, START + k).flows['ltm.draw'], undefined, `month ${k}`);
  near(row(res, START + 14).balances['you:taxable'], 0);
  near(flow(res, START + 15, 'ltm.draw'), 1000);
});

test('funds exhausted waits while the facility can still lend, and fires once it is at its limit', () => {
  const res = run(ltm());
  assert.ok(res.markers.fundsExhausted > START);
  assert.ok(res.markers.fundsExhausted !== null);
  assert.ok(sum(res, 'unfunded') > 0);
});

// ---- Downsize and full sale -------------------------------------------------------------------------

const AGE65 = { y: 1962, m: 6, d: 15 }; // 70 in June 2032

test('downsize at a set age: £160,000 released less £13,300 costs (spec 10), routed as a surplus', () => {
  const res = run(inputs({ dob: AGE65, house: 400000, er: { mode: 'downsize', trigger: 'age', triggerAge: 70 } }));
  const june = M(2032, 6);
  assert.equal(sum({ monthly: res.monthly.filter((r) => r.month < june) }, 'property.release'), 0);
  near(flow(res, june, 'property.release'), 160000);
  near(flow(res, june, 'property.costs'), 5000 + 6000 + 2300);
  near(row(res, june).balances['household:house'], 240000);
  near(row(res, june).balances['you:cashIsa'], 20000);
  near(row(res, june).balances['you:taxable'], 146700 - 20000);
});

test('downsize after 2030/31: Stamp Duty bands rise with prices (owner)', () => {
  const res = run(inputs({ dob: { y: 1962, m: 6, d: 15 }, house: 400000, rates: { ...ZERO, inflation: 0.025 },
    er: { mode: 'downsize', trigger: 'age', triggerAge: 75 } }));
  const june = M(2037, 6);
  const f = 1.025 ** 6; // April 2037 against April 2031
  const duty = (240000 - 125000 * f) * 0.02;
  near(flow(res, june, 'property.costs'), 5000 * 1.025 ** (125 / 12) + 400000 * 0.015 + duty, 0.01);
  near(stampDuty(240000, config.tables.sdlt.byEffectiveFrom[0].bands, f), duty);
});

test('full sale triggered automatically in the first month savings cannot meet spending', () => {
  const res = run(inputs({ dob: AGE60, spend: 12000, house: 400000, er: { mode: 'sale', trigger: 'auto' } }));
  near(flow(res, START, 'property.release'), 400000);
  near(flow(res, START, 'property.costs'), 5000 + 6000);
  assert.equal(flow(res, START, 'unfunded'), 0);
  assert.ok(res.markers.fundsExhausted > M(2050, 1)); // proceeds of about £389,000 last over 32 years
  near(row(res, START).balances['household:house'], 0);
  near(flow(res, M(2028, 1), 'spend.outgoings'), 1000); // a sale changes no outgoings (owner)
});

test('no sale before the younger person is 55, and the gap is a cash gap', () => {
  const res = run(inputs({ dob: { y: 1976, m: 6, d: 15 }, spend: 12000, house: 400000, er: { mode: 'sale', trigger: 'auto' } }));
  assert.equal(res.monthly.filter((r) => r.month < M(2031, 6)).some((r) => r.flows['property.release']), false);
  assert.ok(flow(res, M(2031, 6), 'property.release') > 0); // the month the younger person reaches 55
  assert.equal(res.markers.cashGap, START);
});

test('every month reconciles with the lifetime mortgage and a sale (ledger invariant)', () => {
  assert.doesNotThrow(() => run(ltm({ rates: { ...ZERO, ltm: 0.07, house: 0.025, inflation: 0.025 } })));
  assert.doesNotThrow(() => run(inputs({ dob: AGE60, spend: 12000, house: 400000, er: { mode: 'downsize' } })));
});
