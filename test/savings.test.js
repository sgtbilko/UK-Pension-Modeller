// test/savings.test.js — stage 2: savings engine, outgoings, shortfalls, markers, cash reserve.
// Version 0.2, 14 December 2026. The reserve is on by default, so tests that do not concern it switch it off.
// State Pension is off too (stage 5), except in the default-rates invariant.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve, validate } from '../src/schema/validate.js';
import { run, PHASES } from '../src/engine/run.js';
import { annualRows } from '../src/output/annual.js';
import { routeSurplus } from '../src/strategy/routing.js';
import { reserveAmount } from '../src/strategy/funding.js';
import { monthOutgoings, decadeKey } from '../src/engine/phases/cashPool.js';
import { monthIndex as M } from '../src/core/clock.js';
import { DECADES, CATEGORIES } from '../src/schema/inputs.js';

const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
const ZERO = { inflation: 0, salaryGrowth: 0, cash: 0, sharesIsa: 0, pension: 0, house: 0, ltm: 0 };
/** A table with the given annual total in every decade (or per decade). */
const table = (total) => Object.fromEntries(DECADES.map((d) => [d,
  Object.fromEntries(CATEGORIES.map((c) => [c.id, c.id === 'bills' ? (typeof total === 'function' ? total(d) : total) : 0]))]));

function inputs({ savings, dc = 0, isaUsed = 0, dob = { y: 1976, m: 6, d: 15 }, work, ...household } = {}) {
  return resolve({
    household: { startMonth: { y: 2027, m: 1 }, rates: ZERO, reserve: { mode: 'off' }, care: { enabled: false }, equityRelease: { downsize: false }, ...household },
    people: [{ id: 'you', dob, sex: 'male', isaUsedThisYear: isaUsed, savings, dc: { pot: dc }, work, statePension: { amount: 0 } }],
  });
}
const START = M(2027, 1);
const row = (res, month) => res.monthly[month - res.horizon.startMonth];
const bal = (r, type) => r.balances[`you:${type}`];
const cash = (r) => bal(r, 'taxable') + bal(r, 'cashIsa');
/** Adds money to the household cash pool in one month. */
const paying = (month, amount) => ({ ...PHASES, income: (state, ctx) => [...PHASES.income(state, ctx),
  ...(state.month === month ? [{ from: 'ext:income', to: 'household:cash', amount, type: 'income.salary', owner: 'you' }] : [])] });

test('routing: cash ISA first, then taxable once the allowance is used; a lower cash limit spills into shares', () => {
  const fresh = () => ({ isaUsed: 0, cashIsaUsed: 0 });
  const full = { isa: 20000, cashIsa: 20000 };
  assert.deepEqual(routeSurplus(20000, full, fresh()), { cashIsa: 20000, sharesIsa: 0, taxable: 0 });
  assert.deepEqual(routeSurplus(25000, full, fresh()), { cashIsa: 20000, sharesIsa: 0, taxable: 5000 });
  assert.deepEqual(routeSurplus(25000, { isa: 20000, cashIsa: 12000 }, fresh()), { cashIsa: 12000, sharesIsa: 8000, taxable: 5000 });
  assert.deepEqual(routeSurplus(20000, full, { isaUsed: 5000, cashIsaUsed: 5000 }), { cashIsa: 15000, sharesIsa: 0, taxable: 5000 });
});

test('a surplus in the engine is routed, and the allowance resets in April', () => {
  const res = run(inputs({ outgoingsTable: table(0) }), { phases: paying(M(2027, 4), 30000) });
  const r = row(res, M(2027, 4));
  assert.equal(bal(r, 'cashIsa'), 20000);
  assert.equal(bal(r, 'taxable'), 10000);
  assert.equal(bal(row(res, M(2028, 4)), 'cashIsa'), 20000); // top-up had no room left until April
  assert.equal(bal(row(res, M(2029, 3)), 'taxable'), 0);     // moved across in March 2029
});

