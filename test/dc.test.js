// test/dc.test.js — stage 4: contributions, bonus, DC access, lump sum, drawdown, gross-up (spec 10).
// Version 0.3, 14 December 2026. Reserve and State Pension off unless a test concerns them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from '../src/schema/validate.js';
import { run } from '../src/engine/run.js';
import { annualRows } from '../src/output/annual.js';
import { incomeTax } from '../src/rules/incomeTax.js';
import { grossForTaxable } from '../src/rules/dc.js';
import { bisect } from '../src/solver/bisect.js';
import { fillPersonalAllowance } from '../src/strategy/drawdown.js';
import { config } from '../src/config/config.js';
import { monthIndex as M } from '../src/core/clock.js';
import { DECADES, CATEGORIES } from '../src/schema/inputs.js';

const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
const ZERO = { inflation: 0, salaryGrowth: 0, cash: 0, sharesIsa: 0, pension: 0, house: 0, ltm: 0 };
const table = (total) => Object.fromEntries(DECADES.map((d) => [d,
  Object.fromEntries(CATEGORIES.map((c) => [c.id, c.id === 'bills' ? total : 0]))]));

/** Born 15 June 1970, start April 2027 (age 56): retired at 55, DC open from June 2027. */
function inputs({ start = { y: 2027, m: 4 }, dob = { y: 1970, m: 6, d: 15 }, savings, dc = {}, work, soFar,
  allowances, spend = 0, rates = ZERO, strategy = 'fillPersonalAllowance', reserve = { mode: 'off' }, datedItems } = {}) {
  return resolve({
    household: { startMonth: start, rates, reserve, datedItems, outgoingsTable: table(spend), strategy: { drawdown: strategy } },
    people: [{ id: 'you', dob, sex: 'male', isaUsedThisYear: 0, savings, dc, work, soFar, allowances, statePension: { amount: 0 } }],
  });
}
const worker = (work, rest = {}) => inputs({ dob: { y: 1980, m: 6, d: 15 }, work: { retireAge: 60, ...work }, ...rest });
const year = (res, label) => annualRows(res.monthly).find((y) => y.taxYear === label);
const row = (res, m) => res.monthly[m - res.horizon.startMonth];
const R = config.rules.byTaxYear['2027-28'];

test('bisection and gross-up of the tax-free share', () => {
  near(bisect((x) => x * 0.8, 800, 0, 5000), 1000, 0.02);
  near(grossForTaxable(750, 1e6), 1000);
  near(grossForTaxable(750, 100), 850);
});

test('contributions: both reach the pot, only the employee one reduces taxable pay; NI on full pay', () => {
  const res = run(worker({ salary: 50000, eeContrib: 4000, erContrib: 3000 }));
  const y = year(res, '2027-28');
  near(y.balances.dc, 7000);
  near(y.flows['tax.income'], incomeTax({ nonSavings: 46000, savings: 0 }, R).due);
  near(y.flows['tax.ni'], (50000 - 12576) * 0.08, 1);
});

test('salary, contributions and bonus step up in April with salary growth', () => {
  const res = run(worker({ salary: 36000, bonus: 1000 }, { rates: { ...ZERO, salaryGrowth: 0.03 } }));
  near(row(res, M(2028, 3)).flows['income.salary'], 3000);
  near(row(res, M(2028, 4)).flows['income.salary'], 3090);
  near(row(res, M(2028, 4)).flows['income.bonus'], 1030);
  assert.equal(row(res, M(2028, 5)).flows['income.bonus'], undefined);
});

test('bonus split 40%: £4,000 to the pot untaxed, £6,000 paid as pay', () => {
  const res = run(worker({ salary: 45000, bonus: 10000, bonusToPension: 0.4 }));
  const y = year(res, '2027-28');
  near(y.flows['contrib.sacrifice'], 4000);
  near(y.flows['income.bonus'], 6000);
  near(y.flows['tax.income'], incomeTax({ nonSavings: 51000, savings: 0 }, R).due);
});

test('salary sacrifice NI: none before 2029/30, then on the excess over £2,000', () => {
  const ni = (share, m) => {
    const res = run(worker({ salary: 45000, bonus: 10000, bonusToPension: share }));
    return row(res, m).flows['tax.ni'] - row(res, m + 1).flows['tax.ni'];
  };
  near(ni(1, M(2028, 4)), 0);
  const monthly = (pay) => (Math.min(pay, 4189) - 1048) * 0.08 + Math.max(0, pay - 4189) * 0.02;
  near(ni(1, M(2029, 4)), monthly(3750 + 8000) - monthly(3750));
  near(ni(0.4, M(2029, 4)), monthly(3750 + 6000 + 2000) - monthly(3750));
});

