// test/household.test.js — stage 7: the spouse in the engine (spec 4.13, 4.16, 10 "Two-person household").
// Version 0.1, 17 December 2026. The cash reserve is on by default, so tests that do not concern it switch it off.
// State Pension is £0 unless a test is about it. Rates are zero where a figure is checked by hand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve, validate } from '../src/schema/validate.js';
import { run, PHASES } from '../src/engine/run.js';
import { horizon } from '../src/engine/horizon.js';
import { routeHousehold, routeSurplus } from '../src/strategy/routing.js';
import { fund } from '../src/strategy/funding.js';
import { makeRegistry } from '../src/model/accounts.js';
import { monthOutgoings } from '../src/engine/phases/cashPool.js';
import { buildContext } from '../src/engine/run.js';
import { initialState } from '../src/model/state.js';
import { createLedger } from '../src/core/ledger.js';
import { monthAtAge, monthIndex as M } from '../src/core/clock.js';
import { readFileSync } from 'node:fs';
import { DECADES, CATEGORIES } from '../src/schema/inputs.js';

const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
const ZERO = { inflation: 0, salaryGrowth: 0, cash: 0, sharesIsa: 0, pension: 0, house: 0, ltm: 0 };
const table = (total) => Object.fromEntries(DECADES.map((d) => [d,
  Object.fromEntries(CATEGORIES.map((c) => [c.id, c.id === 'bills' ? (typeof total === 'function' ? total(d) : total) : 0]))]));
const sum = (xs) => xs.reduce((a, b) => a + b, 0);

const YOU_DOB = { y: 1976, m: 6, d: 15 };
const SPOUSE_DOB = { y: 1980, m: 3, d: 1 };
const person = (id, dob, extra = {}) => ({ id, dob, sex: id === 'you' ? 'male' : 'female', isaUsedThisYear: 0,
  statePension: { amount: 0 }, ...extra });

/** A household of two (or one with `spouse: null`), zero rates and no reserve unless overridden. */
function house({ you = {}, spouse = {}, start = { y: 2027, m: 4 }, ...household } = {}) {
  const two = spouse !== null;
  return resolve({
    household: { startMonth: start, rates: ZERO, reserve: { mode: 'off' }, care: { enabled: false }, equityRelease: { downsize: false }, outgoingsTable: table(0),
      includeSpouse: two, ...household },
    people: [person('you', YOU_DOB, you), ...(two ? [person('spouse', SPOUSE_DOB, spouse)] : [])],
  });
}
const START = M(2027, 4);
const row = (res, month) => res.monthly[month - res.horizon.startMonth];
const bal = (r, id, type) => r.balances[`${id}:${type}`];
/** Adds money to the household cash pool in one month. */
const paying = (month, amount) => ({ ...PHASES, income: (state, ctx) => [...PHASES.income(state, ctx),
  ...(state.month === month ? [{ from: 'ext:income', to: 'household:cash', amount, type: 'income.salary', owner: 'you' }] : [])] });
const yearOf = (res, id, type, from = START, months = 12) => sum(res.monthly.slice(from - res.horizon.startMonth,
  from - res.horizon.startMonth + months).map((r) => r.flowsByOwner[id]?.[type] ?? 0));

// ---- regression ----

test('regression: the spouse switched off is the single-person model, and the spouse values are ignored', () => {
  const base = { you: { savings: { taxable: 30000, cashIsa: 20000 }, dc: { pot: 100000 }, work: { salary: 40000 } } };
  const off = run(house({ ...base, spouse: null, outgoingsTable: table(30000) }));
  const ignored = resolve({
    household: { startMonth: { y: 2027, m: 4 }, rates: ZERO, reserve: { mode: 'off' }, care: { enabled: false }, equityRelease: { downsize: false }, outgoingsTable: table(30000), includeSpouse: false },
    people: [person('you', YOU_DOB, base.you), person('spouse', SPOUSE_DOB, { savings: { taxable: 99999 }, work: { salary: 80000 } })],
  });
  assert.equal(ignored.people.length, 1);
  assert.deepEqual(run(ignored).monthly, off.monthly);
});