test('March top-up: up to the allowance, limited to the taxable balance', () => {
  const go = (taxable) => run(inputs({ startMonth: { y: 2027, m: 4 }, outgoingsTable: table(0), savings: { taxable } }));
  const a = go(30000), b = go(8000);
  assert.equal(bal(row(a, M(2028, 2)), 'cashIsa'), 0);
  assert.equal(bal(row(a, M(2028, 3)), 'cashIsa'), 20000);
  assert.equal(bal(row(a, M(2028, 3)), 'taxable'), 10000);
  assert.equal(bal(row(b, M(2028, 3)), 'cashIsa'), 8000);
});

test('drawing order: taxable, cash ISA, shares ISA; then unfunded (DC is not drawn yet)', () => {
  const res = run(inputs({ outgoingsTable: table(12000), savings: { taxable: 1500, cashIsa: 1000, sharesIsa: 1000 }, dc: 5000 }));
  const pots = (i) => ['taxable', 'cashIsa', 'sharesIsa', 'dc'].map((t) => Math.round(bal(res.monthly[i], t)));
  assert.deepEqual(pots(0), [500, 1000, 1000, 5000]);
  assert.deepEqual(pots(1), [0, 500, 1000, 5000]);
  assert.deepEqual(pots(2), [0, 0, 500, 5000]);
  assert.deepEqual(pots(3), [0, 0, 0, 5000]);
  near(res.monthly[3].flows.unfunded, 500);
});

test('outgoings column changes in the month of the birthday', () => {
  assert.deepEqual([19, 20, 59, 60, 69, 70, 74, 75, 80, 99, 100, 104].map(decadeKey),
    ['20s', '20s', '50s', '60s', '60s', '70-74', '70-74', '75-79', '80-84', '95-99', '100+', '100+']);
  const res = run(inputs({ dob: { y: 1967, m: 6, d: 15 }, savings: { taxable: 1e7 }, work: { retireAge: 70 },
    outgoingsTable: table((d) => ({ '60s': 36000, '70-74': 30000 }[d] ?? 24000)) }));
  const spend = (m) => row(res, m).flows['spend.outgoings'];
  assert.equal(spend(M(2027, 5)), 2000);
  assert.equal(spend(M(2027, 6)), 3000);
  assert.equal(spend(M(2037, 5)), 3000);
  assert.equal(spend(M(2037, 6)), 2500);
});

test('dated items: annual window, one-off month, linked and fixed', () => {
  const datedItems = [
    { id: 'a', name: 'Care', type: 'annual', amount: 12000, startMonth: { y: 2028, m: 1 }, endMonth: { y: 2030, m: 12 } },
    { id: 'o', name: 'Car', type: 'oneoff', amount: 20000, startMonth: { y: 2030, m: 6 } },
    { id: 'f', name: 'Mortgage', type: 'annual', amount: 6000, inflationLinked: false, startMonth: { y: 2031, m: 1 }, endMonth: { y: 2031, m: 3 } },
  ];
  const res = run(inputs({ datedItems, outgoingsTable: table(0), savings: { taxable: 1e6 } }));
  const dated = (m) => row(res, m).flows['spend.dated'] ?? 0;
  assert.deepEqual([dated(M(2027, 12)), dated(M(2028, 1)), dated(M(2030, 6)), dated(M(2030, 12)), dated(M(2031, 4))], [0, 1000, 21000, 1000, 0]);
  const inflated = run(inputs({ datedItems, outgoingsTable: table(0), savings: { taxable: 1e6 }, rates: { ...ZERO, inflation: 0.025 } }));
  near(row(inflated, M(2028, 1)).flows['spend.dated'], 1025);
  near(row(inflated, M(2031, 1)).flows['spend.dated'], 500);
});

test('outgoings are inflated monthly from the start', () => {
  const res = run(inputs({ savings: { taxable: 1e7 }, rates: { ...ZERO, inflation: 0.025 } }));
  near(res.monthly[0].flows['spend.outgoings'], 40000 / 12);
  near(res.monthly[12].flows['spend.outgoings'], 40000 / 12 * 1.025);
});

test('unfunded total is the sum of the monthly unmet amounts, in both money bases', () => {
  const res = run(inputs({ savings: { taxable: 100000 }, rates: { ...ZERO, inflation: 0.025 } }));
  near(res.unfundedTotal.nominal, res.monthly.reduce((s, r) => s + (r.flows.unfunded ?? 0), 0), 1);
  near(res.unfundedTotal.real, res.monthly.reduce((s, r) => s + (r.flows.unfunded ?? 0) / r.priceIndex, 0), 1);
});