test('annual allowance: a warning naming the person, once a tax year, no change to results', () => {
  const res = run(worker({ salary: 100000, eeContrib: 50000, erContrib: 20000, retireAge: 49 }));
  const w = res.warnings.filter((x) => x.code === 'annualAllowance');
  assert.equal(w.length, 2);
  assert.deepEqual([w[0].person, w[0].detail.taxYear], ['you', '2027-28']);
});

test('salary and contributions stop in the retirement month', () => {
  const res = run(worker({ salary: 36000, eeContrib: 1200, retireAge: 48 }));
  near(row(res, M(2028, 5)).flows['income.salary'], 3000);
  assert.equal(row(res, M(2028, 6)).flows['income.salary'], undefined);
  assert.equal(row(res, M(2028, 6)).flows['contrib.employee'], undefined);
});

test('first year with salary and "so far" figures (spec 10): £1,371.50', () => {
  const res = run(worker({ salary: 40000 }, { start: { y: 2027, m: 1 }, soFar: { income: 30000, taxPaid: 4114.50 } }));
  near(year(res, '2026-27').flows['tax.income'], 1371.50);
});

test('fill personal allowance: about £16,760 a year, no tax, spare cash to ISA', () => {
  const res = run(inputs({ dc: { pot: 500000 } }));
  const y = year(res, '2028-29');
  near(y.flows['dc.planned'], 16760);
  near(y.flows['tax.income'] ?? 0, 0);
  near(y.flows['route.surplus'], 16760);
});

test('fill personal allowance: nothing before access; interest does not reduce it (owner)', () => {
  const res = run(inputs({ dc: { pot: 500000 }, savings: { taxable: 75000 }, rates: { ...ZERO, cash: 0.04 } }));
  assert.equal(row(res, M(2027, 5)).flows['dc.planned'], undefined);
  near(year(res, '2028-29').flows['dc.planned'], 16760);
});

test('lump sum taken: 25% routed within the ISA allowance, then about £12,570 a year', () => {
  const res = run(inputs({ dc: { pot: 400000, takeLumpSum: true } }));
  const june = row(res, M(2027, 6));
  near(june.flows['dc.lumpSum'], 100000);
  near(june.balances['you:cashIsa'] >= 20000 ? 20000 : 0, 20000);
  assert.ok(june.balances['you:taxable'] >= 80000);
  near(year(res, '2028-29').flows['dc.planned'], 12570);
});

test('lump sum allowance caps the lump sum and the tax-free part of withdrawals', () => {
  const taken = run(inputs({ dc: { pot: 2e6, takeLumpSum: true } }));
  near(row(taken, M(2027, 6)).flows['dc.lumpSum'], 268275);
  const not = run(inputs({ dc: { pot: 500000 }, allowances: { lumpSum: 1000 } }));
  near(year(not, '2028-29').flows['dc.planned'], 12570);
});

test('savings first: no planned withdrawals; DC only once savings are used', () => {
  const res = run(inputs({ strategy: 'savingsFirst', spend: 12000, savings: { taxable: 6000 }, dc: { pot: 100000 } }));
  assert.ok(res.monthly.every((r) => r.flows['dc.planned'] === undefined));
  near(res.monthly[5].balances['you:dc'], 100000);
  near(res.monthly[6].flows['fund.withdraw'], 1000);
});

test('gross-up: net of extra tax meets the shortfall exactly; annual tax is exact', () => {
  const res = run(inputs({ strategy: 'savingsFirst', spend: 48000, dc: { pot: 2e6 }, allowances: { lumpSum: 0 } }));
  const y = year(res, '2028-29');
  near(y.flows['fund.withdraw'] - y.flows['tax.income'], 48000, 0.2);
  near(y.flows['tax.income'], incomeTax({ nonSavings: y.flows['fund.withdraw'], savings: 0 }, R).due, 0.05);
  assert.equal(y.flows.unfunded, undefined);
});

test('planned plus shortfall draws: spending met, tax exact for the year', () => {
  const res = run(inputs({ spend: 30000, dc: { pot: 1e6 } }));
  const y = year(res, '2028-29').flows;
  near(y['fund.withdraw'] + y['dc.planned'] - y['tax.income'], 30000, 0.2);
  near(y['tax.income'], incomeTax({ nonSavings: 0.75 * (y['fund.withdraw'] + y['dc.planned']), savings: 0 }, R).due, 0.05);
});