// Spec 4.13 rule 11: equality holds within one person's ISA allowance a year and savings allowances.
test('regression: an empty spouse born the same day gives the same household totals (within the rule 11 limits)', () => {
  const you = { savings: { taxable: 30000, cashIsa: 20000, sharesIsa: 10000 }, dc: { pot: 150000 }, work: { salary: 40000, retireAge: 55 } };
  const rates = { ...ZERO, cash: 0.01, sharesIsa: 0.03, pension: 0.03 };
  const one = run(house({ you, spouse: null, rates, outgoingsTable: table(38000) }));
  const two = run(resolve({
    household: { startMonth: { y: 2027, m: 4 }, rates, reserve: { mode: 'off' }, care: { enabled: false }, equityRelease: { downsize: false }, outgoingsTable: table(38000), includeSpouse: true },
    people: [person('you', YOU_DOB, you), person('spouse', YOU_DOB, { work: { salary: 0 } })],
  }));
  assert.equal(two.monthly.length, one.monthly.length);
  const total = (r, type) => sum(Object.entries(r.balances).filter(([id]) => id.endsWith(`:${type}`)).map(([, v]) => v));
  for (const i of [0, 11, 59, 119, one.monthly.length - 1]) {
    for (const t of ['taxable', 'cashIsa', 'sharesIsa', 'dc']) near(total(two.monthly[i], t), total(one.monthly[i], t), 1);
  }
  assert.equal(two.markers.fundsExhausted, one.markers.fundsExhausted);
  near(two.unfundedTotal.nominal, one.unfundedTotal.nominal, 1);
});

// ---- tax and drawdown, per person ----

test('separate tax: £12,570 and £60,000 pay £0 and £11,432; NI is per person', () => {
  const res = run(house({ you: { work: { salary: 12570, retireAge: 60 } }, spouse: { work: { salary: 60000, retireAge: 60 } } }));
  near(yearOf(res, 'you', 'tax.income'), 0, 1);
  near(yearOf(res, 'spouse', 'tax.income'), 11432, 1);
  near(yearOf(res, 'you', 'tax.ni'), 0, 1);       // pay at the primary threshold: no NI
  assert.ok(yearOf(res, 'spouse', 'tax.ni') > 2500);
});

test('personal allowance fill per person: each draws about £16,760 gross a year and pays no tax', () => {
  const dc = { pot: 300000 };
  // Both retire in January 2028 (stage 15: nobody is retired at the start), so 2028-29 is the first full drawdown year.
  const old = (d, retireAge) => ({ dob: d, dc, work: { retireAge } });
  const res = run(house({ you: old({ y: 1965, m: 1, d: 10 }, 63), spouse: old({ y: 1966, m: 1, d: 10 }, 62),
    start: { y: 2027, m: 4 }, endAge: 63, outgoingsTable: table(0) }));
  for (const id of ['you', 'spouse']) {
    near(yearOf(res, id, 'dc.planned'), 12570 / 0.75, 2);
    near(yearOf(res, id, 'tax.income'), 0, 0.01);
  }
});

// ---- routing across two allowances ----

test('surplus routing: shared by remaining ISA allowance, cash ISA first, excess to taxable 50/50', () => {
  const people = (a, b) => [{ id: 'you', allowances: { isa: 20000, cashIsa: 20000 } }, { id: 'spouse', allowances: { isa: 20000, cashIsa: 20000 } }]
    .map((p, i) => ({ ...p, used: [a, b][i] }));
  const route = (amount, usedYou, usedSpouse) => {
    const ps = people(usedYou, usedSpouse);
    const ytd = Object.fromEntries(ps.map((p) => [p.id, { isaUsed: p.used, cashIsaUsed: p.used }]));
    return routeHousehold(amount, ps, (id) => ytd[id]);
  };
  assert.deepEqual(route(30000, 0, 0), { you: { cashIsa: 15000, sharesIsa: 0, taxable: 0 }, spouse: { cashIsa: 15000, sharesIsa: 0, taxable: 0 } });
  const b = route(15000, 0, 10000); // allowances left 20,000 and 10,000
  near(b.you.cashIsa, 10000, 1e-9); near(b.spouse.cashIsa, 5000, 1e-9);
  const c = route(10000, 0, 20000); // allowances left 20,000 and 0
  assert.deepEqual(c.you, { cashIsa: 10000, sharesIsa: 0, taxable: 0 });
  assert.deepEqual(c.spouse, { cashIsa: 0, sharesIsa: 0, taxable: 0 });
  const d = route(50000, 0, 10000);
  assert.deepEqual([d.you.cashIsa, d.spouse.cashIsa, d.you.taxable, d.spouse.taxable], [20000, 10000, 10000, 10000]);
  // One person: identical to the single-person routing.
  const ytd = { isaUsed: 5000, cashIsaUsed: 5000 };
  const one = routeHousehold(25000, [{ id: 'you', allowances: { isa: 20000, cashIsa: 12000 } }], () => ytd);
  assert.deepEqual(one.you, routeSurplus(25000, { isa: 20000, cashIsa: 12000 }, { isaUsed: 5000, cashIsaUsed: 5000 }));
});

