// test/validation.test.js — the validation pack: each settings file in validation/cases/ is loaded the way the
// app loads it and checked against a figure worked by hand (the working is in docs/VALIDATION.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { loadSettings } from '../src/schema/settingsFile.js';
import { resolve } from '../src/schema/validate.js';
import { run } from '../src/engine/run.js';
import { inheritanceTax } from '../src/analysis/iht.js';
import { incomeGap } from '../src/output/incomeGap.js';
import { monthIndex as M } from '../src/core/clock.js';

const DIR = new URL('../validation/cases/', import.meta.url);
function load(name) {
  const r = loadSettings(readFileSync(new URL(`${name}.json`, DIR), 'utf8'),
    { now: new Date(2026, 11, 24), defaultStartMonth: { y: 2027, m: 1 } });
  assert.ok(r.ok, r.error);
  assert.deepEqual(r.report.rejected, []);
  assert.deepEqual(r.report.ignored, []);
  const inputs = resolve(r.raw);
  return { inputs, result: run(inputs) };
}
const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
const inYear = (result, taxYear) => result.monthly.filter((r) => r.taxYear === taxYear);
const total = (rows, type, who = null) => rows.reduce((s, r) => s + ((who ? r.flowsByOwner[who] : r.flows)?.[type] ?? 0), 0);
const rowAt = (result, y, m) => result.monthly[M(y, m) - result.horizon.startMonth];
const savings = (row) => ['taxable', 'cashIsa', 'sharesIsa'].reduce((s, p) => s + (row.balances[`you:${p}`] ?? 0), 0);

test('V01: £240,000 at £2,000 a month, no growth, lasts 120 months', () => {
  const { result } = load('V01-cash-no-growth');
  assert.equal(result.markers.fundsExhausted, M(2037, 4));
  near(result.unfundedTotal.real, 796000);
});

test('V02: the same with 3% cash growth lasts 142 months (annuity formula)', () => {
  assert.equal(load('V02-cash-growth').result.markers.fundsExhausted, M(2039, 2));
});

test('V03: growth equal to inflation behaves like no growth and no inflation', () => {
  assert.equal(load('V03-growth-equals-inflation').result.markers.fundsExhausted, M(2037, 4));
});

test('V04: cash reserve of £50,000 is breached in month 25, funds exhausted in month 40', () => {
  const { result } = load('V04-cash-reserve');
  assert.equal(result.markers.reserveBreach, M(2029, 4));
  assert.equal(result.markers.fundsExhausted, M(2030, 7));
});

test('V05: £30,000 spending met from a pension alone draws £32,336.47 and pays £2,336.47 tax', () => {
  const rows = inYear(load('V05-pension-drawdown-tax').result, '2028-29');
  near(total(rows, 'fund.withdraw'), (30000 - 0.2 * 12570) / 0.85, 0.05);
  near(total(rows, 'tax.income'), (30000 - 0.2 * 12570) / 0.85 - 30000, 0.05);
});

test('V06: filling the personal allowance draws £16,760 and pays no tax', () => {
  const rows = inYear(load('V06-fill-personal-allowance').result, '2028-29');
  near(total(rows, 'dc.planned'), 16760);
  near(total(rows, 'tax.income'), 0);
});

test('V07: saving while working: tax £6,486, NI £2,993.92, £15,520.08 saved, £100,000 pension after 10 years', () => {
  const { result } = load('V07-saving-while-working');
  const rows = inYear(result, '2027-28');
  near(total(rows, 'tax.income'), 6486);
  near(total(rows, 'tax.ni'), 2993.92);
  near(savings(rows.at(-1)), 50000 - 5000 - 6486 - 2993.92 - 20000);
  near(rowAt(result, 2037, 3).balances['you:dc'], 100000);
});

test('V08: salary £60,000: tax £11,432 and NI £3,210', () => {
  const rows = inYear(load('V08-higher-rate-tax').result, '2027-28');
  near(total(rows, 'tax.income'), 11432);
  near(total(rows, 'tax.ni'), 3210);
});

test('V09: salary £110,000 loses £5,000 of personal allowance: tax £33,432 and NI £4,210', () => {
  const rows = inYear(load('V09-allowance-taper').result, '2027-28');
  near(total(rows, 'tax.income'), 33432);
  near(total(rows, 'tax.ni'), 4210);
});

test('V10: a £10,000 DB pension revalued at 2.5% for 7 years pays £11,886.86', () => {
  near(rowAt(load('V10-db-revaluation').result, 2034, 4).flows['income.db'] * 12, 10000 * 1.025 ** 7);
});

test('V11: a DB pension taken 5 years early pays 80%', () => {
  const { result } = load('V11-db-early');
  assert.equal(rowAt(result, 2029, 3).flows['income.db'] ?? 0, 0);
  near(rowAt(result, 2029, 4).flows['income.db'] * 12, 8000);
});

test('V12: State Pension starts in April 2036 at £12,547.60, with no tax to pay', () => {
  const { result } = load('V12-state-pension');
  assert.equal(rowAt(result, 2036, 3).flows['income.sp'] ?? 0, 0);
  near(rowAt(result, 2036, 4).flows['income.sp'] * 12, 12547.6);
  near(total(inYear(result, '2036-37'), 'tax.income'), 0);
});

test('V13: £100,000 pot at 65: £25,000 lump sum, level annuity of £6,132 a year', () => {
  const { result } = load('V13-annuity');
  near(total(result.monthly, 'dc.lumpSum'), 25000);
  near(total(inYear(result, '2036-37'), 'income.annuity'), 75000 * 8176 / 100000);
});

test('V14: downsizing a £400,000 home to 60% releases £160,000 less £13,300 costs', () => {
  const row = rowAt(load('V14-downsize').result, 2030, 6);
  near(row.flows['property.release'], 160000);
  near(row.flows['property.costs'], 5000 + 6000 + 2300);
});

test('V15: a £600,000 estate with a home left to children pays £40,000 inheritance tax', () => {
  const { inputs, result } = load('V15-inheritance-tax');
  const iht = inheritanceTax(inputs, result);
  assert.equal(iht.month, M(2050, 6));
  near(iht.lines.estate, 600000);
  near(iht.lines.nilRate, 325000);
  near(iht.lines.residence, 175000);
  near(iht.lines.tax, 40000);
});

test('V16: each person is taxed separately: £0 on £12,570 and £11,432 on £60,000', () => {
  const rows = inYear(load('V16-two-taxpayers').result, '2027-28');
  near(total(rows, 'tax.income', 'you'), 0);
  near(total(rows, 'tax.income', 'spouse'), 11432);
});

test('V17: no pay and no savings before retirement raises the income gap warning for £76,000', () => {
  const { inputs, result } = load('V17-income-gap');
  near(incomeGap(inputs, result, 'today').total, 76000);
});

test('every case file has a test here', () => {
  const src = readFileSync(new URL(import.meta.url), 'utf8');
  const files = readdirSync(DIR).filter((f) => f.endsWith('.json'));
  assert.equal(files.length, 17);
  for (const f of files) assert.ok(src.includes(`load('${f.replace('.json', '')}')`), f);
});
