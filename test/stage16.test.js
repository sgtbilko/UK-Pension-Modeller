// test/stage16.test.js — stage 16: the death of one party in the engine, joint-life annuities (spec 4.17, 10).
// Version 0.1, 21 December 2026. Rates are zero and the reserve off so figures can be checked by hand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve, validate } from '../src/schema/validate.js';
import { run } from '../src/engine/run.js';
import { deathRuns, lifeExpectancyAge } from '../src/analysis/death.js';
import { annuityRate } from '../src/rules/annuity.js';
import { ANNUITY, LTV } from '../src/config/tables.js';
import { monthAtAge, monthIndex as M } from '../src/core/clock.js';
import { DECADES, CATEGORIES } from '../src/schema/inputs.js';

const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
const ZERO = { inflation: 0, salaryGrowth: 0, cash: 0, sharesIsa: 0, pension: 0, house: 0, ltm: 0 };
const table = (total) => Object.fromEntries(DECADES.map((d) => [d,
  Object.fromEntries(CATEGORIES.map((c) => [c.id, c.id === 'bills' ? total : 0]))]));

const START = M(2027, 4);
const DOB = { you: { y: 1966, m: 6, d: 15 }, spouse: { y: 1970, m: 3, d: 1 } };
const person = (id, extra = {}) => ({ id, dob: DOB[id], sex: id === 'you' ? 'male' : 'female', isaUsedThisYear: 0,
  statePension: { amount: 0 }, ...extra, work: { retireAge: 66, ...extra.work } });
const raw = ({ you, spouse, two = true, ...household } = {}) => ({
  household: { startMonth: { y: 2027, m: 4 }, rates: ZERO, reserve: { mode: 'off' }, care: { enabled: false }, equityRelease: { downsize: false }, outgoingsTable: table(0),
    includeSpouse: two, ...household },
  people: [person('you', you), ...(two ? [person('spouse', spouse)] : [])],
});
const house = (o) => resolve(raw(o));
const die = (inputs, who, age) => run(inputs, { overlays: { death: { person: who, age } } });
const row = (res, m) => res.monthly[m - res.horizon.startMonth];
const flow = (res, m, type) => row(res, m).flows[type] ?? 0;
const bal = (res, m, id) => row(res, m).balances[id];
const total = (res, type) => res.monthly.reduce((s, r) => s + (r.flows[type] ?? 0), 0);

test('a death run without a death matches nothing new: the main run ignores the death inputs', () => {
  const a = house({ you: { dc: { pot: 100000 } }, outgoingsTable: table(30000) });
  const b = structuredClone(a);
  b.people[0].death = { age: 62, serviceMultiple: 9 }; b.household.survivorShare.bills = 0.1; b.people[0].db.survivorPct = 1;
  assert.deepEqual(run(a).monthly, run(b).monthly);
  assert.equal(run(a).death, null);
});

test('death month: savings and ISAs pass to the survivor, salary stops, death-in-service goes to ISA then taxable', () => {
  const inputs = house({ you: { savings: { taxable: 30000, cashIsa: 10000, sharesIsa: 5000 },
    work: { retireAge: 66, salary: 40000, eeContrib: 2000 } } });
  const res = die(inputs, 'you', 62);
  const D = monthAtAge(DOB.you, 62);
  assert.equal(res.death.month, D);
  assert.ok(flow(res, D - 1, 'income.salary') > 0);
  assert.equal(flow(res, D, 'income.salary'), 0);
  assert.equal(flow(res, D, 'contrib.employee'), 0);
  near(flow(res, D, 'death.inService'), 160000); // 4 × 40,000
  for (const id of ['you:taxable', 'you:cashIsa', 'you:sharesIsa']) near(bal(res, D, id), 0);
  near(bal(res, D, 'spouse:sharesIsa'), 5000);
  // The inherited ISAs use none of the survivor's allowance, so the whole 20,000 of the sum fits in ISAs.
  const into = (type) => bal(res, D, `spouse:${type}`) - bal(res, D - 1, `spouse:${type}`) - bal(res, D - 1, `you:${type}`);
  // Only the survivor's share of April's and May's surplus has used allowance.
  const isa = (m) => bal(res, m, 'spouse:cashIsa') + bal(res, m, 'spouse:sharesIsa');
  const used = isa(D - 1) - isa(D - 3);
  near(into('cashIsa') + into('sharesIsa'), 20000 - used);
  // The deceased's tax refund that month (year of death) is surplus too.
  near(into('taxable'), 160000 - (20000 - used) - flow(res, D, 'tax.income'));
});

