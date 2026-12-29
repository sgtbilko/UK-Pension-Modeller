// test/stage17.test.js — stage 17: death of one party on screen (spec 4.17, 7.2).
// Version 0.1, 22 December 2026.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

async function page() {
  const dom = new JSDOM('<!doctype html><div id="app"></div>', { pretendToBeVisual: true });
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, Node: dom.window.Node });
  const { mount } = await import('../src/ui/main.js');
  const root = dom.window.document.getElementById('app');
  const store = mount(root, new Date(2026, 11, 21));
  await new Promise((r) => setTimeout(r, 0));
  return { root, store, doc: dom.window.document };
}
const banner = (root) => root.querySelector('.scenario-detail').textContent;
const tileText = (root) => [...root.querySelectorAll('.tile, .scenario')].map((t) => t.textContent.replace(/^✓ /, ''));

test('results: one tile per death run, a view switch, and a viewed run changes headline, chart, table and CSV', async () => {
  const { root, store } = await page();
  await store.loadExample();
  await store.set('household', 'care.enabled', false); await store.set('household', 'equityRelease.downsize', false); // the home and care plan is tested in stage 21
  for (const band of ['80-84', '85-89', '90-94', '95-99', '100+']) for (const [line, v] of Object.entries({ bills: 0, holidays: 0, car: 0, extras: 80000 })) await store.set('household', `outgoingsTable.${band}.${line}`, v);
  store.setScreen('results');
  const tiles = tileText(root);
  assert.equal(tiles.filter((t) => t.startsWith('You die first')).length, 1);
  // The three scenario tiles stand where the banner was, above the graph, and keep their figures whichever is chosen.
  assert.equal(root.querySelectorAll('.scenarios > .scenario').length, 3);
  assert.equal(root.querySelector('.banner'), null);
  // The money-basis switch is on Results, not in the title bar.
  assert.equal(root.querySelector('header [data-basis]'), null);
  assert.equal(root.querySelectorAll('.tabbar [data-basis]').length, 2);
  assert.equal(root.querySelector('.tabbar .view-switch').hidden, false);
  store.setScreen('income');
  assert.equal(root.querySelector('.tabbar .view-switch').hidden, true);
  store.setScreen('results');
  // Each tile carries its own run's notes, so they are not repeated under the graph.
  assert.match(root.querySelector('.scenario[data-run=both]').textContent, /Results assume both alive\./);
  assert.match(root.querySelector('.scenario[data-run=spouse]').textContent, /Results assume spouse dies first at age \d+ years/);
  assert.equal(root.querySelector('.notes .couple, .notes .reserve, .notes .cashGap'), null);
  // The cash reserve is a tile under the graph, not part of the scenario tiles.
  const reserve = () => [...root.querySelectorAll('.tiles .tile')].find((t) => t.textContent.startsWith('Cash reserve'));
  assert.ok(reserve().classList.contains(reserve().textContent.includes('Not breached') ? 'good' : 'alert'));
  assert.ok(![...root.querySelectorAll('.scenario')].some((t) => /Cash reserve/.test(t.textContent)));
  // Each tile then gives the ages when the funds run out or the model ends, and restates no assumptions.
  for (const t of root.querySelectorAll('.scenario')) {
    assert.match(t.textContent, /At \w+ \d{4}: (you|spouse) \d+ years|Funds last to the (last death|model end) \(/);
    assert.doesNotMatch(t.textContent, /Equity release|central assumptions/);
  }
  assert.equal(tiles.filter((t) => t.startsWith('Spouse dies first')).length, 1);
  const both = { banner: banner(root), csv: store.csvText('annual') };
  assert.deepEqual([...root.querySelectorAll('.scenarios button')].map((b) => [b.dataset.run, b.getAttribute('aria-pressed'), b.disabled]),
    [['both', 'true', false], ['you', 'false', false], ['spouse', 'false', false]]);

  await store.set('you', 'death.age', 60);
  root.querySelector('[data-run=you]').click();
  assert.match(banner(root), /^You die first: /);
  assert.equal(root.querySelector('.scenario[data-run=both]').textContent.replace(/^✓ /, ''), tileText(root).find((t) => t.startsWith('Both alive')));
  assert.match(root.querySelector('.scenario[data-run=you]').textContent, /^✓ You die first/);
  const text = root.textContent;
  assert.match(text, /Results assume you die first at age 60 years \(Jun 2036\)\. Spouse dies at age \d+ years \(\w{3}\w* \d{4}\)\./);
  assert.doesNotMatch(text, /Sustainable spending£|Earliest retirement|Survival odds on/);
  assert.equal(root.querySelector('[data-fk=show-band]').disabled, true);
  assert.equal(tileText(root).filter((t) => /^(You die|Spouse dies)/.test(t)).length, 2);
  // Each death tile quotes both ages and dates, and is green only when the funds last.
  for (const t of [...root.querySelectorAll('.scenario')].filter((x) => /^(✓ )?(You die|Spouse dies)/.test(x.textContent))) {
    assert.match(t.textContent, /die[s]? first at age \d+ years \(\w{3}\w* \d{4}\)\. ((You die|Spouse dies) at age \d+ years \(|The age at death entered for)/);
    assert.equal(t.classList.contains('good'), t.textContent.includes('Funds last'));
    assert.equal(t.classList.contains('warn'), t.textContent.includes('Would run out'));
    assert.equal(t.classList.contains('alert'), t.textContent.includes('Exhausted'));
  }
  assert.ok(root.querySelector('.chart').textContent.includes('You: death'));
  assert.ok(root.querySelector('.chart').textContent.includes('Spouse: death'));
  assert.doesNotMatch(root.querySelector('.chart').textContent, /You: State Pension/);
  // Labelled markers are not repeated in the key; their dates stay in the graph's text description.
  for (const li of root.querySelectorAll('.key li')) assert.equal(li.classList.contains('mark-key'), /retires|State Pension|death|DC access/.test(li.textContent), li.textContent);
  assert.match(root.querySelector('.chart').getAttribute('aria-label'), /Markers: .*You: death, June 2036/);
  assert.match(store.csvFileName('annual'), /-annual-you-die-todays-money-/);
  assert.notEqual(store.csvText('annual'), both.csv);
  assert.match(store.csvText('annual'), /\n–\/\d+,/); // no age for the person who has died
  const monthly = store.csvText('monthly').trim().split('\n');
  assert.equal(monthly.at(-1).split(',')[3], ''); // You age (years)

  // Back to both alive; switching the spouse off removes the switch and the tiles.
  root.querySelector('[data-run=both]').click();
  assert.equal(banner(root), both.banner);
  root.querySelector('[data-run=spouse]').click();
  await store.set('household', 'includeSpouse', false);
  assert.equal(store.viewedRun(), 'both');
  assert.equal(root.querySelector('.scenarios button'), null);
  assert.equal(root.querySelectorAll('.scenario').length, 1);
  assert.ok(!tileText(root).some((t) => /^(You die|Spouse dies)/.test(t)));
});

test('results: a death after the survivor reaches the end age has no effect and cannot be viewed', async () => {
  const { root, store } = await page();
  await store.loadExample();
  await store.set('you', 'death.age', 120);
  store.setScreen('results');
  assert.ok(tileText(root).some((t) => t.startsWith('You die first') && t.includes('No effect')));
  assert.equal(root.querySelector('[data-run=you]').disabled, true);
});

test('inputs: each new field is on its screen, and shows only with a spouse', async () => {
  const { root, store, doc } = await page();
  await store.loadExample();
  const fields = { savings: 'f-you-db-survivorPct', income: 'f-you-death-serviceMultiple', assumptions: 'f-you-death-age' };
  for (const [screen, id] of Object.entries(fields)) {
    store.setScreen(screen);
    assert.equal(doc.getElementById(id).closest('.field').hidden, false, id);
  }
  assert.equal(doc.getElementById('f-you-dc-annuityLife').disabled, true); // drawdown
  assert.match(doc.getElementById('f-you-death-age').placeholder, /^\d+ \(ONS\)$/);
  await store.set('you', 'dc.method', 'annuity');
  assert.equal(doc.getElementById('f-you-dc-annuityLife').disabled, false);

  store.setScreen('outgoings');
  const share = () => root.querySelector('[aria-label="Household bills, survivor share %"], .out td.share input');
  assert.equal(root.querySelectorAll('.out td.share input').length, 5);
  assert.equal(share().placeholder, '70');
  share().value = '50'; share().dispatchEvent(new window.Event('change'));
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(Object.values(store.state.raw.household.survivorShare)[0], 0.5);
  await store.resetOutgoings();
  assert.equal(store.state.raw.household.survivorShare, undefined);

  await store.set('household', 'includeSpouse', false);
  assert.equal(root.querySelectorAll('.out td.share input').length, 0);
  for (const [screen, id] of Object.entries(fields)) {
    if (id === 'f-you-death-age') continue; // shown for a single person since stage 18 (inheritance tax)
    store.setScreen(screen);
    const el = doc.getElementById(id);
    assert.ok(el.closest('.field').hidden || el.closest('section').hidden, id);
  }
});

test('results: a scenario tile is judged at the last projected death, noting a later run-out', async () => {
  const { root, store } = await page();
  await store.loadExample();
  await store.set('household', 'care.enabled', false); await store.set('household', 'equityRelease.downsize', false); // the home and care plan is tested in stage 21
  for (const band of ['80-84', '85-89', '90-94', '95-99', '100+']) for (const [line, v] of Object.entries({ bills: 0, holidays: 0, car: 0, extras: 80000 })) await store.set('household', `outgoingsTable.${band}.${line}`, v);
  store.setScreen('results');
  const both = () => root.querySelector('.scenario[data-run=both]');
  // The example runs out in July 2079, long after both projected deaths: green, with the later run-out in red.
  assert.ok(both().classList.contains('good') && both().querySelector('.line.later'));
  assert.match(both().textContent, /Funds lastResults assume both alive\.Funds last to the last death \(Mar 2068\): you \d+ years( \d+ months?)?, spouse 88 years\.Would run out in Jul 2079 \(you 103 years 1 month, spouse 99 years 4 months\) if living longer\./);
  // With a death after that month the same run is short.
  await store.set('spouse', 'death.age', 105);
  assert.ok(both().classList.contains('alert'));
  assert.match(both().textContent, /Exhausted Jul 2079/);
});

test('results: the cash reserve tile is judged at the last projected death', async () => {
  const { root, store } = await page();
  await store.loadExample();
  await store.set('household', 'care.enabled', false); await store.set('household', 'equityRelease.downsize', false); // the home and care plan is tested in stage 21
  for (const band of ['80-84', '85-89', '90-94', '95-99', '100+']) for (const [line, v] of Object.entries({ bills: 0, holidays: 0, car: 0, extras: 80000 })) await store.set('household', `outgoingsTable.${band}.${line}`, v);
  store.setScreen('results');
  const tile = () => [...root.querySelectorAll('.tiles .tile')].find((t) => t.textContent.startsWith('Cash reserve'));
  assert.ok(tile().classList.contains('good'));
  assert.match(tile().textContent, /kept to the last death \(March 2068\)\. Would be breached from September 2078 if living longer/);
  await store.set('spouse', 'death.age', 105);
  assert.ok(tile().classList.contains('alert'));
  assert.match(tile().textContent, /breached from September 2078/);
});
