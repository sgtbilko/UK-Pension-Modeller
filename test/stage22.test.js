// test/stage22.test.js — stage 22: home and care screens, results and the new rules (spec 4.20).
// Hand-checked with no inflation or growth.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { resolve } from '../src/schema/validate.js';
import { loadSettings, buildSettingsFile } from '../src/schema/settingsFile.js';
import { run } from '../src/engine/run.js';
import { failsBy, shiftCareAges, lateSale, moveDate, runWhatIf } from '../src/analysis/whatif.js';
import { buildHeadline } from '../src/output/headline.js';
import { homeCareView, homeEvents } from '../src/output/homeCare.js';
import { chartData } from '../src/output/chart.js';
import { monthIndex as M } from '../src/core/clock.js';
import { carePlan } from '../src/engine/care.js';
import { DECADES } from '../src/schema/inputs.js';

const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
const ZERO = { inflation: 0, salaryGrowth: 0, cash: 0, sharesIsa: 0, pension: 0, house: 0, ltm: 0 };
const LINES = { bills: 12000, food: 6000, holidays: 2400, car: 1200, extras: 3600 };
const tableOf = (lines) => Object.fromEntries(DECADES.map((d) => [d, { ...lines }]));
const JUNE = (y) => M(y, 6);

function inputs({ care = {}, lines = LINES, you = {}, house = 400000, ...household } = {}) {
  return resolve({ household: { startMonth: { y: 2027, m: 4 }, rates: ZERO, reserve: { mode: 'off' }, outgoingsTable: tableOf(lines), endAge: 90,
    house: { value: house }, care: { careAge: 65, moveAge: 70, nursingAge: 75, growth: 0, ...care }, equityRelease: { downsize: false }, ...household },
  people: [{ id: 'you', dob: { y: 1965, m: 6, d: 15 }, sex: 'male', isaUsedThisYear: 0, statePension: { amount: 0 }, savings: { cashIsa: 2e6 }, work: { retireAge: 63 }, ...you }] });
}

/** Under the minimum pension age with a locked pot and no savings: a dated item is exactly that many months short. */
const shortFor = (months, extra = {}) => inputs({ care: { enabled: false }, house: 0, lines: { bills: 0, food: 0, holidays: 0, car: 0, extras: 0 },
  you: { dob: { y: 1977, m: 6, d: 15 }, savings: {}, dc: { pot: 500000 }, work: { retireAge: 55 } },
  datedItems: [{ id: 'a', name: 'Cost', type: 'annual', amount: 12000, startMonth: { y: 2028, m: 1 }, endMonth: { y: 2028, m: months }, inflationLinked: false }],
  ...extra });

test('a shortfall counts as failure only when it lasts more than the set number of months (default 3)', () => {
  const three = run(shortFor(3)), four = run(shortFor(4));
  assert.equal(three.markers.longShortfall, null);
  assert.deepEqual(four.markers.longShortfall, { from: M(2028, 1), at: M(2028, 4) });
  assert.equal(four.markers.fundsExhausted, null); // a locked pot: a cash gap, not run out
  assert.equal(failsBy(three.markers, Infinity), false);
  assert.equal(failsBy(four.markers, M(2028, 4)), true);
  assert.equal(failsBy(four.markers, M(2028, 3)), false); // it has not yet lasted too long
  assert.equal(run(shortFor(4, { whatIf: { shortfallMonths: 4 } })).markers.longShortfall, null);
});

test('scenario tile: a long shortfall is red and says from when; a short one is not', () => {
  const tile = (i) => buildHeadline(i, run(i), 'actual').tiles.exhausted;
  assert.equal(tile(shortFor(3)).value, 'Funds last');
  const t = tile(shortFor(4));
  assert.equal(t.value, 'Short from Jan 2028');
  assert.equal(t.alert, true);
  assert.match(t.lines[0], /^Short for more than 3 months from Jan 2028: you 50 years/);
});

test('sustainable spending treats a long shortfall as failure', () => {
  const i = shortFor(4);
  assert.equal(runWhatIf(i, run(i)).spending.status, 'none');
  const ok = shortFor(3);
  assert.notEqual(runWhatIf(ok, run(ok)).spending.status, 'none');
});

test('what-if move date: only care at home, the move and nursing care shift, by 5 years each way', () => {
  const i = inputs();
  const early = shiftCareAges(i, -5);
  assert.deepEqual([early.household.care.careAge, early.household.care.moveAge, early.household.care.nursingAge], [60, 65, 70]);
  assert.equal(early.household.equityRelease.downsizeAge, i.household.equityRelease.downsizeAge);
  assert.equal(early.people[0].work.retireAge, 63);
  assert.equal(i.household.care.moveAge, 70); // the inputs are not changed
  const mv = moveDate(i);
  assert.equal(mv.earlier.events.sale.month, JUNE(2031)); // moves June 2030, sold 12 months later
  assert.equal(mv.later.events.sale.month, JUNE(2041));
});