test('death-in-service is not paid after retirement', () => {
  const inputs = house({ you: { work: { retireAge: 62, salary: 40000 } } });
  assert.equal(total(die(inputs, 'you', 70), 'death.inService'), 0);
});

test('outgoings after a death: each line takes its survivor share and the column follows the survivor; dated items are unchanged', () => {
  const t = table(24000);
  t['60s'].bills = 12000; t['50s'].bills = 36000; // You 60s from June 2026; Spouse 50s until March 2030
  const inputs = house({ outgoingsTable: t, survivorShare: { bills: 0.5 },
    datedItems: [{ id: 'a', name: 'Rent', type: 'annual', amount: 1200, startMonth: { y: 2027, m: 4 }, endMonth: { y: 2040, m: 3 } }] });
  const res = die(inputs, 'spouse', 58); // March 2028: the survivor (You) is in their 60s
  const D = monthAtAge(DOB.spouse, 58);
  near(flow(res, D - 1, 'spend.outgoings'), 3000); // younger person's column (50s)
  near(flow(res, D, 'spend.outgoings'), 500); // 12,000 × 50% ÷ 12
  near(flow(res, D, 'spend.dated'), 100);
});

test('horizon: a death run ends when the survivor reaches the end age', () => {
  const inputs = house({ endAge: 90 });
  assert.equal(die(inputs, 'spouse', 75).horizon.endMonth, monthAtAge(DOB.you, 90));
  assert.equal(die(inputs, 'you', 75).horizon.endMonth, monthAtAge(DOB.spouse, 90));
  // The survivor reaches the end age before the death: nothing happens.
  const late = die(inputs, 'spouse', 100);
  assert.equal(late.death.applied, false);
  assert.equal(total(late, 'death.transfer'), 0);
});

test('inherited DC pot, death before 75: drawn tax free from the death, before the survivor can draw their own', () => {
  const inputs = house({ you: { dc: { pot: 120000 }, work: { retireAge: 61 } }, outgoingsTable: table(12000),
    survivorShare: { bills: 1 }, strategy: { drawdown: 'savingsFirst' } });
  const res = die(inputs, 'you', 62);
  const D = monthAtAge(DOB.you, 62);
  near(flow(res, D, 'fund.withdraw'), 1000);
  assert.equal(flow(res, D, 'tax.income'), 0);
  near(row(res, D).flowsByOwner.spouse['fund.withdraw'], 1000);
});

test('inherited DC pot, death at 75 or over: taxed on the survivor, with no tax-free share', () => {
  const inputs = house({ you: { dc: { pot: 500000 } }, outgoingsTable: table(30000), survivorShare: { bills: 1 },
    strategy: { drawdown: 'savingsFirst' } });
  const res = die(inputs, 'you', 76);
  const year = res.monthly.filter((r) => r.taxYear === '2043-44');
  const sum = (type) => year.reduce((s, r) => s + (r.flows[type] ?? 0), 0);
  assert.ok(sum('fund.withdraw') > 12570);
  near(sum('tax.income'), (sum('fund.withdraw') - 12570) * 0.2, 5); // zero inflation, so the allowance is unchanged
});

