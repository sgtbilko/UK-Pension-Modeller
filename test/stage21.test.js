// test/stage21.test.js — stage 21: the home and care plan, engine (spec 4.20). Hand-checked with no inflation or
// growth unless a test says otherwise. Start April 2027; "you" born 15 June 1965, "spouse" 15 June 1967.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from '../src/schema/validate.js';
import { loadSettings } from '../src/schema/settingsFile.js';
import { run } from '../src/engine/run.js';
import { monthIndex as M } from '../src/core/clock.js';
import { monthlyCsv } from '../src/output/csv.js';
import { yearTable } from '../src/output/table.js';
import { maxLtv } from '../src/rules/equityRelease.js';
import { LTV } from '../src/config/tables.js';
import { DECADES } from '../src/schema/inputs.js';

const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
const ZERO = { inflation: 0, salaryGrowth: 0, cash: 0, sharesIsa: 0, pension: 0, house: 0, ltm: 0 };
const LINES = { bills: 12000, food: 6000, holidays: 2400, car: 1200, extras: 3600 }; // £1,000, £500, £200, £100, £300 a month
const table = Object.fromEntries(DECADES.map((d) => [d, { ...LINES }]));
const AGES = { careAge: 65, moveAge: 70, nursingAge: 75, growth: 0 };
const OFF = { downsize: false };
const person = (id, over = {}) => ({ id, dob: { y: id === 'you' ? 1965 : 1967, m: 6, d: 15 }, sex: id === 'you' ? 'male' : 'female',
  isaUsedThisYear: 0, statePension: { amount: 0 }, savings: { cashIsa: 2e6 }, work: { retireAge: 63 }, ...over });
function inputs({ couple = false, care = {}, er = OFF, house = 400000, you, spouse, rates = ZERO, ...household } = {}) {
  return resolve({ household: { startMonth: { y: 2027, m: 4 }, rates, reserve: { mode: 'off' }, outgoingsTable: table, endAge: 90,
    house: { value: house }, care: { ...AGES, ...care }, equityRelease: er, includeSpouse: couple, ...household },
  people: couple ? [person('you', you), person('spouse', spouse)] : [person('you', you)] });
}
const row = (res, m) => res.monthly[m - res.horizon.startMonth];
const flow = (res, m, type) => row(res, m)?.flows[type] ?? 0;
const ref = (res, m, type, k) => row(res, m).refs[type]?.[k] ?? 0;
const careAt = (res, m) => ['home', 'retirementHome', 'nursing'].map((k) => ref(res, m, 'spend.care', k) * 12);
const lines = (res, m) => Object.keys(LINES).map((k) => ref(res, m, 'spend.outgoings', k) * 12);
const same = (a, b) => a.forEach((v, i) => near(v, b[i], 1e-6));
const JUNE = (y) => M(y, 6);

test('one person: care at home, the move, nursing care and the sale each happen in the right month', () => {
  const res = run(inputs());
  same(careAt(res, JUNE(2030) - 1), [0, 0, 0]);
  same(careAt(res, JUNE(2030)), [17000, 0, 0]);
  same(careAt(res, JUNE(2035) - 1), [17000, 0, 0]);
  same(careAt(res, JUNE(2035)), [0, 69000, 0]);
  same(careAt(res, JUNE(2040)), [0, 0, 82000]);
  same(lines(res, JUNE(2035) - 1), [12000, 6000, 2400, 1200, 3600]);
  same(lines(res, JUNE(2035)), [6000, 0, 0, 0, 3600]); // empty house: half the household bills
  same(lines(res, JUNE(2036) - 1), [6000, 0, 0, 0, 3600]);
  same(lines(res, JUNE(2036)), [0, 0, 0, 0, 3600]);
  assert.equal(flow(res, JUNE(2036) - 1, 'property.release'), 0);
  near(flow(res, JUNE(2036), 'property.release'), 400000);
  near(flow(res, JUNE(2036), 'property.costs'), 5000 + 0.015 * 400000);
  near(row(res, JUNE(2036)).balances['household:house'], 0);
});