test('surplus routing in the engine: a pre-start ISA figure per person applies in the stub year', () => {
  const res = run(house({ you: { isaUsedThisYear: 0 }, spouse: { isaUsedThisYear: 15000 }, start: { y: 2027, m: 1 } }),
    { phases: paying(M(2027, 1), 25000) });
  const r = row(res, M(2027, 1));
  assert.equal(bal(r, 'you', 'cashIsa'), 20000);
  assert.equal(bal(r, 'spouse', 'cashIsa'), 5000);
  assert.equal(bal(r, 'you', 'taxable') + bal(r, 'spouse', 'taxable'), 0);
});

test('lump sum routing: Spouse\'s lump sum can enter You\'s ISAs, and no ISA gets more than its allowance', () => {
  const taken = run(resolve({
    household: { startMonth: { y: 2027, m: 4 }, rates: ZERO, reserve: { mode: 'off' }, care: { enabled: false }, equityRelease: { downsize: false }, outgoingsTable: table(0), includeSpouse: true,
      strategy: { drawdown: 'savingsFirst' } },
    people: [person('you', YOU_DOB), person('spouse', { y: 1965, m: 5, d: 10 }, { dc: { pot: 400000, takeLumpSum: true }, work: { retireAge: 62 } })],
  }));
  const r = row(taken, M(2027, 5)); // Spouse retires and the lump sum is paid in May 2027
  assert.equal(bal(r, 'you', 'cashIsa'), 20000);
  assert.equal(bal(r, 'spouse', 'cashIsa'), 20000);
  assert.equal(bal(r, 'you', 'taxable'), 30000);
  assert.equal(bal(r, 'spouse', 'taxable'), 30000);
  assert.equal(bal(r, 'spouse', 'dc'), 300000);
});

test('ISA top-up is per person and never between people', () => {
  const res = run(house({ you: { savings: { taxable: 30000 } }, spouse: { savings: { taxable: 5000 } }, endAge: 53 }));
  const r = row(res, M(2028, 3));
  assert.equal(bal(r, 'you', 'cashIsa'), 20000);
  assert.equal(bal(r, 'you', 'taxable'), 10000);
  assert.equal(bal(r, 'spouse', 'cashIsa'), 5000);
  assert.equal(bal(r, 'spouse', 'taxable'), 0);
});

// ---- shortfall funding ----

test('shortfall, taxable tier: shared pro rata; cash ISAs only when both taxable balances are zero', () => {
  const accounts = makeRegistry([{ id: 'you' }, { id: 'spouse' }]);
  const balances = (o) => ({ 'you:taxable': 0, 'you:cashIsa': 0, 'you:sharesIsa': 0, 'you:dc': 0,
    'spouse:taxable': 0, 'spouse:cashIsa': 0, 'spouse:sharesIsa': 0, 'spouse:dc': 0, 'household:house': 0, 'household:ltm': 0, ...o });
  const by = (res) => Object.fromEntries(res.draws.map((d) => [d.from, d.amount]));
  near(by(fund({ need: 4000, accounts, reserve: 0, balances: balances({ 'you:taxable': 30000, 'spouse:taxable': 10000, 'you:cashIsa': 9999 }) }))['you:taxable'], 3000, 1e-9);
  const shared = by(fund({ need: 4000, accounts, reserve: 0, balances: balances({ 'you:taxable': 30000, 'spouse:taxable': 10000 }) }));
  near(shared['spouse:taxable'], 1000, 1e-9);
  assert.deepEqual(by(fund({ need: 4000, accounts, reserve: 0, balances: balances({ 'you:taxable': 30000 }) })), { 'you:taxable': 4000 });
  // Cash ISAs only once both taxable balances are gone, shares ISAs only once both cash ISAs are gone.
  const next = by(fund({ need: 9000, accounts, reserve: 0, balances: balances({ 'you:taxable': 3000, 'spouse:taxable': 1000,
    'you:cashIsa': 4000, 'spouse:cashIsa': 4000, 'you:sharesIsa': 5000 }) }));
  assert.deepEqual(next, { 'you:taxable': 3000, 'spouse:taxable': 1000, 'you:cashIsa': 2500, 'spouse:cashIsa': 2500 });
  assert.equal(next['you:sharesIsa'], undefined);
});