test('inherited and own pots share a shortfall in proportion to their size', () => {
  const inputs = house({ you: { dc: { pot: 300000 } }, spouse: { dc: { pot: 100000, takeLumpSum: false }, work: { retireAge: 58 } },
    outgoingsTable: table(12000), survivorShare: { bills: 1 }, strategy: { drawdown: 'savingsFirst' } });
  const res = die(inputs, 'you', 70);
  const m = monthAtAge(DOB.you, 70);
  const taken = (id) => bal(res, m - 1, id) - bal(res, m, id);
  near(taken('you:dc') / taken('spouse:dc'), bal(res, m - 1, 'you:dc') / bal(res, m - 1, 'spouse:dc'), 0.001);
});

test('DB: the survivor gets the percentage of the reduced pension, from the deceased’s planned start date', () => {
  const inputs = house({ you: { db: { amount: 10000, npa: 65, startAge: 63, survivorPct: 0.4 } } });
  const res = die(inputs, 'you', 61); // dies before the pension starts
  const start = monthAtAge(DOB.you, 63);
  assert.equal(flow(res, start - 1, 'income.db'), 0);
  near(flow(res, start, 'income.db'), 10000 * 0.92 * 0.4 / 12);
  near(row(res, start).flowsByOwner.spouse['income.db'], 10000 * 0.92 * 0.4 / 12);
});

test('State Pension stops on death', () => {
  const inputs = house({ you: { statePension: { amount: 12000 } } });
  const res = die(inputs, 'you', 70);
  const D = monthAtAge(DOB.you, 70);
  near(flow(res, D - 1, 'income.sp'), 1000);
  assert.equal(flow(res, D, 'income.sp'), 0);
});

test('joint-life rates are lower than single and are used by default only with a spouse', () => {
  assert.equal(annuityRate(65 * 12, 'level', ANNUITY, 'joint'), 7616);
  assert.equal(annuityRate(65 * 12, 'linked', ANNUITY, 'joint'), 5245);
  const who = { dc: { pot: 200000, method: 'annuity' } };
  const m = monthAtAge(DOB.you, 66);
  near(flow(run(house({ you: who })), m, 'income.annuity'), 150000 * annuityRate(66 * 12, 'level', ANNUITY, 'joint') / 100000 / 12);
  near(flow(run(house({ you: who, two: false })), m, 'income.annuity'), 150000 * annuityRate(66 * 12, 'level', ANNUITY) / 100000 / 12);
});

test('joint-life annuity: half continues to the survivor, tax free if the death was before 75 and taxable after', () => {
  const who = { dc: { pot: 800000, method: 'annuity' } };
  const inputs = house({ you: who });
  for (const [age, taxed] of [[70, false], [78, true]]) {
    const res = die(inputs, 'you', age);
    const D = monthAtAge(DOB.you, age);
    near(flow(res, D, 'income.annuity'), flow(res, D - 1, 'income.annuity') / 2);
    near(row(res, D).flowsByOwner.spouse['income.annuity'], flow(res, D, 'income.annuity'));
    const later = res.monthly.filter((r) => r.month >= D + 24 && r.month < D + 36);
    assert.equal(later.some((r) => (r.flowsByOwner.spouse?.['tax.income'] ?? 0) > 0), taxed);
  }
});

test('a single-life annuity stops; a joint one bought after the partner has died is single life', () => {
  const single = die(house({ you: { dc: { pot: 200000, method: 'annuity', annuityLife: 'single' } } }), 'you', 70);
  assert.equal(flow(single, monthAtAge(DOB.you, 70), 'income.annuity'), 0);
  const after = die(house({ spouse: { dc: { pot: 200000, method: 'annuity' } }, you: {} }), 'you', 61);
  const m = monthAtAge(DOB.spouse, 66);
  near(flow(after, m, 'income.annuity'), 150000 * annuityRate(66 * 12, 'level', ANNUITY) / 100000 / 12);
});

test('an inherited pot stays in drawdown when the survivor buys an annuity', () => {
  const inputs = house({ you: { dc: { pot: 100000 } }, spouse: { dc: { pot: 200000, method: 'annuity' } } });
  const res = die(inputs, 'you', 62);
  const m = monthAtAge(DOB.spouse, 66);
  near(flow(res, m, 'dc.annuityPurchase'), 150000);
  near(bal(res, m, 'you:dc'), 100000);
});

