import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from '../src/schema/validate.js';
import { run } from '../src/engine/run.js';
import { buildHeadline, ihtView } from '../src/output/headline.js';
import { inheritanceTaxRuns } from '../src/analysis/iht.js';

const load = () => JSON.parse(readFileSync(new URL('./fixtures/single.json', import.meta.url), 'utf8'));
const view = (change) => {
  const raw = load(); change(raw);
  const inputs = resolve(raw), res = run(inputs), hd = buildHeadline(inputs, res, 'today');
  return { hd, iht: ihtView(inputs, inheritanceTaxRuns(inputs, res, null).both, 'both', 'today', hd.runsOut).tile };
};
const spend = (amount) => (raw) => {
  raw.household.datedItems = [{ id: 'x', name: 'Extra', type: 'annual', amount, startMonth: raw.household.startMonth, endMonth: { y: 2060, m: 1 }, inflationLinked: true }];
};

test('tile colours: asset tiles red with a reason when funds run out before death, outgoings red above income', () => {
  const ok = view(() => {});
  assert.equal(ok.hd.runsOut === null, !ok.hd.tiles.assets.alert);
  const bad = view(spend(500000));
  assert.ok(bad.hd.tiles.assets.alert && !bad.hd.tiles.assets.good);
  assert.match(bad.hd.tiles.assets.note, /^Funds run out in \w+ \d{4}, before /);
  assert.ok(bad.iht.alert);
  assert.match(bad.iht.note, /^Funds run out in /);
  assert.ok(bad.hd.tiles.outgoings.alert);
  assert.match(bad.hd.tiles.outgoings.note, /^Pay and savings do not cover spending in the first 12 months: £[\d,]+ short\./);
});

test('asset tiles give the house value in the chosen money, and say nothing without a house', () => {
  const { hd, iht } = view(() => {});
  assert.match(hd.tiles.assets.note, /includes house at £\d+k in today's money/);
  assert.match(iht.note, /includes house at £\d+k in today's money/);
  const none = view((raw) => { raw.household.house.value = 0; });
  assert.doesNotMatch(none.hd.tiles.assets.note + none.iht.note, /house/);
});

const item = (type, amount) => (raw) => {
  const startMonth = raw.household.startMonth;
  raw.household.datedItems = [{ id: 'x', name: 'Extra', type, amount, startMonth, ...(type === 'annual' ? { endMonth: { y: 2060, m: 1 } } : {}), inflationLinked: true }];
};

test('outgoings tile: green within pay, amber when one-offs need savings, red for regular overspend or no cover', () => {
  const tile = (change) => view(change).hd.tiles.outgoings;
  assert.ok(tile(() => {}).good);
  const small = tile(item('oneoff', 100));
  assert.ok(small.good);
  assert.match(small.note, /one-offs included/);
  const amber = tile(item('oneoff', 40000));
  assert.ok(amber.warn && !amber.alert && !amber.good);
  assert.match(amber.note, /^Savings are needed for one-offs/);
  const regular = tile(item('annual', 25000));
  assert.ok(regular.alert);
  assert.match(regular.note, /^Regular spending of £[\d,]+ is more than income after tax/);
  assert.match(tile(item('oneoff', 900000)).note, /^Pay and savings do not cover/);
});

test('outgoings tile: only the months before the first retirement are compared', () => {
  const soon = view((raw) => { raw.people[0].dob = { y: 1967, m: 6, d: 15 }; raw.people[0].work.retireAge = 60; });
  assert.ok(!soon.hd.tiles.outgoings.alert, soon.hd.tiles.outgoings.note);
});

test('outgoings tile: a DB pension paid while still working and savings interest count as income', () => {
  const overspend = item('annual', 25000);
  const note = (change) => view((raw) => { overspend(raw); change(raw); }).hd.tiles.outgoings;
  assert.ok(note(() => {}).alert);
  const db = note((raw) => { raw.people[0].dob = { y: 1967, m: 2, d: 15 }; raw.people[0].work.retireAge = 70; raw.people[0].db = { amount: 60000, npa: 60, startAge: 60 }; });
  assert.ok(!db.alert, db.note);
  const interest = note((raw) => { raw.people[0].savings = { ...raw.people[0].savings, taxable: 3000000 }; });
  assert.ok(!interest.alert, interest.note);
});
