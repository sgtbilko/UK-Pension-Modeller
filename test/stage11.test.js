// test/stage11.test.js — stage 11: remaining inputs (outgoings screen, dated items, new cards, prompt, warnings).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { relevantBands } from '../src/output/bands.js';
import { EXAMPLE } from '../src/ui/store.js';

test('relevant columns: only the bands the younger person reaches (spec 3.1a)', () => {
  const raw = structuredClone(EXAMPLE); raw.household.includeSpouse = false;
  // You born June 1976, start January 2027: age 50, end age 100
  assert.deepEqual(relevantBands(raw, 100), ['50s', '60s', '70-74', '75-79', '80-84', '85-89', '90-94', '95-99', '100+']);
  raw.household.endAge = 80;
  assert.deepEqual(relevantBands(raw, 100), ['50s', '60s', '70-74', '75-79', '80-84']);
  raw.household.endAge = 79; // the end month is the month the younger person reaches 79: 80-84 is not reached
  assert.deepEqual(relevantBands(raw, 100).at(-1), '75-79');
  // With the spouse (born March 1980, age 46) the younger person is the spouse, so the 40s are needed
  raw.household.includeSpouse = true; raw.household.endAge = 100;
  assert.deepEqual(relevantBands(raw, 100).slice(0, 2), ['40s', '50s']);
  // under 20 uses the 20s column; missing date of birth shows everything
  raw.people[1].dob = { y: 2015, m: 1, d: 1 };
  assert.equal(relevantBands(raw, 100)[0], '20s');
  delete raw.people[0].dob;
  assert.equal(relevantBands(raw, 100).length, 12);
});

async function page() {
  const dom = new JSDOM('<!doctype html><div id="app"></div>', { pretendToBeVisual: true });
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, Node: dom.window.Node });
  const { mount } = await import('../src/ui/main.js');
  const root = dom.window.document.getElementById('app');
  const store = mount(root, new Date(2026, 11, 18));
  await new Promise((r) => setTimeout(r, 0));
  const doc = dom.window.document;
  const change = async (el, value) => { el.value = value; el.dispatchEvent(new dom.window.Event('change')); await new Promise((r) => setTimeout(r, 20)); };
  return { root, store, doc, change };
}

test('outgoings screen: shows relevant columns, edits rerun, reset and copy right', async () => {
  const { root, store, doc, change } = await page();
  await store.loadExample();
  doc.querySelector('[data-screen=outgoings]').click();
  assert.equal(store.state.screen, 'outgoings');
  const heads = [...root.querySelectorAll('.out thead th')].map((t) => t.textContent.replace('Copy →', ''));
  assert.deepEqual(heads.slice(0, 3), ['Category', '40s', '50s']); // the spouse (46) is the younger person
  assert.ok(!heads.includes('20s') && !heads.includes('30s'));
  assert.equal(root.querySelectorAll('.out tbody tr').length, 9); // seven lines, total, monthly
  const totalCells = () => [...root.querySelectorAll('.out tr.total td')].map((t) => t.textContent);
  assert.equal(totalCells()[0], '£40,000');
  assert.equal([...root.querySelectorAll('.out tr.monthly td')][0].textContent, '£3,333');

  const cell = root.querySelector('input[aria-label="Holidays, 40s"]');
  assert.equal(cell.placeholder, '10000'); assert.equal(cell.value, '');
  await change(cell, '20000');
  assert.equal(store.state.raw.household.outgoingsTable['40s'].holidays, 20000);
  assert.equal(totalCells()[0], '£50,000');
  assert.ok(root.querySelector('input[aria-label="Holidays, 40s"]').classList.contains('overridden'));
  assert.equal(store.state.status, 'done');
  assert.notEqual(store.state.results.inputs.household.outgoingsTable['40s'].holidays, 10000);
  assert.equal(store.state.results.inputs.household.outgoingsTable['40s'].holidays, 20000);

  // clearing the cell goes back to the default
  await change(cell, '');
  assert.equal(store.state.raw.household.outgoingsTable['40s'].holidays, undefined);
  assert.equal(totalCells()[0], '£40,000');

  // copy the 40s column to the right: every later visible column takes the 40s values (hidden columns untouched)
  await change(cell, '20000');
  root.querySelector('button[aria-label="Copy the 40s column to the right"]').click();
  await new Promise((r) => setTimeout(r, 20));
  const t = store.state.raw.household.outgoingsTable;
  for (const b of ['50s', '60s', '70-74', '100+']) assert.equal(t[b].holidays, 20000);
  assert.equal(t['20s'], undefined); // a hidden column is left alone
  assert.equal(t['100+'].care, 0); // the 40s value, not the 100+ default of £15,000

  // reset restores defaults everywhere
  [...root.querySelectorAll('button')].find((b) => b.textContent === 'Reset table to defaults').click();
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(store.state.raw.household.outgoingsTable, undefined);
  assert.equal(store.state.results.inputs.household.outgoingsTable['100+'].care, 15000);
});

