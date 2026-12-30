// test/ui.test.js — stage 9: output modules, the page logic (in jsdom) and the bundle.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { resolve } from '../src/schema/validate.js';
import { run } from '../src/engine/run.js';
import { annualRows } from '../src/output/annual.js';
import { yearTable, columnsFor } from '../src/output/table.js';
import { buildHeadline } from '../src/output/headline.js';
import { inBasis, gbp, gbpShort, ageWords } from '../src/output/display.js';
import { buildPage } from '../build.js';

const couple = () => resolve(JSON.parse(readFileSync(new URL('./fixtures/couple.json', import.meta.url), 'utf8')));
const single = () => resolve(JSON.parse(readFileSync(new URL('./fixtures/single.json', import.meta.url), 'utf8')));
const near = (a, b, t = 0.01) => assert.ok(Math.abs(a - b) <= t, `${a} vs ${b}`);

test('display: formats and basis', () => {
  assert.equal(gbp(1234.6), '£1,235'); assert.equal(gbp(-50), '−£50');
  assert.equal(gbpShort(1190000), '£1.19m'); assert.equal(gbpShort(516000), '£516k');
  assert.equal(ageWords({ years: 88, months: 4 }), '88 and 4 months'); assert.equal(ageWords({ years: 92, months: 1 }), '92 and 1 month');
  assert.equal(ageWords({ years: 100, months: 0 }), '100');
  near(inBasis(110, 1.1, 'today'), 100); assert.equal(inBasis(110, 1.1, 'actual'), 110);
});

test('table: income tax by person; actual basis equals the annual roll-up; withdrawals split adds up', () => {
  assert.equal(columnsFor(['you']).length, 26);
  assert.equal(columnsFor(['you', 'spouse']).length, 27);
  assert.deepEqual(columnsFor(['you', 'spouse']).filter((c) => c.label.startsWith('Income tax')).map((c) => c.label), ['Income tax (You)', 'Income tax (Spouse)']);
  const inputs = couple(), res = run(inputs);
  const rows = yearTable(res.monthly, 'actual'), ann = annualRows(res.monthly);
  assert.equal(rows.length, ann.length);
  rows.forEach((r, i) => {
    near(r.salary, ann[i].flows['income.salary'] ?? 0, 0.01);
    near(r.dcPlanned + r.dcShortfall + r.savingsDrawn, (ann[i].flows['dc.planned'] ?? 0) + (ann[i].flows['fund.withdraw'] ?? 0), 0.01);
    near(r.taxable, ann[i].balances.taxable, 0.01); near(r.house, ann[i].balances.house, 0.01);
  });
  assert.match(rows[0].age, /^\d+\/\d+$/);
  const today = yearTable(res.monthly, 'today');
  assert.ok(today.at(-1).outgoings < rows.at(-1).outgoings);
  near(today.reduce((s, r) => s + r.unfunded, 0), res.unfundedTotal.real, 1);
});

test('headline: funds exhausted, notes, single person', () => {
  const inputs = couple(), res = run(inputs);
  const h = buildHeadline(inputs, res, 'today');
  assert.match(h.exhausted.title, /^Funds exhausted at age \d+( and \d+ months?)? \(\w+ \d{4}\)$/);
  assert.match(h.exhausted.text, /younger person, Spouse/);
  assert.ok(!h.notes.some((n) => n.kind === 'couple')); // each scenario tile says what it assumes
  assert.equal(h.tiles.outgoings.value, '£40,000');
  const s = single(), hs = buildHeadline(s, run(s), 'actual');
  assert.doesNotMatch(hs.exhausted?.text ?? '', /younger person/);
});

test('headline: funds that last say so', () => {
  const inputs = single(); inputs.people[0].savings.taxable = 5e7; // far more than needed
  const h = buildHeadline(inputs, run(inputs), 'today');
  assert.equal(h.exhausted, null); assert.match(h.lasts.title, /^Funds last to the end date/);
});

