// test/stage15.test.js — stage 15: pre-retirement scope (spec 3.0a, 10 "Pre-retirement scope and screens").
// Step A (model and schema): the retirement, DB start and State Pension month errors, the removed tax-free cash
// input, the market fall in the retirement month only, and the example couple. Step B tests (screens) are added below.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, validate } from '../src/schema/validate.js';
import { run } from '../src/engine/run.js';
import { PERSON_FIELDS } from '../src/schema/inputs.js';
import { PERSON_DEFAULTS } from '../src/config/defaults.js';
import { loadSettings, buildSettingsFile, trackedFields } from '../src/schema/settingsFile.js';
import { FORMAT_VERSION } from '../src/schema/migrate.js';
import { EXAMPLE } from '../src/ui/store.js';
import { monthAtAge, monthIndex as M } from '../src/core/clock.js';
import { statePensionMonth } from '../src/rules/statePension.js';
import { config } from '../src/config/config.js';

const NOW = new Date(2026, 11, 21);
const START = { y: 2027, m: 1 };
const raw = (you = {}, spouse) => ({
  household: { startMonth: START, includeSpouse: !!spouse },
  people: [{ id: 'you', dob: { y: 1976, m: 6, d: 15 }, sex: 'male', isaUsedThisYear: 0, ...you },
    ...(spouse ? [{ id: 'spouse', dob: { y: 1980, m: 3, d: 10 }, sex: 'female', isaUsedThisYear: 0, ...spouse }] : [])],
});
const errorsFor = (r, path) => validate(r).errors.filter((e) => e.path === path);

test('retirement month: in or before the start month is an error naming the person and field; a later one runs', () => {
  // Born 15 June 1962: age 64 at the January 2027 start. Age 64 is June 2026 (before), 65 is June 2027 (after).
  const born = { dob: { y: 1962, m: 6, d: 15 } };
  assert.equal(errorsFor(raw({ ...born, work: { retireAge: 64 } }), 'you.work.retireAge').length, 1);
  assert.match(errorsFor(raw({ ...born, work: { retireAge: 64 } }), 'you.work.retireAge')[0].message, /^You: retirement must be after the model start month/);
  assert.equal(validate(raw({ ...born, work: { retireAge: 65 } })).ok, true);
  // the start month itself is also an error (strict boundary): born 15 January 1962 retires at 65 in January 2027
  assert.equal(errorsFor(raw({ dob: { y: 1962, m: 1, d: 15 }, work: { retireAge: 65 } }), 'you.work.retireAge').length, 1);
  assert.equal(validate(raw({ dob: { y: 1962, m: 1, d: 15 }, work: { retireAge: 66 } })).ok, true);
});

test('retirement month: the same for each of two people, naming Spouse', () => {
  const r = raw({ work: { retireAge: 60 } }, { dob: { y: 1970, m: 3, d: 10 }, work: { retireAge: 55 } });
  assert.equal(errorsFor(r, 'you.work.retireAge').length, 0);
  const e = errorsFor(r, 'spouse.work.retireAge');
  assert.equal(e.length, 1);
  assert.match(e[0].message, /^Spouse: retirement must be after the model start month/);
});

test('State Pension month: reaching State Pension age in or before the start month is an error naming the person', () => {
  // Born 10 September 1960 reaches State Pension age in March 2027 (after the January 2027 start): runs.
  assert.equal(validate(raw({ dob: { y: 1960, m: 9, d: 10 }, work: { retireAge: 70 } })).ok, true);
  const old = raw({ dob: { y: 1958, m: 9, d: 10 }, work: { retireAge: 70 } });
  const e = errorsFor(old, 'you.dob');
  assert.equal(e.length, 1);
  assert.match(e[0].message, /^You: State Pension age is reached on or before the model start month/);
  // equal to the start month is also an error: the month of State Pension age for this person is the start month
  const sp = statePensionMonth({ y: 1960, m: 9, d: 10 }, config.tables.statePensionAge);
  assert.equal(sp, M(2027, 3));
  const atStart = { household: { startMonth: { y: 2027, m: 3 }, includeSpouse: false },
    people: [{ id: 'you', dob: { y: 1960, m: 9, d: 10 }, sex: 'male', isaUsedThisYear: 0, work: { retireAge: 70 } }] };
  assert.equal(errorsFor(atStart, 'you.dob').length, 1);
});

