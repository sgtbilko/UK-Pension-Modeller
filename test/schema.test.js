// test/schema.test.js — stage 1: input schema, validation and resolution. Version 0.2, 12 December 2026 (defaults moved to config).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validate, resolve } from '../src/schema/validate.js';
import { HOUSEHOLD_FIELDS, PERSON_FIELDS, DATED_ITEM_FIELDS } from '../src/schema/inputs.js';
import { config } from '../src/config/config.js';
import * as defaultsFile from '../src/config/defaults.js';
import { monthIndex } from '../src/core/clock.js';

const minimal = () => ({
  household: { startMonth: { y: 2027, m: 1 } },
  people: [{ id: 'you', dob: { y: 1976, m: 6, d: 15 }, sex: 'female', isaUsedThisYear: 0 }],
});
const paths = (r) => r.errors.map((e) => e.path);

test('every field has a type and scope; every optional field has a default, source, as-of date and default version', () => {
  for (const f of [...HOUSEHOLD_FIELDS, ...PERSON_FIELDS]) {
    assert.ok(f.type && f.scope, f.path);
    if (f.required) { assert.equal(f.default, undefined, `${f.path} is required, so it has no default`); continue; }
    assert.ok(f.default !== undefined && f.source && f.dv, `${f.path} needs a default, source and dv`);
    assert.match(f.asOf, /^\d{4}-\d{2}-\d{2}$/, f.path);
  }
});

test('defaults.js: one entry per optional field, none left over, data only', () => {
  const tables = { person: [PERSON_FIELDS, config.defaults.person], household: [HOUSEHOLD_FIELDS, config.defaults.household] };
  for (const [scope, [fields, table]] of Object.entries(tables)) {
    const optional = fields.filter((f) => !f.required).map((f) => f.path).sort();
    assert.deepEqual(Object.keys(table).sort(), optional, `${scope} defaults match the schema fields`);
  }
  const datedOptional = DATED_ITEM_FIELDS.filter((f) => 'default' in f).map((f) => f.path).sort();
  assert.deepEqual(Object.keys(config.defaults.datedItem).sort(), datedOptional);
  for (const [name, table] of Object.entries(defaultsFile)) {
    for (const [path, e] of Object.entries(table)) {
      assert.match(e.dv, /^\d{4}-\d{2}-\d{2}$/, `${name} ${path} dv`);
      if (e.fromRules) assert.deepEqual(Object.keys(e).sort(), ['dv', 'fromRules'], `${name} ${path}`);
      else {
        assert.ok('value' in e && e.source && /^\d{4}-\d{2}-\d{2}$/.test(e.asOf), `${name} ${path}`);
        assert.ok(typeof e.value !== 'function', `${name} ${path} is data only`);
      }
    }
  }
});

test('statutory defaults are read from the 2026-27 rules, not copied', () => {
  const r = config.rules.byTaxYear['2026-27'];
  const you = resolve(minimal()).people[0];
  assert.equal(you.allowances.isa, r.isa.totalAllowance);
  assert.equal(you.allowances.cashIsa, r.isa.cashLimit);
  assert.equal(you.allowances.lumpSum, r.pensions.lumpSumAllowance);
  assert.equal(you.allowances.annual, r.pensions.annualAllowance);
  assert.equal(you.statePension.amount, r.statePension.fullNewAnnual);
  for (const e of Object.values(config.defaults.person).filter((e) => e.fromRules)) {
    assert.ok(config.rules.byTaxYear[e.fromRules.year], 'rules year exists');
  }
  const f = PERSON_FIELDS.find((x) => x.path === 'allowances.isa');
  assert.match(f.source, /^Rules 2026-27/);
  assert.equal(f.asOf, '2026-12-10');
});