test('what-if late sale: 36 months after the house empties at 70% of the projected value', () => {
  const s = lateSale(inputs());
  assert.equal(s.events.sale.month, JUNE(2038));
  near(s.events.sale.price, 280000);
  near(s.events.sale.costs, 5000 + 0.015 * 280000);
  near(s.events.sale.cash, 280000 - 9200);
});

test('results section: timeline, care costs by tax year, sale breakdown and the cash needed before the sale', () => {
  const i = inputs(), v = homeCareView(i, run(i), 'actual');
  assert.deepEqual(v.timeline.map((e) => `${e.date}: ${e.text}`), ['June 2030: Care at home starts',
    'June 2035: Moves to a retirement home', 'June 2036: House sale', 'June 2040: Nursing care starts']);
  near(v.years.find((y) => y.taxYear === '2036-37').retirementHome, 69000);
  near(v.years.find((y) => y.taxYear === '2041-42').nursing, 82000);
  assert.deepEqual(v.sale.map((r) => r.name), ['Sale price', 'Less selling costs', 'Cash released']);
  near(v.sale.at(-1).amount, 400000 - 11000);
  // June 2035 to May 2036, no income: retirement home £69,000, half the bills £6,000 and extras £3,600.
  near(v.cash.amount, 78600);
  assert.equal(v.cash.warning, '');
  assert.match(v.notes.join(' '), /include care/);
});

test('results section: a warning when the cash needed before the sale cannot be met', () => {
  const i = inputs({ you: { savings: { cashIsa: 100000 } } }), res = run(i), v = homeCareView(i, res, 'actual');
  assert.match(v.cash.warning, /^This cannot be met: £\d/);
});

test('results section: nothing to show with the plan and releases off', () => {
  const i = inputs({ care: { enabled: false } });
  assert.equal(homeCareView(i, run(i), 'actual'), null);
});

test('graph markers: the home and care events, with the mortgage draw and no old equity release marker', () => {
  const i = inputs({ you: { savings: { cashIsa: 100000 } }, equityRelease: { downsize: true, downsizeAge: 65, lifetimeMortgage: true, ltmTrigger: 'auto' } });
  const res = run(i), texts = chartData(i, res, 'actual').marks.map((m) => m.text);
  for (const t of ['Downsize', 'Mortgage first draw', 'Care starts', 'Moves', 'House sale']) assert.ok(texts.includes(t), `${t} in ${texts}`);
  assert.ok(!texts.includes('Equity release'));
  assert.equal(res.events.downsize, JUNE(2030));
});

test('moving together: one event for both', () => {
  const i = resolve({ household: { startMonth: { y: 2027, m: 4 }, includeSpouse: true, care: { move: 'together' }, house: { value: 300000 } },
    people: ['you', 'spouse'].map((id) => ({ id, dob: { y: id === 'you' ? 1965 : 1967, m: 6, d: 15 }, sex: 'male', isaUsedThisYear: 0, work: { retireAge: 63 } })) });
  const moves = homeEvents(i, run(i)).filter((e) => e.kind === 'move');
  assert.equal(moves.length, 1);
  assert.equal(moves[0].text, 'Both of you: move to a retirement home');
});

test('older settings files with no downsize choice load with downsize off; a saved choice is kept', () => {
  const opts = { now: new Date(2026, 11, 29), defaultStartMonth: { y: 2027, m: 1 } };
  const old = loadSettings(readFileSync(new URL('./fixtures/settings-v1.27.json', import.meta.url), 'utf8'), opts);
  assert.equal(old.raw.household.equityRelease.downsize, false);
  assert.ok(old.report.migrated.some((n) => /downsizing is off/.test(n)));
  const file = buildSettingsFile({ raw: { household: { startMonth: { y: 2027, m: 1 } }, people: [{ id: 'you' }] } });
  const fresh = loadSettings(JSON.stringify(file), opts);
  assert.equal(fresh.raw.household.equityRelease?.downsize, undefined); // the default, on, applies
});