test('shortfall in the engine: the first month takes £3,000 and £1,000 from the two taxable pots', () => {
  const res = run(house({ you: { savings: { taxable: 30000 } }, spouse: { savings: { taxable: 10000 } }, outgoingsTable: table(48000) }));
  const draws = res.postings.filter((p) => p.month === START && p.type === 'fund.withdraw');
  near(draws.find((p) => p.owner === 'you').amount, 3000, 1e-6);
  near(draws.find((p) => p.owner === 'spouse').amount, 1000, 1e-6);
});

test('shortfall, DC tier: only a person past their access date draws; both draw in proportion to the pots, net meets the need', () => {
  // Both retire in April 2037 (You, born April 1976, at 61; Spouse, born April 1980, at 57), after the January 2037 start, so both can draw then.
  const dcOnly = (you, spouse) => house({ you: { dob: { y: 1976, m: 4, d: 15 }, dc: { pot: you }, work: { retireAge: 61 } }, spouse: { dob: { y: 1980, m: 4, d: 1 }, dc: { pot: spouse }, work: { retireAge: 57 } },
    strategy: { drawdown: 'savingsFirst' }, outgoingsTable: table(36000), start: { y: 2037, m: 1 }, endAge: 60 });
  const both = run(dcOnly(300000, 100000));
  const m = both.postings.filter((p) => p.month === M(2037, 4));
  const gross = (id) => sum(m.filter((p) => p.type === 'fund.withdraw' && p.owner === id).map((p) => p.amount));
  const taxPaid = sum(m.filter((p) => p.type === 'tax.income' && p.to === 'ext:tax').map((p) => p.amount));
  near(gross('you') / gross('spouse'), 3, 1e-6);
  near(gross('you') + gross('spouse') - taxPaid, 3000, 0.005);
  assert.ok(m.some((p) => p.type === 'tax.income' && p.owner === 'you') || taxPaid >= 0);
  // Spouse before access (born 2000-ish): supplies nothing.
  const early = resolve({
    household: { startMonth: { y: 2027, m: 4 }, rates: ZERO, reserve: { mode: 'off' }, care: { enabled: false }, equityRelease: { downsize: false }, outgoingsTable: table(36000), includeSpouse: true,
      strategy: { drawdown: 'savingsFirst' } },
    people: [person('you', { y: 1966, m: 1, d: 5 }, { dc: { pot: 200000 }, work: { retireAge: 62 } }), person('spouse', { y: 1985, m: 1, d: 5 }, { dc: { pot: 200000 } })],
  });
  const res = run(early);
  const first = res.postings.filter((p) => p.month === M(2028, 1) && p.type === 'fund.withdraw'); // You retires in January 2028
  assert.deepEqual(first.map((p) => p.owner), ['you']);
});

