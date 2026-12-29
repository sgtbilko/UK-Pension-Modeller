// test/inflation.test.js — assumed rates include inflation; "today's money" takes inflation out (spec 4.1, 4.14).
// Added 22 December 2026 after the owner's review of the inflation treatment.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { resolve } from '../src/schema/validate.js';
import { run } from '../src/engine/run.js';
import { yearTable } from '../src/output/table.js';
import { chartData } from '../src/output/chart.js';
import { buildHeadline } from '../src/output/headline.js';
import { monthlyCsv } from '../src/output/csv.js';
import { DECADES, CATEGORIES } from '../src/schema/inputs.js';
import { gbpShort } from '../src/output/display.js';

const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
const NOTHING = Object.fromEntries(DECADES.map((d) => [d, Object.fromEntries(CATEGORIES.map((c) => [c.id, 0]))]));

/** £100,000 each in a DC pot and a shares ISA, nothing paid in or taken out. */
function model(rates = {}) {
  const inputs = resolve({
    household: { startMonth: { y: 2027, m: 1 }, rates, strategy: { drawdown: 'savingsFirst' }, reserve: { mode: 'off' }, care: { enabled: false }, equityRelease: { downsize: false }, outgoingsTable: NOTHING },
    people: [{ id: 'you', dob: { y: 1976, m: 6, d: 15 }, sex: 'male', isaUsedThisYear: 0,
      savings: { sharesIsa: 100000 }, dc: { pot: 100000 }, work: { salary: 0, retireAge: 60 }, statePension: { amount: 0 } }],
  });
  return { inputs, result: run(inputs) };
}
/** Months of growth at the end of a row. */
const monthsTo = (result, r) => r.month - result.horizon.startMonth + 1;
const yearEnds = (result) => [...new Map(result.monthly.map((r) => [r.taxYear, r])).values()];

test("growth equal to inflation: balances never change in today's money, everywhere they are shown", () => {
  const { inputs, result } = model({ inflation: 0.025, pension: 0.025, sharesIsa: 0.025 });
  const table = yearTable(result.monthly, 'today');
  assert.ok(table.length > 30);
  for (const row of table) { near(row.dc, 100000); near(row.sharesIsa, 100000); }
  for (const p of chartData(inputs, result, 'today').points) { near(p.layers.dc, 100000); near(p.layers.sharesIsa, 100000); }
  const [head, ...lines] = monthlyCsv(inputs, result.monthly, 'today').trim().split('\n').map((l) => l.split(','));
  for (const name of ['You DC pot balance', 'You S&S ISA balance']) {
    const at = head.indexOf(name);
    assert.ok(at >= 0, name);
    for (const l of lines) near(Number(l[at]), 100000);
  }
  assert.equal(buildHeadline(inputs, result, 'today').tiles.assets.value, gbpShort(200000));
});

test("default rates: 5% growth is over inflation only by 1.05 / 1.025 − 1", () => {
  const { result } = model();
  const today = yearTable(result.monthly, 'today'), actual = yearTable(result.monthly, 'actual');
  yearEnds(result).forEach((r, i) => {
    const years = monthsTo(result, r) / 12;
    near(actual[i].dc, 100000 * 1.05 ** years);
    near(today[i].dc, 100000 * (1.05 / 1.025) ** years);
    near(today[i].sharesIsa, 100000 * (1.05 / 1.025) ** years);
  });
});

test('assumptions screen shows each rate after inflation and follows the inputs', async () => {
  const dom = new JSDOM('<!doctype html><div id="app"></div>', { pretendToBeVisual: true });
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, Node: dom.window.Node });
  const { mount } = await import('../src/ui/main.js');
  const store = mount(dom.window.document.getElementById('app'), new Date(2026, 11, 22));
  const doc = dom.window.document;
  const tick = () => new Promise((r) => setTimeout(r, 30));
  doc.querySelector('[data-screen=assumptions]').click();
  await tick();
  const real = (name) => doc.getElementById(`a-household-rates-${name}-real`)?.textContent;
  assert.equal(real('pension'), 'After inflation: 2.4% a year');
  assert.equal(real('cash'), 'After inflation: 1.0% a year');
  assert.equal(real('house'), 'After inflation: 0.0% a year');
  assert.equal(real('salaryGrowth'), 'After inflation: 0.5% a year');
  assert.equal(real('ltm'), 'After inflation: 4.4% a year');
  assert.equal(real('inflation'), undefined);
  store.set('household', 'rates.inflation', 0.04);
  await tick();
  assert.equal(real('cash'), 'After inflation: −0.5% a year');
});
