// test/ui.test.js — stage 9: output modules, the page logic (in jsdom) and the bundle.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { resolve } from '../src/schema/validate.js';
import { run } from '../src/engine/run.js';
import { annualRows } from '../src/output/annual.js';
import { yearTable, COLUMNS } from '../src/output/table.js';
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

test('table: 22 columns; actual basis equals the annual roll-up; withdrawals split adds up', () => {
  assert.equal(COLUMNS.length, 22);
  const inputs = couple(), res = run(inputs);
  const rows = yearTable(res.monthly, 'actual'), ann = annualRows(res.monthly);
  assert.equal(rows.length, ann.length);
  rows.forEach((r, i) => {
    near(r.salary, ann[i].flows['income.salary'] ?? 0, 0.01);
    near(r.dcWithdrawal + r.savingsDrawn, (ann[i].flows['dc.planned'] ?? 0) + (ann[i].flows['fund.withdraw'] ?? 0), 0.01);
    near(r.taxable, ann[i].balances.taxable, 0.01); near(r.house, ann[i].balances.house, 0.01);
  });
  assert.match(rows[0].age, /^\d+\/\d+$/);
  const today = yearTable(res.monthly, 'today');
  assert.ok(today.at(-1).outgoings < rows.at(-1).outgoings);
  near(today.reduce((s, r) => s + r.unfunded, 0), res.unfundedTotal.real, 1);
});

test('headline: funds exhausted, notes, couple caveat, single person', () => {
  const inputs = couple(), res = run(inputs);
  const h = buildHeadline(inputs, res, 'today');
  assert.match(h.exhausted.title, /^Funds exhausted at age \d+( and \d+ months?)? \(\w+ \d{4}\)$/);
  assert.match(h.exhausted.text, /younger person, Spouse/);
  assert.ok(h.notes.some((n) => n.kind === 'couple'));
  assert.equal(h.tiles.outgoings.value, '£40,000');
  const s = single(), hs = buildHeadline(s, run(s), 'actual');
  assert.ok(!hs.notes.some((n) => n.kind === 'couple'));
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
  assert.match(root.textContent, /Fill in the required inputs/);
  assert.match(root.textContent, /You: dob is required/);
  assert.doesNotMatch(root.textContent, /Spouse: dob/);
  assert.equal(store.state.status, 'blank');

  await store.loadExample();
  assert.equal(store.state.status, 'done');
  assert.match(root.textContent, /Funds exhausted at age|Funds last to the end date/);
  assert.equal(root.querySelectorAll('tbody tr').length > 40, true);
  assert.equal(root.querySelectorAll('thead th').length, 22);
  assert.match(root.textContent, /Both people are assumed alive/);
  assert.equal(root.querySelector('.switch').getAttribute('aria-checked'), 'true');
  assert.equal(doc.getElementById('f-you-dob').value, '1976-06-15');
  assert.equal(doc.getElementById('f-you-sex').value, 'male');
  assert.equal(doc.getElementById('f-you-work-salary').value, '66000');
  assert.equal(doc.getElementById('body-you.work').hidden, true);
  const todayText = root.querySelector('.tile-value').textContent;

  store.setBasis('actual');
  assert.match(root.textContent, /actual values/);
  assert.equal(root.querySelector('[data-basis=actual]').getAttribute('aria-pressed'), 'true');

  await store.set('household', 'includeSpouse', false);
  assert.equal(store.state.status, 'done');
  assert.doesNotMatch(root.textContent, /Both people are assumed alive/);
  assert.match(root.querySelector('tbody td').textContent, /^\d+$/);
  assert.ok(todayText.length > 0);
});

test('page: typing a value reruns; invalid value shows an error; reset clears', async () => {
  const { root, store, doc } = await page();
  await store.loadExample();
  const before = root.querySelector('.banner h2').textContent;
  const input = doc.getElementById('f-you-work-salary');
  input.value = '30000'; input.dispatchEvent(new doc.defaultView.Event('change'));
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(store.state.raw.people[0].work.salary, 30000);
  assert.notEqual(root.querySelector('.banner h2').textContent, before);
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