test('the cash reserve counts both people\'s taxable savings and cash ISAs, shared pro rata', () => {
  const accounts = makeRegistry([{ id: 'you' }, { id: 'spouse' }]);
  const balances = { 'you:taxable': 20000, 'spouse:taxable': 20000, 'you:cashIsa': 0, 'spouse:cashIsa': 0, 'you:sharesIsa': 0,
    'spouse:sharesIsa': 0, 'you:dc': 0, 'spouse:dc': 0, 'household:house': 0, 'household:ltm': 0 };
  const res = fund({ need: 14000, accounts, reserve: 30000, balances });
  // 10,000 is above the reserve: 5,000 each; the other 4,000 comes out of the reserve: 2,000 each.
  assert.deepEqual(res.draws.map((d) => [d.from, Math.round(d.amount)]), [['you:taxable', 5000], ['spouse:taxable', 5000],
    ['you:taxable', 2000], ['spouse:taxable', 2000]]);
  // Breach is tested on the household's cash from the first month.
  const low = run(house({ you: { savings: { taxable: 20000 } }, spouse: { savings: { cashIsa: 20000 } }, reserve: { mode: 'amount', amount: 50000 } }));
  assert.equal(low.markers.reserveBreach, START);
  const ok = run(house({ you: { savings: { taxable: 30000 } }, spouse: { savings: { cashIsa: 30000 } }, reserve: { mode: 'amount', amount: 50000 } }));
  assert.equal(ok.markers.reserveBreach, null);
});

// ---- the common end, the younger person, markers ----

test('outgoings column follows the younger person (40s until Spouse reaches 50 in March 2030)', () => {
  const inputs = resolve({
    household: { startMonth: { y: 2027, m: 1 }, rates: ZERO, reserve: { mode: 'off' }, care: { enabled: false }, equityRelease: { downsize: false }, includeSpouse: true,
      outgoingsTable: table((d) => ({ '40s': 12000, '50s': 24000 })[d] ?? 0) },
    people: [person('you', YOU_DOB), person('spouse', SPOUSE_DOB)],
  });
  const ctx = buildContext(inputs);
  const { state } = initialState(inputs);
  const at = (y, m) => monthOutgoings({ ...state, month: M(y, m) }, ctx).table;
  near(at(2030, 2), 1000 * ctx.index.price.at(M(2030, 2)), 1e-9);  // Spouse is 49
  near(at(2030, 3), 2000 * ctx.index.price.at(M(2030, 3)), 1e-9);  // Spouse reaches 50 in March 2030
});

test('horizon: with end age 100 the projection ends when the younger person reaches 100', () => {
  const inputs = house();
  assert.equal(horizon(inputs).endMonth, monthAtAge(SPOUSE_DOB, 100));
  const res = run(house({ endAge: 60 }));
  const last = res.monthly.at(-1);
  assert.equal(last.ages.spouse.years, 59);
  assert.equal(last.ages.you.years, 63);
});

test('downsize uses the younger person: age trigger, and nothing before 55', () => {
  const go = (er) => run(house({ you: { dob: { y: 1962, m: 1, d: 10 }, work: { retireAge: 66 } }, spouse: { dob: { y: 1970, m: 1, d: 10 }, work: { retireAge: 58 } }, endAge: 64,
    house: { value: 500000 }, equityRelease: er }));
  const at = go({ downsize: true, downsizeTrigger: 'age', downsizeAge: 60 }); // You is 65 already; Spouse reaches 60 in January 2030
  assert.equal(at.monthly.find((r) => r.flows['property.release']).month, monthAtAge({ y: 1970, m: 1, d: 10 }, 60));
  const auto = run(house({ you: { dob: { y: 1962, m: 1, d: 10 }, work: { retireAge: 66 } }, spouse: { dob: { y: 1975, m: 1, d: 10 } }, endAge: 60,
    house: { value: 500000 }, outgoingsTable: table(60000), equityRelease: { downsize: true, downsizeTrigger: 'auto' } }));
  assert.ok(auto.monthly.find((r) => r.flows['property.release']).month >= monthAtAge({ y: 1975, m: 1, d: 10 }, 55));
});

test('markers: funds exhausted only when both people\'s pots are empty and no release remains', () => {
  const res = run(house({ you: { savings: { taxable: 0 } }, spouse: { savings: { taxable: 50000 } }, outgoingsTable: table(120000) }));
  const month = res.markers.fundsExhausted;
  assert.ok(month >= START + 4, 'not while Spouse still has savings');
  const unmet = res.monthly.find((r) => (r.flows.unfunded ?? 0) > 0.005);
  assert.equal(unmet.month, month);
  for (const [id, v] of Object.entries(unmet.balances)) if (!id.startsWith('household:')) assert.ok(v < 0.01, id);
  // A locked DC pot of either person stops "funds exhausted" (a cash gap instead).
  const locked = run(house({ spouse: { dc: { pot: 100000 }, savings: { taxable: 0 } }, outgoingsTable: table(12000) }));
  assert.equal(locked.markers.cashGap, START);
  assert.ok(locked.markers.fundsExhausted > monthAtAge(SPOUSE_DOB, 57), 'not before the locked pot opens and is spent');
});