test('tax in the year of death: the deceased is refunded up to March and then pays nothing', () => {
  const inputs = house({ you: { work: { retireAge: 66, salary: 60000 } } });
  const res = die(inputs, 'you', 61); // June 2027
  const year = res.monthly.filter((r) => r.taxYear === '2027-28');
  const tax = year.reduce((s, r) => s + (r.flowsByOwner.you?.['tax.income'] ?? 0), 0);
  near(tax, 0, 0.5); // two months' pay, 10,000, is inside the full year's allowance
  assert.equal(res.monthly.filter((r) => r.taxYear === '2028-29').some((r) => r.flowsByOwner.you?.['tax.income']), false);
});

test('equity release after a death uses the survivor’s age and the single table', () => {
  const inputs = house({ outgoingsTable: table(48000), survivorShare: { bills: 1 }, house: { value: 500000 },
    equityRelease: { downsize: false, lifetimeMortgage: true, ltmTrigger: 'age', ltmAge: 70 } });
  const res = die(inputs, 'spouse', 60);
  const open = monthAtAge(DOB.you, 70); // You survive: the facility opens at your 70th birthday, not the Spouse's
  assert.equal(flow(res, open - 1, 'ltm.draw'), 0);
  near(flow(res, open, 'ltm.draw'), 4000);
  const drawn = res.monthly.filter((r) => r.month < monthAtAge(DOB.you, 71)).reduce((s, r) => s + (r.flows['ltm.draw'] ?? 0), 0);
  assert.ok(drawn <= 500000 * LTV.single[70] + 0.01);
});

test('every death run keeps the books balanced and no pot goes below zero', () => {
  const inputs = house({ you: { savings: { taxable: 20000, cashIsa: 40000 }, dc: { pot: 300000 }, work: { retireAge: 66, salary: 50000 },
    db: { amount: 8000 }, statePension: { amount: 12000 } }, spouse: { dc: { pot: 90000 } },
    rates: { inflation: 0.025, salaryGrowth: 0.03, cash: 0.035, sharesIsa: 0.05, pension: 0.05, house: 0.025, ltm: 0.07 },
    outgoingsTable: table(45000), house: { value: 400000 }, reserve: { mode: 'amount', amount: 50000 } });
  for (const who of ['you', 'spouse']) {
    for (const age of [62, 72, 80]) {
      const res = die(inputs, who, age);
      for (const r of res.monthly) {
        for (const [id, v] of Object.entries(r.balances)) if (id !== 'household:ltm') assert.ok(v > -0.01, `${who} ${age} ${id} ${v}`);
        near(r.balances['household:cash'] ?? 0, 0, 0.01);
      }
    }
  }
});

test('death runs: default age is life expectancy, an entered age wins, none with the spouse off', () => {
  const inputs = house({ spouse: { death: { age: 72 } } });
  const runs = deathRuns(inputs);
  assert.equal(runs.you.age, lifeExpectancyAge(inputs.people[0], START));
  assert.ok(runs.you.age > 80 && runs.you.age < 92, `${runs.you.age}`);
  assert.equal(runs.spouse.age, 72);
  assert.equal(runs.spouse.result.death.month, monthAtAge(DOB.spouse, 72));
  assert.equal(deathRuns(house({ two: false })), null);
  assert.equal(lifeExpectancyAge({ dob: { y: 2005, m: 1, d: 1 }, sex: 'male' }, START), null);
});

test('an entered age at death must be reached after the model start', () => {
  const v = validate(raw({ you: { death: { age: 55 } } }));
  assert.deepEqual(v.errors.map((e) => e.path), ['you.death.age']);
  // Since stage 18 a single person's age at death is used for inheritance tax, so the rule applies to them too.
  assert.deepEqual(validate(raw({ you: { death: { age: 55 } }, two: false })).errors.map((e) => e.path), ['you.death.age']);
});