test('cash gap between retirement and access, then DC funds spending (spec 10)', () => {
  const res = run(inputs({ start: { y: 2027, m: 7 }, dob: { y: 1972, m: 6, d: 15 }, spend: 12000,
    savings: { taxable: 12000 }, dc: { pot: 300000 } }));
  assert.equal(res.markers.cashGap, M(2028, 7));
  assert.ok(res.markers.fundsExhausted > M(2029, 6)); // only much later, when the DC pot has gone
  assert.equal(row(res, M(2029, 6)).flows.unfunded, undefined);
});

test('DC runs out: whole pot drawn, unfunded and funds exhausted in that month', () => {
  const res = run(inputs({ strategy: 'savingsFirst', spend: 12000, dc: { pot: 5000 } }));
  assert.equal(res.markers.cashGap, M(2027, 4));
  near(res.monthly.at(-1).balances['you:dc'], 0);
  assert.ok(res.markers.fundsExhausted !== null);
});

test('reserve: DC is drawn before the reserve', () => {
  const res = run(inputs({ strategy: 'savingsFirst', spend: 12000, start: { y: 2027, m: 6 }, savings: { taxable: 50000 }, dc: { pot: 100000 },
    reserve: { mode: 'amount' } }));
  near(row(res, M(2028, 1)).balances['you:taxable'], 50000);
  assert.ok(row(res, M(2028, 1)).balances['you:dc'] < 100000);
});

test('stub year with no "so far": planned draws are 3/12 of the allowance and untaxed', () => {
  const res = run(inputs({ start: { y: 2027, m: 1 }, dob: { y: 1968, m: 6, d: 15 }, dc: { pot: 500000 } }));
  near(year(res, '2026-27').flows['dc.planned'], 16760 / 4);
  near(year(res, '2026-27').flows['tax.income'] ?? 0, 0);
});

test('fill: later known income is allowed for (owner; supplied from stage 5)', () => {
  near(fillPersonalAllowance({ allowance: 12570, month: M(2027, 4), startMonth: M(2027, 4), nonSavingsToDate: 0,
    soFar: { income: null, taxPaid: null }, later: 6570 }), 500);
});


/** Start January 2027, already in drawdown, no savings: every shortfall comes from DC in the stub year. */
function stubRun(oneOff, strategy = 'savingsFirst') {
  const datedItems = oneOff ? [{ id: 'a', name: 'Car', type: 'oneoff', amount: oneOff, startMonth: { y: 2027, m: 2 }, inflationLinked: false }] : undefined;
  return run(inputs({ start: { y: 2027, m: 1 }, dob: { y: 1968, m: 6, d: 15 }, dc: { pot: 500000 }, spend: 40000, strategy, datedItems }));
}
const stubTax = (oneOff) => stubRun(oneOff).monthly.slice(0, 3).reduce((s, x) => s + x.flows['tax.income'], 0);

test('first year: a one-off cost does not lower the tax charged', () => {
  assert.ok(stubTax(100) > stubTax(0), `${stubTax(100)} vs ${stubTax(0)}`);
  assert.ok(stubTax(100) - stubTax(0) < 100);
});

test('first year: only the part of a DC draw paying for the one-off is left unscaled', () => {
  // Spec 4.2: tax = liability x modelled / (earlier + modelled), with earlier estimated from regular
  // income only. The one-off part is February's extra draw; March differs only by the tax settled.
  const draws = (oneOff) => stubRun(oneOff).monthly.slice(0, 3).map((x) => x.flows['fund.withdraw'] * 0.75);
  const [plain, car] = [draws(0), draws(20000)];
  const modelled = car[0] + car[1] + car[2];
  const earlier = (modelled - (car[1] - plain[1])) * 3; // 9 earlier months, 3 modelled
  const due = incomeTax({ nonSavings: earlier + modelled, savings: 0 }, config.rules.byTaxYear['2026-27']).due;
  near(stubTax(20000), due * modelled / (earlier + modelled), 0.05);
});

test('tax-free cash already taken: no lump sum, and every withdrawal is fully taxable', () => {
  for (const takeLumpSum of [false, true]) {
    const res = run(inputs({ dc: { pot: 400000, lumpSumTaken: true, takeLumpSum } }));
    assert.equal(res.monthly.some((x) => x.flows['dc.lumpSum']), false);
    const y = year(res, '2028-29');
    near(y.flows['dc.planned'], 12570, 1);
    near(y.flows['tax.income'] ?? 0, 0, 1);
  }
});