test('minimal inputs resolve with the spec defaults', () => {
  const r = resolve(minimal());
  const h = r.household, you = r.people[0];
  assert.equal(h.startMonth, monthIndex(2027, 1));
  assert.equal(h.endAge, 100);
  assert.deepEqual(h.rates, { inflation: 0.025, salaryGrowth: 0.03, cash: 0.035, sharesIsa: 0.05, pension: 0.05, house: 0.025, ltm: 0.07 });
  const total = (dec) => Object.values(h.outgoingsTable[dec]).reduce((a, b) => a + b, 0);
  for (const dec of ['20s', '50s', '70-74', '75-79']) assert.equal(total(dec), 40000, dec);
  for (const dec of ['80-84', '95-99', '100+']) assert.equal(total(dec), 40000, dec); // the same as the 70s (spec 4.20)
  assert.equal(h.equityRelease.downsize, true); assert.equal(h.equityRelease.downsizeAge, 65); assert.equal(h.equityRelease.lifetimeMortgage, false);
  assert.equal(h.care.enabled, true); assert.equal(h.care.moveAge, 80);
  assert.equal(h.display, undefined);
  assert.equal(you.work.retireAge, 55);
  assert.equal(you.work.bonusToPension, 0); // all to savings
  assert.equal(you.db.startAge, 65); // blank start age = normal pension age
  assert.equal(you.statePension.amount, 12547.60);
  assert.equal(you.savings.taxable, 0);
  assert.equal(you.soFar.income, null);
});

test('spouse values are kept in the raw inputs but only used when switched on', () => {
  const raw = minimal();
  raw.people.push({ id: 'spouse', dob: { y: 1980, m: 3, d: 1 }, sex: 'male' }); // no ISA used: invalid if on
  assert.ok(validate(raw).ok);
  assert.equal(resolve(raw).people.length, 1);
  raw.household.includeSpouse = true;
  assert.deepEqual(paths(validate(raw)), ['spouse.isaUsedThisYear']);
  raw.people[1].isaUsedThisYear = 1000;
  assert.equal(resolve(raw).people.length, 2);
});

test('bad values are rejected one by one', () => {
  const raw = minimal();
  raw.people[0].dob = { y: 1963, m: 2, d: 29 };
  raw.people[0].savings = { taxable: -5 };
  raw.people[0].sex = 'x';
  raw.people[0].work = { bonusToPension: 1.2 };
  delete raw.people[0].isaUsedThisYear;
  raw.household.rates = { inflation: -1.5 };
  raw.household.outgoingsTable = { '60s': { food: -1 } };
  raw.household.equityRelease = { downsizeAge: 50 };
  assert.deepEqual(paths(validate(raw)).sort(), [
    'household.equityRelease.downsizeAge', 'household.outgoingsTable.60s.food', 'household.rates.inflation',
    'you.dob', 'you.isaUsedThisYear', 'you.savings.taxable', 'you.sex', 'you.work.bonusToPension',
  ]);
});

test('cross-field rules: DB start age, ISA used, start month, dated items', () => {
  const raw = minimal();
  raw.people[0].db = { startAge: 56 };            // below minimum pension age 57
  raw.people[0].isaUsedThisYear = 25000;          // above the £20,000 allowance
  raw.household.datedItems = [
    { id: 'a', name: 'Car', type: 'oneoff', amount: 20000, startMonth: { y: 2030, m: 6 } },
    { id: 'b', name: 'Mortgage', type: 'annual', amount: 12000, startMonth: { y: 2031, m: 3 }, endMonth: { y: 2030, m: 1 } },
    { id: 'c', name: 'Care', type: 'annual', amount: 60000, startMonth: { y: 2031, m: 3 } },
  ];
  assert.deepEqual(paths(validate(raw)), ['you.db.startAge', 'you.isaUsedThisYear', 'household.datedItems.1.endMonth', 'household.datedItems.2.endMonth']);
  const early = minimal(); early.household.startMonth = { y: 2026, m: 3 };
  assert.deepEqual(paths(validate(early)), ['household.startMonth']);
  const ok = minimal(); ok.household.datedItems = [raw.household.datedItems[0]];
  const r = resolve(ok).household.datedItems[0];
  assert.equal(r.startMonth, monthIndex(2030, 6));
  assert.equal(r.inflationLinked, true);
});