test('dated items: add, edit, delete change the outgoings; errors show beside the field', async () => {
  const { root, store, doc, change } = await page();
  await store.loadExample();
  const base = store.state.results.result.monthly;
  doc.querySelector('[data-screen=outgoings]').click();
  assert.match(root.textContent, /No dated items yet/);
  [...root.querySelectorAll('button')].find((b) => b.textContent === 'Add item').click();
  await new Promise((r) => setTimeout(r, 20));
  let list = store.state.raw.household.datedItems;
  assert.equal(list.length, 1); assert.equal(list[0].type, 'oneoff'); assert.equal(list[0].amount, 0);
  assert.deepEqual(list[0].startMonth, { y: 2027, m: 1 });
  assert.equal(store.state.status, 'done');

  const id = list[0].id;
  await change(doc.getElementById(`item-${id}-name`), 'New car');
  await change(doc.getElementById(`item-${id}-amount`), '25000');
  await change(doc.getElementById(`item-${id}-start`), '2030-06');
  assert.deepEqual(store.state.results.inputs.household.datedItems[0], { id, name: 'New car', type: 'oneoff', amount: 25000, startMonth: 2030 * 12 + 5, endMonth: null, inflationLinked: true });
  const withItem = store.state.results.result.monthly;
  const jun30 = withItem.find((r) => r.month === 2030 * 12 + 5), jun30Base = base.find((r) => r.month === 2030 * 12 + 5);
  assert.ok(JSON.stringify(jun30.flows) !== JSON.stringify(jun30Base.flows));

  // an annual item needs an end month, and says so beside the field
  await change(doc.getElementById(`item-${id}-type`), 'annual');
  assert.equal(store.state.status, 'invalid');
  assert.match(root.textContent, /is required for an annual item/);
  await change(doc.getElementById(`item-${id}-end`), '2033-05');
  assert.equal(store.state.status, 'done');
  await change(doc.getElementById(`item-${id}-infl`), 'false');
  assert.equal(store.state.results.inputs.household.datedItems[0].inflationLinked, false);

  [...root.querySelectorAll('button')].find((b) => b.textContent === 'Delete').click();
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(store.state.raw.household.datedItems.length, 0);
  assert.match(root.textContent, /No dated items yet/);
});

test('spouse prompt: shows each time the switch goes on, until dismissed', async () => {
  const { root, store, doc } = await page();
  const prompt = () => doc.querySelector('.prompt');
  assert.equal(prompt().hidden, true);
  await store.set('household', 'includeSpouse', true);
  assert.equal(prompt().hidden, false);
  assert.match(prompt().textContent, /one table for the whole household/);
  [...prompt().querySelectorAll('button')].find((b) => b.textContent === 'Dismiss').click();
  assert.equal(prompt().hidden, true);
  await store.set('household', 'includeSpouse', false);
  await store.set('household', 'includeSpouse', true);
  assert.equal(prompt().hidden, false);           // again, after the switch went off and on
  [...prompt().querySelectorAll('button')].find((b) => b.textContent === 'Review outgoings').click();
  assert.equal(store.state.screen, 'outgoings'); assert.equal(prompt().hidden, true);
  await store.loadExample();                       // loading the example is not switching the spouse on
  assert.equal(prompt().hidden, true);
  assert.ok(root);
});