async function page() {
  const dom = new JSDOM('<!doctype html><div id="app"></div>', { pretendToBeVisual: true });
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, Node: dom.window.Node });
  const { mount } = await import('../src/ui/main.js');
  const root = dom.window.document.getElementById('app');
  const store = mount(root, new Date(2026, 11, 18));
  await new Promise((r) => setTimeout(r, 0));
  return { root, store, doc: dom.window.document };
}

test('page: blank start lists what is missing; example shows results; spouse switch; basis switch', async () => {
  const { root, store, doc } = await page();
  assert.equal(store.state.raw.household.startMonth.y, 2027); assert.equal(store.state.raw.household.startMonth.m, 1);
  assert.equal(store.state.screen, 'about'); // the page opens on About you (stage 15)
  store.setScreen('results');
  assert.match(root.textContent, /Fill in the required inputs/);
  assert.match(root.textContent, /You: dob is required \(About you\)/);
  assert.doesNotMatch(root.textContent, /Spouse: dob/);
  assert.equal(store.state.status, 'blank');

  await store.loadExample();
  assert.equal(store.state.status, 'done');
  assert.match(root.textContent, /Funds last to the (last death|model end)|Exhausted \w+ \d{4}/);
  assert.equal(root.querySelectorAll('tbody tr').length > 40, true);
  assert.equal(root.querySelectorAll('table.t thead th').length, 27);
  assert.match(root.textContent, /Results assume both alive/);
  const todayText = root.querySelector('.tile-value').textContent;

  store.setBasis('actual');
  assert.match(root.textContent, /actual values/);
  assert.equal(root.querySelector('[data-basis=actual]').getAttribute('aria-pressed'), 'true');

  store.setScreen('about');
  assert.equal(root.querySelector('.switch').getAttribute('aria-checked'), 'true');
  assert.equal(doc.getElementById('f-you-dob').value, '1976-06-15');
  assert.equal(doc.getElementById('f-you-sex').value, 'male');
  store.setScreen('income');
  assert.equal(doc.getElementById('f-you-work-salary').value, '66000');
  store.setScreen('results');
  await store.set('household', 'includeSpouse', false);
  assert.equal(store.state.status, 'done');
  assert.doesNotMatch(root.textContent, /Results assume both alive/);
  assert.match(root.querySelector('.t tbody td').textContent, /^\d+$/);
  assert.ok(todayText.length > 0);
});

test('page: typing a value reruns; invalid value shows an error; reset clears', async () => {
  const { root, store, doc } = await page();
  await store.loadExample();
  store.setScreen('results');
  const before = root.querySelector('.scenario-detail h2').textContent;
  store.setScreen('income');
  const input = doc.getElementById('f-you-work-salary');
  input.value = '30000'; input.dispatchEvent(new doc.defaultView.Event('change'));
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(store.state.raw.people[0].work.salary, 30000);
  store.setScreen('results');
  assert.notEqual(root.querySelector('.scenario-detail h2').textContent, before);
  store.setScreen('assumptions');
  const age = doc.getElementById('f-you-work-retireAge');
  age.value = '200'; age.dispatchEvent(new doc.defaultView.Event('change'));
  await new Promise((r) => setTimeout(r, 5));
  assert.match(doc.getElementById('f-you-work-retireAge-err').textContent, /at most 120/);
  assert.equal(store.state.status, 'invalid');
  await store.reset();
  assert.equal(store.state.status, 'blank');
});