test('a couple moving separately: second person increases, and the table after one and then both moves', () => {
  const res = run(inputs({ couple: true, care: { homeCareSecond: 0.8, retirementHomeSecond: 0.5, nursingSecond: 0.6 } }));
  same(careAt(res, JUNE(2030)), [17000, 0, 0]);
  same(careAt(res, JUNE(2032)), [17000 * 1.8, 0, 0]);
  same(careAt(res, JUNE(2035)), [17000, 69000, 0]); // one in each setting: one full cost of each
  same(lines(res, JUNE(2035)), [12000, 3600, 2400, 1200, 3600]); // food 60%, no empty house
  same(careAt(res, JUNE(2037)), [0, 69000 * 1.5, 0]);
  same(lines(res, JUNE(2037)), [6000, 0, 0, 0, 3600]);
  same(careAt(res, JUNE(2040)), [0, 69000 * 0.5, 82000]); // nursing in full plus the second person's share
  same(careAt(res, JUNE(2042)), [0, 0, 82000 * 1.6]);
  near(flow(res, JUNE(2038), 'property.release'), 400000); // 12 months after the house empties
});

test('moving together: care, move and nursing all on the younger person\'s birthdays', () => {
  const res = run(inputs({ couple: true, care: { move: 'together' } }));
  same(careAt(res, JUNE(2032) - 1), [0, 0, 0]);
  same(careAt(res, JUNE(2032)), [17000 * 1.8, 0, 0]);
  same(careAt(res, JUNE(2037)), [0, 69000 * 2, 0]);
  same(careAt(res, JUNE(2042)), [0, 0, 82000 * 2]);
});

test('care costs rise with prices plus the growth above inflation, from the model start', () => {
  const res = run(inputs({ care: { growth: 0.01 }, rates: { ...ZERO, inflation: 0.025 } }));
  const m = JUNE(2030), n = m - res.horizon.startMonth;
  near(ref(res, m, 'spend.care', 'home'), 17000 / 12 * 1.025 ** (n / 12) * 1.01 ** (n / 12), 1e-6);
});

test('plan off: no care, no move, the house is never sold', () => {
  const res = run(inputs({ care: { enabled: false } }));
  assert.ok(res.monthly.every((r) => !r.flows['spend.care'] && !r.flows['property.release']));
  same(lines(res, JUNE(2045)), [12000, 6000, 2400, 1200, 3600]);
});

test('after a death: survivor share and move shares together; a sale follows only when the house empties', () => {
  const base = inputs({ couple: true });
  const die = (person, age) => run(base, { overlays: { death: { person, age } } });
  // You move in June 2035 and die in June 2036: the spouse is at home, so no sale yet.
  const a = die('you', 71);
  same(careAt(a, JUNE(2036)), [17000, 0, 0]);
  same(lines(a, JUNE(2036)), Object.values(LINES).map((v) => v * 0.7));
  near(flow(a, JUNE(2038), 'property.release'), 400000);
  same(lines(a, JUNE(2037)), [12000 * 0.7 * 0.5, 0, 0, 0, 3600 * 0.7]);
  // The spouse dies at home in June 2036 with you already moved: the house empties and is sold.
  const b = die('spouse', 69);
  near(flow(b, JUNE(2037), 'property.release'), 400000);
  // A death at home before any move, then the survivor moves alone.
  const c = die('you', 66);
  same(careAt(c, JUNE(2037)), [0, 69000, 0]);
  near(flow(c, JUNE(2038), 'property.release'), 400000);
});

test('no sale if the move comes after the model end', () => {
  const res = run(inputs({ care: { moveAge: 95 }, you: { savings: { cashIsa: 1000 } } }));
  assert.ok(res.monthly.every((r) => !r.flows['property.release']));
  assert.ok(res.markers.fundsExhausted !== null);
});

test('downsize: at 65 to 80% by default; a move that comes first cancels it', () => {
  const at = run(inputs({ er: {} }));
  near(flow(at, JUNE(2030), 'property.release'), 80000);
  near(row(at, JUNE(2030)).balances['household:house'], 320000);
  near(flow(at, JUNE(2036), 'property.release'), 320000);
  const moved = run(inputs({ er: {}, care: { moveAge: 64 } })); // moves June 2029
  near(flow(moved, JUNE(2030), 'property.release'), 400000); // only the sale
  assert.equal(moved.monthly.filter((r) => r.flows['property.release']).length, 1);
});

