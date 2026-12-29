// test/stage20.test.js — stage 20: changes from the review of the build readings (spec 4.19).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { createStore, EXAMPLE } from '../src/ui/store.js';
import { loadSettings } from '../src/schema/settingsFile.js';
import { validate, resolve } from '../src/schema/validate.js';
import { run } from '../src/engine/run.js';
import { buildHeadline } from '../src/output/headline.js';
import { scenarioBand, marketFall } from '../src/analysis/whatif.js';
import { fundsLimit, lastDeath } from '../src/analysis/iht.js';
import { monthIndex as M } from '../src/core/clock.js';

const NOW = new Date(2026, 11, 25);
const ZERO = { inflation: 0, salaryGrowth: 0, cash: 0, sharesIsa: 0, pension: 0, house: 0, ltm: 0 };
const table = (bills) => Object.fromEntries(['20s', '30s', '40s', '50s', '60s', '70-74', '75-79', '80-84', '85-89', '90-94', '95-99', '100+']
  .map((b) => [b, { bills, food: 0, car: 0, holidays: 0, extras: 0, care: 0, residential: 0 }]));

/** One person with £60,000 in cash, spending £24,000 a year (£2,000 a month): funds run out after 30 months. */
const raw = (household = {}, person = {}) => ({
  household: { startMonth: { y: 2027, m: 1 }, rates: ZERO, reserve: { mode: 'off' }, care: { enabled: false }, equityRelease: { downsize: false }, outgoingsTable: table(24000), includeSpouse: false, ...household },
  people: [{ id: 'you', dob: { y: 1970, m: 6, d: 15 }, sex: 'male', isaUsedThisYear: 0, savings: { cashIsa: 60000 }, work: { retireAge: 60 }, ...person }],
});
const oneOff = (y, m, amount, id = 'a') => ({ id, name: 'Roof', type: 'oneoff', amount, startMonth: { y, m } });
const head = (r, basis = 'today') => { const inputs = resolve(r); return { inputs, result: run(inputs), hd: buildHeadline(inputs, run(inputs), basis) }; };

test('funds sentence: 12 months from the month funds run out, a one-off counted once', () => {
  const plain = head(raw());
  const gone = plain.result.markers.fundsExhausted;
  assert.equal(gone, M(2029, 7));
  assert.equal(plain.hd.exhausted.sentence, 'Savings, ISAs and DC pots run out. In the 12 months from July 2029, guaranteed income is £0 and spending, one-offs included, is £24,000.');
  const withItem = head(raw({ datedItems: [oneOff(2029, 7, 5000)] }));
  assert.equal(withItem.result.markers.fundsExhausted, gone);
  assert.match(withItem.hd.exhausted.sentence, /is £29,000\./);
});

test('funds sentence: fewer than 12 months left are totalled and counted', () => {
  // The model ends in June 2050 (age 80); this money runs out in the last few months.
  const r = raw({ endAge: 80 }, { savings: { cashIsa: 2000 * 278 }, statePension: { amount: 0 } });
  const { hd, result } = head(r);
  const left = result.horizon.endMonth - result.markers.fundsExhausted;
  assert.ok(left > 1 && left < 12, `${left}`);
  assert.match(hd.exhausted.sentence, new RegExp(`In the ${left} months left in the model, from `));
  assert.ok(hd.exhausted.sentence.includes(`is £${(left * 2000).toLocaleString('en-GB')}.`));
});

test('tiles: green while funds last to the last death, a later run-out in red; the money sentence is under Scenarios', async () => {
  const dom = new JSDOM('<!doctype html><div id="app"></div>', { pretendToBeVisual: true });
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, Node: dom.window.Node });
  const { mount } = await import('../src/ui/main.js');
  const root = dom.window.document.getElementById('app'), store = mount(root, NOW);
  await store.loadExample();
  await store.set('household', 'care.enabled', false); await store.set('household', 'equityRelease.downsize', false); // the home and care plan is tested in stage 21
  for (const band of ['80-84', '85-89', '90-94', '95-99', '100+']) for (const [line, v] of Object.entries({ bills: 0, holidays: 0, car: 0, extras: 80000 })) await store.set('household', `outgoingsTable.${band}.${line}`, v); store.setScreen('results');
  const both = () => store.view().scenarios[0];
  assert.ok(both().good && !both().alert && both().lines.some((l) => l.kind === 'later'));
  const tile = () => root.querySelector('.scenario');
  assert.ok(tile().classList.contains('good'));
  assert.match(tile().querySelector('.line.later').textContent, /^Would run out in .* if living longer\.$/);
  assert.doesNotMatch(root.querySelector('.scenarios').textContent, /guaranteed income/);
  assert.match(root.querySelector('.fold-scenarios').textContent, /When the money runs out.*guaranteed income is £/);
});

test('outgoings tile: flags one-offs in the first 12 months only', () => {
  const note = (items) => head(raw({ datedItems: items })).hd.tiles.outgoings.note;
  assert.doesNotMatch(note([]), /Leaves out/);
  assert.doesNotMatch(note([oneOff(2028, 1, 9000)]), /Leaves out/);
  assert.doesNotMatch(note([{ ...oneOff(2027, 2, 1000), type: 'annual', endMonth: { y: 2027, m: 12 } }]), /Leaves out/);
  assert.match(note([oneOff(2027, 1, 5000), oneOff(2027, 12, 15000, 'b'), oneOff(2028, 1, 9000, 'c')]), /Leaves out £20,000 of one-off items in the first 12 months$/);
});

