// test/stage12.test.js — stage 12: Assumptions screen (rates and statutory allowances).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { HOUSEHOLD_ASSUMPTIONS, PERSON_ASSUMPTIONS } from '../src/ui/render/assumptions.js';
import { HOUSEHOLD_FIELDS, PERSON_FIELDS } from '../src/schema/inputs.js';

async function page() {
  const dom = new JSDOM('<!doctype html><div id="app"></div>', { pretendToBeVisual: true });
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, Node: dom.window.Node });
  const { mount } = await import('../src/ui/main.js');
  const store = mount(dom.window.document.getElementById('app'), new Date(2026, 11, 18));
  await new Promise((r) => setTimeout(r, 0));
  const doc = dom.window.document;
  const change = async (el, value) => { el.value = value; el.dispatchEvent(new dom.window.Event('change')); await new Promise((r) => setTimeout(r, 30)); };
  return { store, doc, change };
}

test('rows come from the schema: every listed path is a field with a default, source and dv', () => {
  for (const [p] of HOUSEHOLD_ASSUMPTIONS) { const f = HOUSEHOLD_FIELDS.find((x) => x.path === p); assert.ok(f && f.source && f.dv && f.asOf, p); }
  for (const [p] of PERSON_ASSUMPTIONS) { const f = PERSON_FIELDS.find((x) => x.path === p); assert.ok(f && f.source && f.dv && f.asOf, p); }
  assert.equal(HOUSEHOLD_ASSUMPTIONS.length, 7); assert.equal(PERSON_ASSUMPTIONS.length, 4);
});

test('assumptions screen: edit changes results, badge and reset, equal value stays overridden', async () => {
  const { store, doc, change } = await page();
  await store.loadExample();
  doc.querySelector('[data-screen=assumptions]').click();
  await new Promise((r) => setTimeout(r, 10));
  const input = doc.getElementById('a-household-rates-pension');
  assert.equal(input.value, '5');
  const cellOf = (el) => el.closest('.acell');
  assert.equal(cellOf(input).querySelector('.badge').textContent, 'Default');
  assert.ok(cellOf(input).querySelector('button').disabled);
  const before = JSON.stringify(store.view().table);
  await change(input, '2');
  assert.equal(store.get('household', 'rates.pension'), 0.02);
  assert.equal(cellOf(input).querySelector('.badge').textContent, 'Overridden');
  assert.notEqual(JSON.stringify(store.view().table), before);
  cellOf(input).querySelector('button').click(); await new Promise((r) => setTimeout(r, 30));
  assert.equal(store.get('household', 'rates.pension'), undefined);
  assert.equal(JSON.stringify(store.view().table), before);
  // typing the default value counts as overridden until reset
  await change(input, '5');
  assert.equal(store.get('household', 'rates.pension'), 0.05);
  assert.equal(cellOf(input).querySelector('.badge').textContent, 'Overridden');
  // clearing goes back to the default
  await change(input, '');
  assert.equal(store.get('household', 'rates.pension'), undefined);
  // invalid rate shows the message
  await change(doc.getElementById('a-household-rates-inflation'), '-150');
  assert.match(doc.getElementById('a-household-rates-inflation-err').textContent, /above −100%/);
});

test('per-person allowances: spouse column only with the switch on; values kept when off', async () => {
  const { store, doc, change } = await page();
  doc.querySelector('[data-screen=assumptions]').click();
  const th = [...doc.querySelectorAll('th')].find((x) => x.textContent === 'Spouse' && x.getAttribute('scope') === 'col');
  assert.ok(th.hidden);
  await store.loadExample(); // spouse on
  assert.ok(!th.hidden);
  await change(doc.getElementById('a-spouse-allowances-lumpSum'), '200000');
  assert.equal(store.get('spouse', 'allowances.lumpSum'), 200000);
  assert.equal(store.get('you', 'allowances.lumpSum'), undefined);
  await store.set('household', 'includeSpouse', false);
  assert.ok(th.hidden);
  assert.equal(store.get('spouse', 'allowances.lumpSum'), 200000);
});