test('funds exhausted fires in the first unmet month, never earlier', () => {
  const res = run(inputs({ outgoingsTable: table(12000), savings: { taxable: 3000 } }));
  assert.equal(res.markers.fundsExhausted, START + 3);
  assert.equal(res.markers.cashGap, null);
});

test('cash gap: money still locked in DC is not funds exhausted', () => {
  const res = run(inputs({ outgoingsTable: table(12000), savings: { taxable: 3000 }, dc: 100000 }));
  assert.equal(res.markers.cashGap, START + 3);
  assert.ok(res.markers.fundsExhausted > M(2033, 6)); // only after DC access, once the pot has gone
});

test('equity release on: a locked house is a cash gap, and exhaustion waits for the release (stage 6, v0.3)', () => {
  const res = run(inputs({ outgoingsTable: table(12000), house: { value: 300000 }, equityRelease: { enabled: true } }));
  assert.equal(res.markers.cashGap, START);
  assert.ok(res.markers.fundsExhausted > M(2031, 6)); // the facility lends to its limit first, so exhaustion comes later
});

test('recovery: a later surplus is routed as normal and the marker stays', () => {
  const res = run(inputs({ outgoingsTable: table(12000) }), { phases: paying(START + 6, 5000) });
  assert.equal(res.markers.fundsExhausted, START);
  assert.equal(bal(row(res, START + 6), 'cashIsa'), 4000);
});

test('growth: 12 months give the annual rate; a fall shows as negative growth', () => {
  const go = (rate) => run(inputs({ outgoingsTable: table(0), savings: { sharesIsa: 10000 }, rates: { ...ZERO, sharesIsa: rate } }));
  near(bal(go(0.05).monthly[11], 'sharesIsa'), 10500);
  const down = go(-0.1);
  near(bal(down.monthly[11], 'sharesIsa'), 9000);
  near(down.monthly.slice(0, 12).reduce((s, r) => s + r.flows.growth, 0), -1000);
});

test('invariant: closing = opening + growth + interest + pension − tax − spending + unfunded, at default rates', () => {
  const res = run(resolve({ household: { startMonth: { y: 2027, m: 1 }, house: { value: 400000 } },
    people: [{ id: 'you', dob: { y: 1976, m: 6, d: 15 }, sex: 'male', isaUsedThisYear: 0,
      savings: { taxable: 200000, cashIsa: 100000, sharesIsa: 100000 }, dc: { pot: 100000 } }] }));
  let total = Object.values(res.opening).reduce((a, b) => a + b, 0);
  for (const r of res.monthly) {
    const f = r.flows;
    total += (f.growth ?? 0) + (f['income.interest'] ?? 0) + (f['income.sp'] ?? 0) - (f['tax.income'] ?? 0)
      - (f['spend.outgoings'] ?? 0) - (f['spend.care'] ?? 0) - (f['property.costs'] ?? 0) + (f.unfunded ?? 0);
    near(Object.values(r.balances).reduce((a, b) => a + b, 0), total);
    near(r.balances['household:cash'], 0);
  }
});

test('summary mode gives the same annual flows, markers and reserve months as detail mode', () => {
  const i = inputs({ savings: { taxable: 90000, sharesIsa: 40000 }, reserve: { mode: 'amount' }, rates: { ...ZERO, inflation: 0.02, cash: 0.03 } });
  const d = run(i), s = run(i, { mode: 'summary' });
  const a = annualRows(d.monthly), b = annualRows(s.monthly);
  for (let k = 0; k < a.length; k++) for (const [key, v] of Object.entries(a[k].flows)) near(b[k].flows[key], v);
  assert.deepEqual(s.markers, d.markers);
  assert.equal(s.reserveBreachMonths, d.reserveBreachMonths);
});

const spec10 = { savings: { taxable: 20000, cashIsa: 80000, sharesIsa: 30000 } };

test('reserve off: taxable and cash ISA are used before shares; no marker or warning', () => {
  const res = run(inputs(spec10));
  near(bal(res.monthly[29], 'sharesIsa'), 30000);
  near(cash(res.monthly[29]), 0);
  assert.equal(res.markers.reserveBreach, null);
  assert.deepEqual(res.warnings, []);
  assert.equal(res.markers.fundsExhausted, START + 39);
});

