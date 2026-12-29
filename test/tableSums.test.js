// test/tableSums.test.js — each year-by-year row adds up (owner, 27 December 2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from '../src/schema/validate.js';
import { run } from '../src/engine/run.js';
import { chartData } from '../src/output/chart.js';
import { yearTable } from '../src/output/table.js';

const load = (name) => JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8'));

test('table: surplus is pay, pensions and planned DC and home sale money less contributions, tax, NI and spending; tax splits by person', () => {
  const cases = [load('single'), load('couple')];
  for (const mode of ['downsize', 'care', 'ltm']) {
    const c = load('couple');
    c.people[0].work.eeContrib = 2000; c.people[0].work.salary = 40000;
    if (mode === 'downsize') c.household.equityRelease = { downsize: true, downsizeTrigger: 'auto' };
    else {
      // Care, the moves and the sale, with a mortgage repaid from the proceeds.
      c.household.care = { enabled: true, careAge: 60, moveAge: 65 };
      c.household.equityRelease = { downsize: false, lifetimeMortgage: mode === 'ltm', ltmTrigger: 'auto' };
    }
    cases.push(c);
  }
  for (const raw of cases) {
    for (const basis of ['today', 'actual']) {
      for (const r of yearTable(run(resolve(raw)).monthly, basis)) {
        const tax = (r.tax_you ?? 0) + (r.tax_spouse ?? 0);
        const want = r.salary + r.bonus + r.db + r.statePension + r.annuity + r.dcPlanned + r.homeSale
          - r.contributions - tax - r.ni - r.outgoings - r.careCosts - r.datedItems;
        assert.ok(Math.abs(want - r.surplus) < 0.05, `${r.taxYear} ${basis}: ${r.surplus} vs ${want}`);
        assert.ok(Math.abs(tax - r.tax) < 0.01);
      }
    }
  }
});

test('graph: interest is counted when earned and not again when drawn', () => {
  const inputs = resolve({ household: { startMonth: { y: 2027, m: 4 }, strategy: { drawdown: 'savingsFirst' } },
    people: [{ id: 'you', dob: { y: 1968, m: 2, d: 15 }, sex: 'male', isaUsedThisYear: 0,
      savings: { taxable: 200000, cashIsa: 100000 }, work: { retireAge: 60 } }] });
  const result = run(inputs);
  const counted = chartData(inputs, result, 'actual').points.reduce((s, p) => s + p.netIncome, 0);
  const rows = yearTable(result.monthly, 'actual');
  const total = (k) => rows.reduce((s, r) => s + r[k], 0);
  // All the savings are drawn in the end, so every pound of interest is drawn again: the line's total is the
  // other income plus the draws, with nothing added for interest twice.
  const other = total('salary') + total('bonus') + total('db') + total('statePension') + total('annuity')
    + total('dcPlanned') + total('dcShortfall') - total('contributions') - total('tax') - total('ni');
  assert.ok(result.markers.fundsExhausted !== null);
  assert.ok(total('interest') > 1000);
  assert.ok(Math.abs(counted - other - total('savingsDrawn')) < 1, `${counted - other} vs ${total('savingsDrawn')}`);
});
