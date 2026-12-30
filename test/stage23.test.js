// test/stage23.test.js — stage 23: the regrouped input screens and the section lists (spec 7.2, owner, 29 December 2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

async function page() {
  const dom = new JSDOM('<!doctype html><div id="app"></div>', { pretendToBeVisual: true });
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, Node: dom.window.Node, Blob: dom.window.Blob, URL: dom.window.URL });
  const { mount } = await import('../src/ui/main.js');
  const root = dom.window.document.getElementById('app');
  const store = mount(root, new Date(2026, 11, 29));
  await new Promise((r) => setTimeout(r, 0));
  return { root, store, doc: dom.window.document, dom };
}
const titles = (root) => [...root.querySelectorAll('.screens section > h2')].map((e) => e.textContent);
const names = (nav) => [...nav.querySelectorAll('button > span:first-child')].map((e) => e.textContent);
const shown = (root) => [...root.querySelectorAll('.with-side .results > section')].filter((s) => !s.hidden).map((s) => s.querySelector('h2').textContent);

test('Assumptions: seven sections in the agreed order, one showing at a time, chosen from the list or the drop-down', async () => {
  const { root, store, doc, dom } = await page();
  await store.loadExample();
  store.setScreen('assumptions');
  const nav = root.querySelector('nav.sections');
  const order = ['Retirement model', 'Cash reserve', 'Care and moving', 'House', 'Death and inheritance', 'What-ifs', 'Rates and allowances'];
  assert.deepEqual(names(nav), order);
  assert.deepEqual(titles(root).filter((t) => order.includes(t)), order);
  assert.deepEqual(shown(root), ['Retirement model']);
  assert.ok(doc.getElementById('f-you-work-retireAge').closest('section').querySelector('h2').textContent === 'Retirement model');
  nav.querySelector('[data-section=house]').click();
  assert.deepEqual(shown(root), ['House']);
  assert.equal(nav.querySelector('[aria-current]').dataset.section, 'house');
  for (const id of ['f-household-care-saleMonths', 'f-household-care-emptyBills', 'f-household-equityRelease-movingCosts-fixed']) {
    assert.equal(doc.getElementById(id).closest('section').hidden, false, id);
  }
  const select = nav.querySelector('select');
  select.value = 'whatif'; select.dispatchEvent(new dom.window.Event('change'));
  assert.deepEqual(shown(root), ['What-ifs']);
});

test('Assumptions: a section holding an invalid value is marked while another is showing', async () => {
  const { root, store } = await page();
  await store.loadExample();
  store.setScreen('assumptions');
  await store.set('you', 'work.retireAge', 200);
  store.setSection('rates');
  const mark = (id) => !root.querySelector(`nav.sections [data-section=${id}] .mark`).hidden;
  assert.equal(mark('retirement'), true);
  assert.equal(mark('rates'), false);
  await store.set('you', 'work.retireAge', 63);
  assert.equal(mark('retirement'), false);
});

test('Income holds the pensions; Savings has two sections; Income and Outgoings have jump links', async () => {
  const { root, store, doc } = await page();
  await store.loadExample();
  store.setScreen('income');
  assert.deepEqual(names(root.querySelector('nav.sections')), ['Work and contributions', 'Pensions', 'This tax year so far']);
  root.querySelector('[data-section=pensions]').click();
  assert.equal(doc.activeElement.querySelector('h2').textContent, 'Pensions');
  assert.ok(doc.activeElement.contains(doc.getElementById('f-spouse-statePension-amount')));
  store.setScreen('savings');
  assert.deepEqual(titles(root), ['Savings', 'Other assets']);
  assert.equal(root.querySelector('nav.sections'), null);
  store.setScreen('outgoings');
  assert.deepEqual(names(root.querySelector('nav.sections')), ['Outgoings by age band', 'Dated spending items']);
});

test('Results: a list jumps to each part of the page and opens it if closed; nothing is hidden', async () => {
  const { root, store, doc } = await page();
  await store.loadExample();
  store.setScreen('results');
  const nav = root.querySelector('nav.sections');
  assert.deepEqual(names(nav), ['Overview', 'Graph', 'Key figures', 'Scenarios', 'Home and care', 'Inheritance tax', 'Year by year']);
  nav.querySelector('[data-section=years]').click();
  assert.equal(doc.activeElement.querySelector('details').open, true);
  assert.equal(root.querySelectorAll('.with-side .results > [hidden]').length, 0);
});