test('past start month on loading moves to next month; the current month and later do not move', () => {
  const load = (y, m) => loadSettings(JSON.stringify({ format: 'uk-retirement-model-settings', formatVersion: 1, household: { startMonth: { y, m } } }), { now: NOW, defaultStartMonth: { y: 2027, m: 1 } });
  const past = load(2026, 4);
  assert.deepEqual(past.raw.household.startMonth, { y: 2027, m: 1 });
  assert.equal(past.report.startMoved, true);
  assert.match(past.report.warnings[0], /\(April 2026\) was in the past, so it has been changed to January 2027/);
  for (const [y, m] of [[2026, 12], [2027, 1], [2027, 4]]) {
    const r = load(y, m);
    assert.deepEqual(r.raw.household.startMonth, { y, m });
    assert.deepEqual(r.report.warnings, []);
  }
});

test('Load example starts on the first of next month', async () => {
  const s = createStore(new Date(2027, 2, 10));
  await s.loadExample();
  assert.deepEqual(s.state.raw.household.startMonth, { y: 2027, m: 4 });
  assert.equal(s.state.status, 'done');
  assert.deepEqual(EXAMPLE.household.startMonth, { y: 2027, m: 1 });
});

test('dated items wholly before the start month are errors', () => {
  const errs = (item) => validate(raw({ datedItems: [item] })).errors.map((e) => `${e.path} ${e.message}`);
  assert.match(errs(oneOff(2026, 12, 100))[0], /datedItems\.0\.startMonth is before the model start month/);
  assert.deepEqual(errs(oneOff(2027, 1, 100)), []);
  const annual = (start, end) => ({ id: 'a', name: 'x', type: 'annual', amount: 100, startMonth: start, endMonth: end });
  assert.match(errs(annual({ y: 2025, m: 1 }, { y: 2026, m: 12 }))[0], /datedItems\.0\.endMonth is before the model start month/);
  assert.deepEqual(errs(annual({ y: 2025, m: 1 }, { y: 2027, m: 1 })), []);
  assert.equal(errs(annual({ y: 2026, m: 5 }, { y: 2026, m: 1 })).length, 1);
});

test('scenario range moves house growth in both runs', () => {
  const inputs = resolve(raw({ house: { value: 300000 }, rates: { ...ZERO, house: 0.03 } }));
  const house = (r) => r.monthly.at(-1).balances['household:house'];
  const b = scenarioBand(inputs), central = house(run(inputs, { mode: 'summary' }));
  assert.ok(house(b.pessimistic) < central && central < house(b.optimistic));
});

test('range and market fall are judged at the last projected death', () => {
  // Money runs out after the last projected death but before the model end.
  const r = raw({ endAge: 110 }, { savings: { cashIsa: 2000 * 12 * 30 }, death: { age: 80 } });
  const inputs = resolve(r), result = run(inputs);
  const gone = result.markers.fundsExhausted;
  assert.ok(gone > fundsLimit(inputs, result.horizon.startMonth, result.horizon.endMonth) && lastDeath(inputs, result.horizon.startMonth).age === 80);
  const hd = buildHeadline(inputs, result, 'today', { band: scenarioBand(inputs), marketFall: marketFall(inputs), survival: { byPerson: { you: 0.1 }, atLeastOne: 0.1 } });
  const fact = (label) => hd.facts.find((f) => f.label === label)?.text;
  assert.match(fact('Scenario range'), /^Funds last to the last death in both .* If living longer, funds would run out at age .* in the pessimistic scenario/);
  assert.match(fact('Market fall at retirement'), /funds still last to the last death\. Would run out at age .* if living longer\.$/);
  assert.ok(fact('Survival odds on that date')); // still shown after the last projected death
});

test('page: Year by year stays open when results redraw; dated item wording is on Outgoings', async () => {
  const dom = new JSDOM('<!doctype html><div id="app"></div>', { pretendToBeVisual: true });
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, Node: dom.window.Node });
  const { mount } = await import('../src/ui/main.js');
  const doc = dom.window.document, root = doc.getElementById('app'), store = mount(root, NOW);
  const wait = () => new Promise((r) => setTimeout(r, 20));
  await store.loadExample(); store.setScreen('results');
  const years = () => root.querySelector('details.fold-years');
  assert.equal(years().open, false);
  years().querySelector('summary').click(); await wait();
  assert.equal(years().open, true);
  await store.set('household', 'endAge', 95); await wait();
  assert.equal(years().open, true);
  years().querySelector('summary').click(); await wait();
  store.setBasis('actual'); await wait();
  assert.equal(years().open, false);
  assert.match(years().querySelector('summary').textContent, /Show/);
  // Every collapsible section starts closed; the goal-seek tiles stay outside the fold, in Scenarios.
  assert.deepEqual([...root.querySelectorAll('details.fold')].map((d) => d.open), [false, false, false, false]);
  const goals = [...root.querySelectorAll('.whatif .tiles.goals .tile-label')].map((x) => x.textContent);
  assert.deepEqual(goals, ['Earliest retirement: You', 'Earliest retirement: Spouse', 'Sustainable spending']);
  assert.ok(!root.querySelector('details .tiles'));
  root.querySelector('details.fold-iht').querySelector('summary').click(); await wait();
  store.setBasis('today'); await wait();
  assert.equal(root.querySelector('details.fold-iht').open, true);
  assert.equal(root.querySelector('details.fold-scenarios').open, false);
  store.setScreen('outgoings');
  assert.match(root.textContent, /Enter every amount in today's money\. An inflation-linked item is scaled up/);
});

test('validation cases keep April 2027 when loaded before then', () => {
  const r = loadSettings(readFileSync(new URL('../validation/cases/V01-cash-no-growth.json', import.meta.url), 'utf8'),
    { now: NOW, defaultStartMonth: { y: 2027, m: 1 } });
  assert.deepEqual(r.raw.household.startMonth, { y: 2027, m: 4 });
});