test('page: Home and care settings and results section, closed until opened, and a tick for every year', async () => {
  const dom = new JSDOM('<!doctype html><div id="app"></div>', { pretendToBeVisual: true });
  for (const k of ['window', 'document', 'Node', 'Blob', 'URL']) globalThis[k] = dom.window[k] ?? dom.window;
  globalThis.document = dom.window.document;
  const { mount } = await import('../src/ui/main.js');
  const root = dom.window.document.getElementById('app');
  const store = mount(root, new Date(2026, 11, 29));
  await store.loadExample();
  store.setScreen('assumptions');
  assert.ok([...root.querySelectorAll('h2')].some((e) => e.textContent === 'Care and moving'));
  assert.match(root.textContent, /Retirement home and nursing costs include care/);
  assert.equal(root.querySelector('#f-household-care-moveAge').placeholder, '80');
  assert.ok(root.querySelector('#f-household-whatIf-shortfallMonths'));
  store.setScreen('outgoings');
  assert.match(root.textContent, /set on Assumptions, Care and moving/);
  store.setScreen('results');
  const fold = root.querySelector('.fold-home');
  assert.ok(fold && !fold.open);
  assert.match(fold.textContent, /Timeline[\s\S]*House sale/);
  assert.match(root.textContent, /Care and move dates/);
  assert.match(root.textContent, /Late, lower house sale/);
  const { x0, x1 } = store.view().chart;
  const ticks = [...root.querySelectorAll('svg.chart line')].filter((l) => l.getAttribute('stroke') === '#8A93A3');
  assert.equal(ticks.length, Math.floor(x1) - Math.ceil(x0) + 1);
  const labels = [...root.querySelectorAll('svg.chart text')].map((t) => t.textContent).filter((t) => /^20\d\d$/.test(t));
  assert.ok(labels.every((y) => y % 5 === 0) && labels.length > 3);
});

test('long shortfalls also turn the asset tile red and are named in the range and market fall', () => {
  const i = shortFor(4), res = run(i), hd = buildHeadline(i, res, 'actual', runWhatIf(i, res));
  assert.equal(hd.tiles.assets.alert, true);
  assert.match(hd.tiles.assets.note, /^Short for more than 3 months from January 2028, before /);
  assert.match(hd.lasts.title, /^Short for more than 3 months from January 2028/);
  const fact = (label) => hd.facts.find((f) => f.label === label).text;
  assert.match(fact('Scenario range'), /shortfall of more than 3 months/);
  assert.match(fact('Market fall at retirement'), /shortfall of more than 3 months/);
  assert.ok(fact('Survival odds on that date'));
});

test('cash needed before the sale counts from when the house is empty', () => {
  const i = inputs(), res = run(i), v = homeCareView(i, res, 'actual');
  assert.equal(res.events.emptied, JUNE(2035));
  assert.match(v.cash.text, /from June 2035 to May 2036/);
});

test('moving together: if the younger person dies first, the survivor\'s own ages apply, at once if already reached', () => {
  const person = (id, y) => ({ id, dob: { y, m: 6, d: 15 }, sex: id === 'you' ? 'male' : 'female', isaUsedThisYear: 0,
    statePension: { amount: 0 }, savings: { cashIsa: 2e6 }, work: { retireAge: 68 } });
  // You born 1962, the younger spouse 1972: shared dates are care June 2037, move June 2042, nursing June 2052.
  const base = resolve({ household: { startMonth: { y: 2027, m: 4 }, rates: ZERO, reserve: { mode: 'off' }, outgoingsTable: tableOf(LINES), endAge: 90,
    house: { value: 400000 }, care: { careAge: 65, moveAge: 70, nursingAge: 80, growth: 0, move: 'together' }, equityRelease: { downsize: false }, includeSpouse: true },
  people: [person('you', 1962), person('spouse', 1972)] });
  assert.equal(carePlan(base).you.care, JUNE(2037));
  // The spouse dies at 61 (June 2033): You are 71, past your own care and move ages, so both start at once.
  const res = run(base, { overlays: { death: { person: 'spouse', age: 61 } } });
  assert.deepEqual(carePlan(base, res.death).you, { care: JUNE(2033), move: JUNE(2033), nursing: JUNE(2042) });
  const move = homeEvents(base, res).find((e) => e.kind === 'move');
  assert.deepEqual([move.month, move.people], [JUNE(2033), ['you']]);
  const row = (m) => res.monthly[m - res.horizon.startMonth];
  assert.equal(row(JUNE(2033) - 1).refs['spend.care']?.retirementHome ?? 0, 0);
  near(row(JUNE(2033)).refs['spend.care'].retirementHome * 12, base.household.care.retirementHome);
  assert.equal(res.events.emptied, JUNE(2033));
  // The older dies first: the survivor is the younger person, whose dates are unchanged.
  assert.deepEqual(carePlan(base, { survivor: 'spouse', month: JUNE(2030) }).spouse, carePlan(base).spouse);
});

test('a move before the downsize is noted on Results and in the timeline', () => {
  const i = inputs();
  Object.assign(i.household.equityRelease, { downsize: true, downsizeTrigger: 'age', downsizeAge: 80 });
  Object.assign(i.household.care, { careAge: 70, moveAge: 72, nursingAge: 90 });
  const res = run(i);
  assert.ok(res.events.downsizeCancelled !== null);
  assert.match(buildHeadline(i, res).notes.find((n) => n.kind === 'downsizeCancelled').text, /planned downsize is cancelled/);
  assert.ok(homeEvents(i, res).some((e) => e.kind === 'downsizeCancelled'));
});