test('DB start month: a DB pension starting in or before the start month is an error; no DB pension, no error', () => {
  const born = { dob: { y: 1962, m: 6, d: 15 }, work: { retireAge: 66 } };
  // DB start age 64 is June 2026 (before the start), 65 is June 2027 (after)
  const early = errorsFor(raw({ ...born, db: { amount: 8000, startAge: 64 } }), 'you.db.startAge');
  assert.equal(early.length, 1);
  assert.match(early[0].message, /^You: the DB pension must start after the model start month/);
  assert.equal(validate(raw({ ...born, db: { amount: 8000, startAge: 65 } })).ok, true);
  assert.equal(errorsFor(raw({ ...born, db: { amount: 0, startAge: 64 } }), 'you.db.startAge').length, 0);
  assert.equal(errorsFor(raw({ ...born }), 'you.db.startAge').length, 0);
});

test('removed input: no tax-free cash already taken field in the schema or the defaults', () => {
  assert.equal(PERSON_FIELDS.some((f) => f.path === 'dc.lumpSumTaken'), false);
  assert.equal(Object.keys(PERSON_DEFAULTS).includes('dc.lumpSumTaken'), false);
  assert.equal(trackedFields().some((t) => t.key.endsWith('dc.lumpSumTaken')), false);
  const text = JSON.stringify(buildSettingsFile({ raw: raw({ work: { retireAge: 60 } }) }, NOW));
  assert.equal(text.includes('lumpSumTaken'), false);
});

test('a settings file holding the removed field loads with it ignored and listed; the format version stays 1', () => {
  const file = JSON.parse(readFileSync(new URL('./fixtures/settings-v1.json', import.meta.url), 'utf8'));
  file.values['you.dc.lumpSumTaken'] = { value: true, overridden: true, dv: '2026-12-13' };
  file.values['spouse.dc.lumpSumTaken'] = { value: false, overridden: false, dv: '2026-12-13' };
  const r = loadSettings(JSON.stringify(file), { now: NOW, defaultStartMonth: START });
  assert.ok(r.ok);
  assert.deepEqual(r.report.ignored.sort(), ['values.spouse.dc.lumpSumTaken', 'values.you.dc.lumpSumTaken']);
  assert.equal(r.report.rejected.length, 0);
  assert.equal(FORMAT_VERSION, 1);
  assert.equal(buildSettingsFile({ raw: r.raw }, NOW).formatVersion, 1);
});

test('annuity: the lump sum is always taken, whatever the input (no tax-free cash already taken)', () => {
  const inputs = resolve(raw({ dob: { y: 1962, m: 6, d: 15 }, work: { retireAge: 66 }, dc: { pot: 200000, method: 'annuity' } }));
  const res = run(inputs);
  const month = monthAtAge({ y: 1962, m: 6, d: 15 }, 66);
  const row = res.monthly[month - res.horizon.startMonth];
  assert.ok((row.flows['dc.lumpSum'] ?? 0) > 0);
  assert.ok((row.flows['dc.annuityPurchase'] ?? 0) > 0);
});

test('market fall: it falls in each retirement month, which is always after the start, and never in the start month', () => {
  const inputs = resolve(raw({ dob: { y: 1962, m: 6, d: 15 }, work: { retireAge: 66 }, dc: { pot: 300000 } }));
  const base = run(inputs), fall = run(inputs, { overlays: { marketFall: { fall: 0.25 } } });
  assert.equal(fall.monthly[0].balances['you:dc'], base.monthly[0].balances['you:dc']);
  const k = monthAtAge({ y: 1962, m: 6, d: 15 }, 66) - base.horizon.startMonth;
  assert.ok(fall.monthly[k].balances['you:dc'] < base.monthly[k].balances['you:dc'] * 0.8);
  assert.equal(fall.monthly[k - 1].balances['you:dc'], base.monthly[k - 1].balances['you:dc']);
});

