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
  store.setSection('assumptions', 'rates');
  const mark = (id) => !root.querySelector(`nav.sections [data-section=${id}] .mark`).hidden;
  assert.equal(mark('retirement'), true);
  assert.equal(mark('rates'), false);
  await store.set('you', 'work.retireAge', 63);
  assert.equal(mark('retirement'), false);
});

test('Income holds the pensions and Savings has two sections: one section shows at a time, as on Assumptions (stage 24)', async () => {
  const { root, store, doc, dom } = await page();
  await store.loadExample();
  for (const [screen, names_, field, id] of [
    ['income', ['Work and contributions', 'Pensions', 'This tax year so far'], 'f-spouse-statePension-amount', 'pensions'],
    ['savings', ['Savings', 'Other assets'], 'f-household-house-value', 'other'],
    ['outgoings', ['Outgoings by age band', 'Dated spending items'], null, 'dated'],
  ]) {
    store.setScreen(screen);
    const nav = root.querySelector('nav.sections');
    assert.deepEqual(names(nav), names_);
    assert.deepEqual(shown(root), [names_[0]]);
    nav.querySelector(`[data-section=${id}]`).click();
    assert.deepEqual(shown(root), [names_[1]]);
    assert.equal(nav.querySelector('[aria-current]').dataset.section, id);
    if (field) assert.equal(doc.getElementById(field).closest('section').hidden, false);
    const select = nav.querySelector('select');
    select.value = nav.querySelector('[data-section]').dataset.section; select.dispatchEvent(new dom.window.Event('change'));
    assert.deepEqual(shown(root), [names_[0]]);
  }
});

test('a section holding a missing required value is marked', async () => {
  const { root, store } = await page();
  store.setScreen('savings');
  const mark = (id) => !root.querySelector(`nav.sections [data-section=${id}] .mark`).hidden;
  assert.equal(mark('savings'), true);
  assert.equal(mark('other'), false);
});

test('Results has no section list', async () => {
  const { root, store } = await page();
  await store.loadExample();
  store.setScreen('results');
  assert.equal(root.querySelector('nav.sections'), null);
  assert.ok(root.querySelector('.scenarios'));
});