test('inputs: new cards feed the engine, locks and warnings', async () => {
  const { root, store, doc, change } = await page();
  await store.loadExample();
  const el = (id) => doc.getElementById(id);
  // bonus and its share
  await change(el('f-you-work-bonus'), '10000');
  await change(el('f-you-work-bonusToPension'), '50');
  assert.equal(store.state.raw.people[0].work.bonusToPension, 0.5);
  assert.equal(store.state.results.inputs.people[0].work.bonus, 10000);
  assert.match(el('f-you-work-bonusToPension-warn').textContent, /salary sacrifice.*£2,000/);
  await change(el('f-you-work-bonusToPension'), '101');
  assert.match(el('f-you-work-bonusToPension-err').textContent, /between 0% and 100%/);
  await change(el('f-you-work-bonusToPension'), '');
  assert.equal(store.state.raw.people[0].work.bonusToPension, undefined);

  // State Pension default shows as the placeholder; an entered figure goes through
  assert.equal(el('f-you-statePension-amount').placeholder, '12547.6');
  await change(el('f-you-statePension-amount'), '9000');
  assert.equal(store.state.results.inputs.people[0].statePension.amount, 9000);

  // annuity locks the lump sum on; tax-free cash already taken locks it off; drawdown locks the annuity type
  assert.equal(el('f-you-dc-annuityType').disabled, true);
  assert.equal(el('f-you-dc-takeLumpSum').disabled, false);
  await change(el('f-you-dc-method'), 'annuity');
  assert.equal(el('f-you-dc-annuityType').disabled, false);
  assert.equal(el('f-you-dc-takeLumpSum').disabled, true);
  assert.equal(el('f-you-dc-takeLumpSum').value, 'true');
  assert.match(el('f-you-dc-takeLumpSum-lock').textContent, /Always taken with an annuity/);
  await change(el('f-you-dc-lumpSumTaken'), 'true');
  assert.equal(el('f-you-dc-takeLumpSum').value, 'false');
  assert.match(el('f-you-dc-takeLumpSum-lock').textContent, /already taken/);
  assert.equal(store.state.results.inputs.people[0].dc.lumpSumTaken, true);
  await change(el('f-you-dc-method'), 'drawdown'); await change(el('f-you-dc-lumpSumTaken'), 'false');

  // DB: early start warns about the reduction; below the minimum pension age is an error
  await change(el('f-you-db-amount'), '12000');
  await change(el('f-you-db-startAge'), '60');
  assert.match(el('f-you-db-startAge-warn').textContent, /reduces the pension by 4% for each year early/);
  await change(el('f-you-db-startAge'), '50');
  assert.match(el('f-you-db-startAge-err').textContent, /minimum pension age/);
  await change(el('f-you-db-startAge'), '');
  assert.equal(el('f-you-db-startAge-warn').textContent, '');
  await change(el('f-you-db-increaseCap'), '3');
  assert.equal(store.state.results.inputs.people[0].db.increaseCap, 0.03);

  // first-year inputs
  await change(el('f-you-soFar-income'), '20000'); await change(el('f-you-soFar-taxPaid'), '2500');
  assert.equal(store.state.results.inputs.people[0].soFar.taxPaid, 2500);

  // household: drawdown strategy, reserve fields follow the mode, equity release fields follow the switch
  await change(el('f-household-strategy-drawdown'), 'savingsFirst');
  assert.equal(store.state.results.inputs.household.strategy.drawdown, 'savingsFirst');
  assert.equal(el('f-household-reserve-amount').closest('.field').hidden, false);
  assert.equal(el('f-household-reserve-months').closest('.field').hidden, true);
  await change(el('f-household-reserve-mode'), 'months');
  assert.equal(el('f-household-reserve-amount').closest('.field').hidden, true);
  assert.equal(el('f-household-reserve-months').closest('.field').hidden, false);
  await change(el('f-household-reserve-months'), '9');
  assert.equal(store.state.results.inputs.household.reserve.months, 9);
  await change(el('f-household-reserve-mode'), 'off');
  assert.equal(store.state.results.inputs.household.reserve.mode, 'off');

  assert.equal(el('f-household-equityRelease-mode').closest('.field').hidden, true);
  await change(el('f-household-equityRelease-enabled'), 'true');
  assert.equal(el('f-household-equityRelease-mode').closest('.field').hidden, false);
  assert.equal(el('f-household-equityRelease-triggerAge').closest('.field').hidden, true);
  await change(el('f-household-equityRelease-trigger'), 'age');
  assert.equal(el('f-household-equityRelease-triggerAge').closest('.field').hidden, false);
  await change(el('f-household-equityRelease-mode'), 'downsize');
  assert.equal(el('f-household-equityRelease-downsizePct').closest('.field').hidden, false);
  await change(el('f-household-equityRelease-downsizePct'), '50');
  assert.equal(store.state.results.inputs.household.equityRelease.downsizePct, 0.5);
  assert.equal(store.state.results.inputs.household.equityRelease.enabled, true);
  await change(el('f-household-equityRelease-mode'), 'ltm');
  assert.equal(el('f-household-equityRelease-movingCosts-fixed').closest('.field').hidden, true);

  // what-if: switches and sizes
  await change(el('f-household-whatIf-marketFall-fall'), '30');
  assert.equal(store.state.results.inputs.household.whatIf.marketFall.fall, 0.3);
  await change(el('f-household-whatIf-band-pessimistic-growth'), '-3');
  assert.equal(store.state.raw.household.whatIf.band.pessimistic.growth, -0.03);
  await change(el('f-household-whatIf-enabled-survival'), 'false');
  assert.equal(store.state.results.inputs.household.whatIf.enabled.survival, false);
  assert.doesNotMatch(root.textContent, /Survival odds on that date/);
  assert.equal(store.state.status, 'done');
});