test('example couple: each retirement month and State Pension month is after the start, and neither has a DB pension', () => {
  const start = M(EXAMPLE.household.startMonth.y, EXAMPLE.household.startMonth.m);
  const r = { household: EXAMPLE.household, people: EXAMPLE.people };
  assert.equal(validate(r).ok, true);
  for (const p of EXAMPLE.people) {
    assert.ok(monthAtAge(p.dob, p.work.retireAge) > start);
    assert.ok(statePensionMonth(p.dob, config.tables.statePensionAge) > start);
    assert.equal(p.db, undefined);
  }
});

// ---- Step B: the screens ----
import { JSDOM } from 'jsdom';
import { HOUSEHOLD_FIELDS } from '../src/schema/inputs.js';
import { SCREENS, screenOf, NOT_ON_A_SCREEN, AWAITING_SCREEN } from '../src/ui/placement.js';

test('placement: every input field in the schema is on exactly one screen, and the order is About you, Income, Outgoings, Savings, Assumptions, Results', () => {
  assert.deepEqual(SCREENS.map((s) => s.label), ['About you', 'Income', 'Outgoings', 'Savings', 'Assumptions', 'Results']);
  const stray = [];
  const later = (path) => AWAITING_SCREEN.some((p) => (p.endsWith('.') ? path.startsWith(p) : path === p)); // stage 17
  for (const f of PERSON_FIELDS) if (!screenOf('you', f.path) && !later(f.path)) stray.push(`person ${f.path}`);
  for (const f of HOUSEHOLD_FIELDS) if (!screenOf('household', f.path) && !NOT_ON_A_SCREEN.includes(f.path) && !later(f.path)) stray.push(`household ${f.path}`);
  assert.deepEqual(stray, []);
  // the agreed placements
  const at = (scope, path) => screenOf(scope, path);
  assert.equal(at('you', 'work.retireAge'), 'about'); assert.equal(at('you', 'minPensionAge'), 'assumptions');
  assert.equal(at('you', 'dc.pot'), 'savings'); assert.equal(at('household', 'house.value'), 'savings'); assert.equal(at('you', 'db.amount'), 'savings');
  assert.equal(at('you', 'statePension.amount'), 'assumptions'); assert.equal(at('you', 'soFar.taxPaid'), 'income'); assert.equal(at('you', 'soFar.income'), 'income');
  assert.equal(at('you', 'dc.method'), 'assumptions'); assert.equal(at('household', 'strategy.drawdown'), 'assumptions');
  assert.equal(at('household', 'reserve.mode'), 'assumptions'); assert.equal(at('household', 'equityRelease.mode'), 'assumptions');
  assert.equal(at('household', 'includeSpouse'), 'about'); assert.equal(at('household', 'startMonth'), 'assumptions'); assert.equal(at('household', 'endAge'), 'assumptions');
  assert.equal(at('household', 'outgoingsTable.70-74.bills'), 'outgoings'); assert.equal(at('household', 'datedItems'), 'outgoings');
});

async function page() {
  const dom = new JSDOM('<!doctype html><div id="app"></div>', { pretendToBeVisual: true });
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, Node: dom.window.Node });
  const { mount } = await import('../src/ui/main.js');
  const root = dom.window.document.getElementById('app');
  const store = mount(root, new Date(2026, 11, 21));
  await new Promise((r) => setTimeout(r, 0));
  return { root, store, doc: dom.window.document, dom };
}
const key = (dom, el, k) => el.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));

test('page: opens on About you with a six-tab bar; each field appears only on its own screen; no side panel, Run button or collapsible cards', async () => {
  const { root, store, doc } = await page();
  assert.equal(store.state.screen, 'about');
  const tabs = [...root.querySelectorAll('.screen-tabs [role=tab]')];
  assert.deepEqual(tabs.map((t) => t.querySelector('span').textContent), SCREENS.map((s) => s.label));
  assert.equal(tabs.filter((t) => t.getAttribute('aria-selected') === 'true').length, 1);
  assert.equal(root.querySelector('.side'), null); assert.equal(root.querySelector('[data-action=run]'), null);
  assert.equal(root.querySelector('[aria-expanded]'), null);
  assert.deepEqual([...root.querySelectorAll('header [data-action]')].map((b) => b.dataset.action), ['load', 'save', 'example', 'reset']);
  // a path -> the screen it must be on
  const onScreen = { about: ['f-you-dob', 'f-you-sex', 'f-you-work-retireAge'], income: ['f-you-work-salary', 'f-you-soFar-taxPaid'],
    savings: ['f-you-dc-pot', 'f-you-db-amount', 'f-household-house-value', 'f-you-isaUsedThisYear'],
    assumptions: ['f-you-dc-method', 'f-you-statePension-amount', 'f-you-minPensionAge', 'f-household-startMonth', 'f-household-endAge', 'f-household-reserve-mode'] };
  for (const [screen, ids] of Object.entries(onScreen)) {
    store.setScreen(screen);
    for (const [other, list] of Object.entries(onScreen)) for (const id of list) assert.equal(!!doc.getElementById(id), other === screen, `${id} on ${screen}`);
  }
});