test('lifetime mortgage: the limit is fixed when taken out, drawn only while someone lives there, repaid with interest at the sale', () => {
  const res = run(inputs({ rates: { ...ZERO, house: 0.05, ltm: 0.07 }, you: { savings: {} },
    er: { downsize: false, lifetimeMortgage: true, ltmTrigger: 'age', ltmAge: 65 } }));
  const opened = JUNE(2030), grown = 400000 * 1.05 ** ((opened - res.horizon.startMonth) / 12);
  const limit = maxLtv(65, false, LTV) * grown;
  const drawn = res.monthly.reduce((s, r) => s + (r.flows['ltm.draw'] ?? 0), 0);
  near(drawn, limit, 0.01); // the house and the age rise afterwards; the limit does not
  assert.ok(res.monthly.filter((r) => r.month >= JUNE(2035)).every((r) => !r.flows['ltm.draw']));
  const sale = JUNE(2036);
  const owed = -row(res, sale - 1).balances['household:ltm'];
  assert.ok(owed > drawn, 'interest has rolled up');
  near(flow(res, sale, 'ltm.repay'), owed);
  near(row(res, sale).balances['household:ltm'], 0);
  const year = yearTable(res.monthly, 'actual').find((r) => r.taxYear === '2036-37');
  near(year.homeSale, flow(res, sale, 'property.release') - flow(res, sale, 'property.costs') - owed);
});

test('lifetime mortgage: never before a downsize that is switched on', () => {
  const res = run(inputs({ you: { savings: {} }, er: { downsize: true, downsizeTrigger: 'age', downsizeAge: 67, lifetimeMortgage: true, ltmTrigger: 'auto' } }));
  assert.ok(res.monthly.filter((r) => r.month < JUNE(2032)).every((r) => !r.flows['ltm.draw']));
  assert.ok(flow(res, JUNE(2032), 'property.release') > 0);
  assert.ok(res.monthly.some((r) => r.flows['ltm.draw'] > 0));
});

test('markers: short before the planned move and sale is a cash gap; after the sale, running out is funds exhausted', () => {
  const res = run(inputs({ you: { savings: { cashIsa: 30000 } } }));
  assert.ok(res.markers.cashGap < JUNE(2030));
  assert.ok(res.markers.fundsExhausted > JUNE(2036));
  const off = run(inputs({ you: { savings: { cashIsa: 30000 } }, care: { enabled: false } }));
  assert.equal(off.markers.cashGap, null);
  assert.ok(off.markers.fundsExhausted < JUNE(2030));
});

test('table and monthly CSV carry care costs and the mortgage repayment', () => {
  const i = inputs(), res = run(i);
  near(yearTable(res.monthly, 'actual').find((r) => r.taxYear === '2036-37').careCosts, 69000);
  const head = monthlyCsv(i, res.monthly, 'actual').split('\n')[0];
  assert.match(head, /Outgoings total,Care costs,/);
  assert.match(head, /Lifetime mortgage repaid/);
});

test('older settings files: a mortgage or downsize choice switches that option on; a full sale is ignored and listed', () => {
  const text = readFileSync(new URL('./fixtures/settings-v1.27.json', import.meta.url), 'utf8');
  const opts = { now: new Date(2026, 11, 28), defaultStartMonth: { y: 2027, m: 1 } };
  const ltm = loadSettings(text, opts);
  assert.equal(ltm.raw.household.equityRelease.lifetimeMortgage, true);
  assert.ok(ltm.report.ignored.includes('values.household.outgoingsTable.80-84.care'));
  assert.ok(ltm.report.ignored.includes('values.household.survivorShare.residential'));
  const withMode = (mode) => {
    const file = JSON.parse(text);
    file.values['household.equityRelease.mode'] = { value: mode, overridden: true, dv: '2026-12-11' };
    return loadSettings(JSON.stringify(file), opts);
  };
  const down = withMode('downsize');
  assert.equal(down.raw.household.equityRelease.downsize, true);
  assert.equal(down.raw.household.equityRelease.lifetimeMortgage, undefined);
  const sale = withMode('sale');
  assert.ok(sale.report.warnings.some((w) => /full sale choice is no longer available/.test(w)));
  assert.ok(sale.report.ignored.includes('values.household.equityRelease.mode'));
});

test('automatic downsize after the mortgage age has passed: the mortgage can lend the same month', () => {
  const res = run(inputs({ house: 200000, care: { enabled: false }, you: { savings: { cashIsa: 3000 } },
    er: { downsize: true, downsizeTrigger: 'auto', downsizePct: 0.97, lifetimeMortgage: true, ltmTrigger: 'age', ltmAge: 55 } }));
  const first = res.monthly.find((r) => r.flows['property.release'] > 0);
  assert.ok(first.flows['ltm.draw'] > 0);
  assert.ok(res.markers.fundsExhausted === null || res.markers.fundsExhausted > first.month);
});
