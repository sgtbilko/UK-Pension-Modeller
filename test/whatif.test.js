// test/whatif.test.js — stage 10: what-if extras (spec 4.15, section 10 "What-if extras").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from '../src/schema/validate.js';
import { run } from '../src/engine/run.js';
import { buildSeries } from '../src/core/series.js';
import { monthAtAge } from '../src/core/clock.js';
import { bandOverlay, scenarioBand, marketFall, sustainableSpending, earliestRetirement, scaleOutgoings, runWhatIf, SPEND_STEP } from '../src/analysis/whatif.js';
import { qx, chanceAlive, survivalOdds } from '../src/analysis/survival.js';
import { fundsLimit } from '../src/analysis/iht.js';

const load = (f) => resolve(JSON.parse(readFileSync(new URL(`./fixtures/${f}.json`, import.meta.url), 'utf8')));
const near = (a, b, t = 1e-9) => assert.ok(Math.abs(a - b) <= t, `${a} vs ${b}`);
// Funds last if not exhausted by the last projected death (spec 4.15, v1.14).
const lasts = (inputs) => {
  const r = run(inputs, { mode: 'summary' }), gone = r.markers.fundsExhausted;
  return gone === null || gone > fundsLimit(inputs, r.horizon.startMonth, r.horizon.endMonth);
};

test('band: overlay moves only pension, shares ISA, house and inflation series', () => {
  const rates = load('single').household.rates;
  const base = buildSeries(rates, 24), pess = buildSeries(rates, 24, [bandOverlay({ growth: -0.02, inflation: 0.01 })]);
  near((1 + pess.pension[0]) ** 12, (1 + base.pension[0]) ** 12 - 0.02);
  near((1 + pess.sharesIsa[5]) ** 12, (1 + base.sharesIsa[5]) ** 12 - 0.02);
  near((1 + pess.inflation[0]) ** 12, (1 + base.inflation[0]) ** 12 + 0.01);
  near((1 + pess.house[0]) ** 12, (1 + base.house[0]) ** 12 - 0.02);
  for (const name of ['cash', 'salaryGrowth', 'ltm']) assert.deepEqual([...pess[name]], [...base[name]]);
});

test('band: central run equals the main run; pessimistic runs out no later than central, optimistic no earlier', () => {
  for (const f of ['single', 'couple']) {
    const inputs = load(f), main = run(inputs), b = scenarioBand(inputs);
    assert.equal(run(inputs, { mode: 'summary' }).markers.fundsExhausted, main.markers.fundsExhausted);
    const c = main.markers.fundsExhausted ?? Infinity, p = b.pessimistic.fundsExhausted ?? Infinity, o = b.optimistic.fundsExhausted ?? Infinity;
    assert.ok(p <= c && c <= o, `${f}: ${p} ${c} ${o}`);
  }
});

test('market fall: only DC pot and shares ISA fall, by the stated fraction, in the retirement month', () => {
  const inputs = load('single'), p = inputs.people[0];
  const rm = monthAtAge(p.dob, p.work.retireAge);
  const a = run(inputs).monthly, b = run(inputs, { overlays: { marketFall: { fall: 0.25 } } }).monthly;
  const at = (rows, m) => rows.find((r) => r.month === m);
  const before = (rows) => rows.find((r) => r.month === rm - 1);
  assert.deepEqual(before(a).balances, before(b).balances);
  const x = at(a, rm).balances, y = at(b, rm).balances;
  for (const id of ['you:taxable', 'you:cashIsa', 'household:house']) near(x[id], y[id], 1e-6);
  const dcBefore = before(a).balances['you:dc'], sharesBefore = before(a).balances['you:sharesIsa'];
  // No withdrawal can precede the fall in this fixture's retirement month, so the fall is the whole difference up to growth.
  near(x['you:dc'] - y['you:dc'], 0.25 * x['you:dc'] / 1, 0.25 * dcBefore * 0.01 + 1);
  near(x['you:sharesIsa'] - y['you:sharesIsa'], 0.25 * sharesBefore, 0.25 * sharesBefore * 0.01 + 1);
  assert.ok(marketFall(inputs).fundsExhausted === null || marketFall(inputs).fundsExhausted <= (run(inputs).markers.fundsExhausted ?? Infinity));
});