test('page: the tab bar follows the tab pattern with arrow keys, Home and End', async () => {
  const { root, store, doc, dom } = await page();
  const tabs = () => [...root.querySelectorAll('.screen-tabs [role=tab]')];
  assert.deepEqual(tabs().map((t) => t.tabIndex), [0, -1, -1, -1, -1, -1]);
  tabs()[0].focus(); key(dom, tabs()[0], 'ArrowRight');
  assert.equal(store.state.screen, 'income'); assert.equal(doc.activeElement.id, 'tab-income');
  key(dom, doc.activeElement, 'End'); assert.equal(store.state.screen, 'results');
  key(dom, doc.activeElement, 'ArrowRight'); assert.equal(store.state.screen, 'about');
  key(dom, doc.activeElement, 'ArrowLeft'); assert.equal(store.state.screen, 'results');
  key(dom, doc.activeElement, 'Home'); assert.equal(store.state.screen, 'about');
  const panel = root.querySelector('#screen-panel');
  assert.equal(panel.getAttribute('role'), 'tabpanel'); assert.equal(panel.getAttribute('aria-labelledby'), 'tab-about');
});

test('page: a tab holding a missing required field carries a mark that goes when the field is filled; Results lists what is missing and where', async () => {
  const { root, store } = await page();
  const mark = (id) => !root.querySelector(`#tab-${id} .mark`).hidden;
  assert.equal(mark('about'), true); assert.equal(mark('savings'), true); assert.equal(mark('assumptions'), false); assert.equal(mark('income'), false);
  store.setScreen('results');
  assert.match(root.textContent, /You: dob is required \(About you\)/);
  assert.match(root.textContent, /You: isaUsedThisYear is required \(Savings\)/);
  await store.set('you', 'dob', { y: 1976, m: 6, d: 15 }); await store.set('you', 'sex', 'male');
  assert.equal(mark('about'), false); assert.equal(mark('savings'), true);
  await store.set('you', 'isaUsedThisYear', 0);
  assert.equal(mark('savings'), false);
});

test('page: the Spouse column shows only while the switch is on; its values are kept; Load example and Reset work on every screen', async () => {
  const { root, store, doc } = await page();
  store.setScreen('savings');
  const spouseCells = () => [...root.querySelectorAll('[data-spouse]')];
  assert.ok(spouseCells().length > 0 && spouseCells().every((c) => c.hidden));
  await store.loadExample();
  assert.ok(spouseCells().every((c) => !c.hidden));
  assert.ok(doc.getElementById('f-spouse-dc-pot').value !== '');
  await store.set('household', 'includeSpouse', false);
  assert.ok(spouseCells().every((c) => c.hidden));
  await store.set('household', 'includeSpouse', true);
  assert.ok(doc.getElementById('f-spouse-dc-pot').value !== '');
  root.querySelector('[data-action=reset]').click();
  assert.equal(store.state.status, 'blank');
  assert.equal(store.state.screen, 'savings');
});

test('page: the style sheet wraps the header controls and lets the tab bar scroll on its own row on narrow windows', () => {
  const css = readFileSync(new URL('../src/ui/styles.css', import.meta.url), 'utf8');
  assert.match(css, /\.tabbar\{[^}]*overflow-x:auto/);
  assert.match(css, /max-width:720px\)\{[^\n]*\.pgrid\{grid-template-columns:1fr\}/);
  assert.match(css, /\.top\{[^}]*flex-wrap:wrap/);
});