test('reserve fixed at £50,000 (spec 10): shares before the reserve, breach in month 25, exhausted in month 40', () => {
  const res = run(inputs({ ...spec10, reserve: { mode: 'amount' } }));
  near(cash(res.monthly[14]), 50000);
  near(bal(res.monthly[14], 'sharesIsa'), 30000);
  near(cash(res.monthly[23]), 50000);
  near(bal(res.monthly[23], 'sharesIsa'), 0);
  near(cash(res.monthly[24]), 46666.67);
  assert.equal(res.markers.reserveBreach, START + 24);
  assert.equal(res.markers.fundsExhausted, START + 39);
  assert.deepEqual(res.warnings, [{ code: 'reserveBreach', month: START + 24, detail: { months: res.reserveBreachMonths } }]);
  assert.equal(res.reserveBreachMonths, res.horizon.months - 24);
});

test('reserve: starting below it is a breach from month one, and other money is used first', () => {
  const res = run(inputs({ savings: { taxable: 10000, sharesIsa: 30000 }, reserve: { mode: 'amount' } }));
  assert.equal(res.markers.reserveBreach, START);
  near(cash(res.monthly[0]), 10000);
  near(bal(res.monthly[0], 'sharesIsa'), 30000 - 40000 / 12);
});

test('reserve in months of outgoings: table plus annual dated items; care costs are left out (owner)', () => {
  const setting = { mode: 'months', amount: 50000, months: 6 };
  const ctx = (datedItems) => ({ inputs: inputs({ datedItems }), index: { price: { at: () => 1 } }, horizon: { startMonth: START },
    care: { you: { care: START, move: START + 999, nursing: START + 999 } } });
  const item = { id: 'a', name: 'Care', type: 'annual', amount: 12000, startMonth: { y: 2027, m: 1 }, endMonth: { y: 2027, m: 12 } };
  const state = { month: START, household: { sold: false }, persons: { you: { status: { moved: false } } } };
  const regular = (c) => monthOutgoings(state, c).regular;
  near(reserveAmount(setting, regular(ctx([])), 1), 20000);
  near(reserveAmount(setting, regular(ctx([item])), 1), 26000);
  assert.ok(monthOutgoings(state, ctx([])).total > regular(ctx([])) + 1000, 'care at home is spent but not measured');
});

test('reserve in months: a one-off item does not raise it (owner)', () => {
  const datedItems = [{ id: 'o', name: 'Car', type: 'oneoff', amount: 20000, startMonth: { y: 2027, m: 2 } }];
  const res = run(inputs({ datedItems, savings: { taxable: 100000 }, reserve: { mode: 'months' } }));
  assert.equal(res.markers.reserveBreach, START + 18); // 100,000 less the car and 19 months at 3,333.33 is under 20,000
});

test('reserve fixed amount is in today\'s money', () => {
  near(reserveAmount({ mode: 'amount', amount: 50000, months: 6 }, 0, 1.25), 62500);
  assert.equal(reserveAmount({ mode: 'off', amount: 50000, months: 6 }, 5000, 1.25), 0);
  const res = run(inputs({ savings: { taxable: 50000 }, outgoingsTable: table(0), reserve: { mode: 'amount' }, rates: { ...ZERO, inflation: 0.025 } }));
  assert.equal(res.markers.reserveBreach, START + 1); // level cash falls behind a rising reserve
});

test('reserve inputs: on at £50,000 by default; bad values rejected', () => {
  const raw = { household: { startMonth: { y: 2027, m: 1 } }, people: [{ id: 'you', dob: { y: 1976, m: 6, d: 15 }, sex: 'male', isaUsedThisYear: 0 }] };
  assert.deepEqual(resolve(raw).household.reserve, { mode: 'amount', amount: 50000, months: 6 });
  raw.household.reserve = { mode: 'x', amount: -1, months: -2 };
  assert.deepEqual(validate(raw).errors.map((e) => e.path), ['household.reserve.mode', 'household.reserve.amount', 'household.reserve.months']);
});