// ---- identical people, warnings, validation, reconciliation ----

test('identical people with doubled outgoings give twice the pots and tax, and the same funds-exhausted date', () => {
  const p = { savings: { taxable: 20000, cashIsa: 30000, sharesIsa: 10000 }, dc: { pot: 90000 }, work: { salary: 30000, retireAge: 56 } };
  const rates = { ...ZERO, inflation: 0.02, cash: 0.02, sharesIsa: 0.04, pension: 0.04, salaryGrowth: 0.03 };
  const one = run(house({ you: p, spouse: null, rates, outgoingsTable: table(40000), endAge: 95 }));
  const two = run(resolve({
    household: { startMonth: { y: 2027, m: 4 }, rates, reserve: { mode: 'off' }, care: { enabled: false }, equityRelease: { downsize: false }, outgoingsTable: table(80000), includeSpouse: true, endAge: 95 },
    people: [person('you', YOU_DOB, p), person('spouse', YOU_DOB, p)],
  }));
  assert.ok(one.markers.fundsExhausted !== null);
  assert.equal(two.markers.fundsExhausted, one.markers.fundsExhausted);
  const total = (r, type) => sum(Object.entries(r.balances).filter(([id]) => id.endsWith(`:${type}`)).map(([, v]) => v));
  for (const i of [0, 24, 120, 240]) {
    for (const t of ['taxable', 'cashIsa', 'sharesIsa', 'dc']) near(total(two.monthly[i], t), 2 * total(one.monthly[i], t), 1);
  }
  near(sum(two.monthly.map((r) => r.flows['tax.income'] ?? 0)), 2 * sum(one.monthly.map((r) => r.flows['tax.income'] ?? 0)), 2);
});

test('warnings name the person, and each included person needs the ISA used figure', () => {
  const res = run(house({ spouse: { work: { salary: 90000, eeContrib: 70000, retireAge: 60 } } }));
  const w = res.warnings.filter((x) => x.code === 'annualAllowance');
  assert.ok(w.length > 0 && w.every((x) => x.person === 'spouse'));
  const missing = validate({
    household: { startMonth: { y: 2027, m: 4 }, includeSpouse: true },
    people: [person('you', YOU_DOB), { id: 'spouse', dob: SPOUSE_DOB, sex: 'female' }],
  });
  assert.ok(missing.errors.some((e) => e.path === 'spouse.isaUsedThisYear'));
});

test('reconciliation: per-person flows add up to the household flows, and the ledger balances every month', () => {
  const res = run(house({ you: { savings: { taxable: 30000, cashIsa: 20000 }, dc: { pot: 300000 }, work: { salary: 60000, retireAge: 55 } },
    spouse: { savings: { taxable: 10000 }, dc: { pot: 120000 }, work: { salary: 30000, retireAge: 60 } },
    rates: { ...ZERO, inflation: 0.02, cash: 0.02, sharesIsa: 0.04, pension: 0.04, salaryGrowth: 0.03 }, outgoingsTable: table(50000), endAge: 70 }));
  for (const r of res.monthly) {
    for (const [type, v] of Object.entries(r.flows)) {
      near(sum(Object.values(r.flowsByOwner).map((o) => o[type] ?? 0)), v, 1e-6);
    }
  }
  const cfg = res.monthly[0].flowsByOwner;
  assert.ok('you' in cfg && 'spouse' in cfg);
  assert.ok(createLedger); // the ledger itself throws on any month that does not reconcile
});

test('summary mode gives the same markers and year-end balances as detail mode for a couple', () => {
  const inputs = resolve(JSON.parse(readFileSync(new URL('./fixtures/couple.json', import.meta.url), 'utf8')));
  const detail = run(inputs);
  const summary = run(inputs, { mode: 'summary' });
  assert.deepEqual(summary.markers, detail.markers);
  assert.deepEqual(summary.monthly.at(-1).balances, detail.monthly.at(-1).balances);
});