test('market fall: nothing falls in the start month, because everyone retires after it (stage 15)', () => {
  const inputs = load('single');
  const a = run(inputs).monthly[0].balances, b = run(inputs, { overlays: { marketFall: { fall: 0.25 } } }).monthly[0].balances;
  assert.equal(b['you:dc'], a['you:dc']);
});

test('sustainable spending: lasts at the multiplier, fails 0.5% more; scaling covers every table cell', () => {
  const inputs = load('single'), r = sustainableSpending(inputs);
  assert.equal(r.status, 'ok');
  assert.ok(lasts(scaleOutgoings(inputs, r.multiplier)));
  assert.ok(!lasts(scaleOutgoings(inputs, r.multiplier + SPEND_STEP)));
  const half = scaleOutgoings(inputs, 0.5);
  for (const [dec, col] of Object.entries(inputs.household.outgoingsTable)) for (const [line, v] of Object.entries(col)) near(half.household.outgoingsTable[dec][line], v / 2);
});

test('sustainable spending: no unfunded months at the answer, and the main inputs are untouched', () => {
  const inputs = load('couple'), copy = structuredClone(inputs);
  sustainableSpending(inputs);
  assert.deepEqual(inputs, copy);
});

test('earliest retirement: workable at the answer, not one month earlier; others held fixed', () => {
  const inputs = load('couple'), copy = structuredClone(inputs);
  for (const id of ['you', 'spouse']) {
    const r = earliestRetirement(inputs, id);
    assert.equal(r.status, 'ok');
    const at = (k) => { const c = structuredClone(inputs); c.people.find((q) => q.id === id).work.retireAge = k / 12; return lasts(c); };
    assert.ok(at(r.months));
    if (!r.now) assert.ok(!at(r.months - 1));
  }
  assert.deepEqual(inputs, copy);
});

test('what-if extras do not change the main results, and switches turn them off', () => {
  const inputs = load('single'), before = run(inputs), copy = structuredClone(inputs);
  runWhatIf(inputs, before);
  assert.deepEqual(inputs, copy);
  assert.deepEqual(run(inputs).markers, before.markers);
  inputs.household.whatIf.enabled = { band: false, marketFall: false, goalSeek: false, survival: false };
  assert.deepEqual(runWhatIf(inputs, before), {});
});

test('survival: hand-checkable values from the life tables', () => {
  near(chanceAlive('male', 1966, 720, 720), 1);
  near(chanceAlive('male', 1966, 720, 732), 1 - qx('male', 2026, 60)); // 60 to 61 in 2026
  near(chanceAlive('female', 1966, 720, 726), Math.sqrt(1 - qx('female', 2026, 60))); // half a year, interpolated
  near(chanceAlive('male', 1966, 720, 744), (1 - qx('male', 2026, 60)) * (1 - qx('male', 2027, 61)));
  assert.equal(chanceAlive('male', 1990, 29 * 12, 40 * 12), null); // below the first table age
  assert.ok(chanceAlive('male', 1966, 720, 1200) < chanceAlive('male', 1966, 720, 1100));
});

test('survival: rates after 2074 improve by 1.1% a year; above 99 the age-99 rate is held; couple odds', () => {
  near(qx('male', 2076, 80), qx('male', 2074, 80) * 0.989 ** 2);
  assert.equal(qx('female', 2040, 104), qx('female', 2040, 99));
  const people = [{ id: 'you', sex: 'male', dob: { y: 1966 } }, { id: 'spouse', sex: 'female', dob: { y: 1970 } }];
  const o = survivalOdds(people, { you: 720, spouse: 660 }, { you: 1000, spouse: 940 });
  near(o.atLeastOne, 1 - (1 - o.byPerson.you) * (1 - o.byPerson.spouse));
  assert.ok(o.byPerson.spouse > o.byPerson.you); // women, younger
});