test('bundle: builds one self-contained page', async () => {
  const html = await buildPage();
  assert.match(html, /<script type="module">/);
  assert.equal((html.match(/<script/g) ?? []).length, 1);
  assert.doesNotMatch(html, /\/\*(STYLES|SCRIPT)\*\//);
  assert.doesNotMatch(html, /<script[^>]+src=|<link[^>]+href=|https?:\/\/[^"' )]+\.(js|css)/);
  assert.ok(html.length > 50000);
});

// ---- Stage 10: chart and what-if extras ----
import { chartData, LAYERS } from '../src/output/chart.js';
import { runWhatIf } from '../src/analysis/whatif.js';

test('headline (stage 10): scenario range, market fall, survival, goal-seek tiles, only what is switched on', () => {
  const inputs = couple(), res = run(inputs), an = runWhatIf(inputs, res);
  const h = buildHeadline(inputs, res, 'today', an);
  const labels = h.facts.map((f) => f.label);
  assert.deepEqual(labels, ['Scenario range', 'Market fall at retirement', 'Survival odds on that date']);
  assert.match(h.facts[0].text, /at age .* in the pessimistic scenario; they last to the last death in the optimistic scenario/i);
  assert.match(h.facts[1].text, /25% fall in DC pots and stocks-and-shares ISAs/);
  assert.match(h.facts[2].text, /You \d+%, Spouse \d+%; at least one of you \d+%/);
  assert.ok(h.tiles.spending && h.tiles.retire_you && h.tiles.retire_spouse);
  assert.match(h.tiles.retire_you.label, /Earliest retirement: You/);
  const off = buildHeadline(inputs, res, 'today', {});
  assert.deepEqual(off.facts, []); assert.ok(!off.tiles.spending && !off.tiles.retire_you);
  const s = single(), hs = buildHeadline(s, run(s), 'today', runWhatIf(s, run(s)));
  assert.equal(hs.tiles.retire_you.label, 'Earliest retirement');
  assert.match(hs.facts.at(-1).text, /chance of being alive at that age/);
});

test('chart data: layers add up to the table, markers in order, band only when asked', () => {
  const inputs = couple(), res = run(inputs), an = runWhatIf(inputs, res);
  const c = chartData(inputs, res, 'actual', {}), rows = yearTable(res.monthly, 'actual');
  assert.equal(c.points.length, rows.length); assert.equal(c.band, null);
  c.points.forEach((p, i) => {
    near(p.layers.taxable, rows[i].taxable); near(p.layers.dc, rows[i].dc);
    near(p.layers.house, Math.max(0, rows[i].house - rows[i].ltm), 0.01);
    near(p.total, LAYERS.reduce((t, l) => t + p.layers[l.id], 0));
  });
  assert.ok(c.points.every((p, i) => i === 0 || p.x > c.points[i - 1].x));
  assert.ok(c.marks.some((m) => m.text === 'You: retires') && c.marks.some((m) => m.text === 'Spouse: State Pension'));
  assert.ok(c.marks.some((m) => m.kind === 'exhausted'));
  const withBand = chartData(inputs, res, 'actual', an);
  assert.equal(withBand.band.pessimistic.length, c.points.length);
  assert.ok(withBand.band.pessimistic.at(-1).total <= withBand.band.optimistic.at(-1).total);
});

test('page (stage 10): chart, key, tabs, band tick box, tiles and facts', async () => {
  const { root, store } = await page();
  await store.loadExample();
  await store.set('household', 'care.enabled', false); await store.set('household', 'equityRelease.downsize', false); // the home and care plan is tested in stage 21
  for (const band of ['80-84', '85-89', '90-94', '95-99', '100+']) for (const [line, v] of Object.entries({ bills: 0, holidays: 0, car: 0, extras: 80000 })) await store.set('household', `outgoingsTable.${band}.${line}`, v);
  store.setScreen('results');
  assert.ok(root.querySelector('svg.chart path'));
  assert.ok(root.querySelector('ul.key').textContent.includes('DC pots'));
  assert.match(root.textContent, /Scenario range/); assert.match(root.textContent, /Sustainable spending/);
  assert.match(root.textContent, /Earliest retirement: Spouse/);
  const box = root.querySelector('.check input');
  assert.equal(box.checked, false);
  const pathsOff = root.querySelectorAll('svg.chart path').length;
  box.checked = true; box.dispatchEvent(new window.Event('change'));
  assert.ok(root.querySelectorAll('svg.chart path').length > pathsOff);
  assert.match(root.querySelector('ul.key').textContent, /Scenario range/);
  root.querySelectorAll('[id^=chart-tab]')[1].click();
  assert.equal(root.querySelectorAll('[id^=chart-tab]')[1].getAttribute('aria-selected'), 'true');
  assert.match(root.querySelector('ul.key').textContent, /Net income/);
  assert.equal(root.querySelector('.check'), null);
});
