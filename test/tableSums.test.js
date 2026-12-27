// test/tableSums.test.js — each year-by-year row adds up (owner, 27 December 2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from '../src/schema/validate.js';
import { run } from '../src/engine/run.js';
import { yearTable } from '../src/output/table.js';

const load = (name) => JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8'));

test('table: surplus is pay, pensions and planned DC and home sale money less contributions, tax, NI and spending; tax splits by person', () => {
  const cases = [load('single'), load('couple')];
  for (const mode of ['downsize', 'sale', 'ltm']) {
    const c = load('couple');
    c.people[0].work.eeContrib = 2000; c.people[0].work.salary = 40000;
    c.household.equityRelease = { ...c.household.equityRelease, enabled: true, mode, trigger: 'auto' };
    cases.push(c);
  }
  for (const raw of cases) {
    for (const basis of ['today', 'actual']) {
      for (const r of yearTable(run(resolve(raw)).monthly, basis)) {
        const tax = (r.tax_you ?? 0) + (r.tax_spouse ?? 0);
        const want = r.salary + r.bonus + r.db + r.statePension + r.annuity + r.dcPlanned + r.homeSale
          - r.contributions - tax - r.ni - r.outgoings - r.datedItems;
        assert.ok(Math.abs(want - r.surplus) < 0.05, `${r.taxYear} ${basis}: ${r.surplus} vs ${want}`);
        assert.ok(Math.abs(tax - r.tax) < 0.01);
      }
    }
  }
});
