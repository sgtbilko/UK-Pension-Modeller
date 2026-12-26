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

test('tile colours: asset tiles red with a reason when funds run out before death, outgoings red above take-home pay', () => {
  const ok = view(() => {});
  assert.equal(ok.hd.runsOut === null, !ok.hd.tiles.assets.alert);
  const bad = view(spend(500000));
  assert.ok(bad.hd.tiles.assets.alert && !bad.hd.tiles.assets.good);
  assert.match(bad.hd.tiles.assets.note, /^Funds run out in \w+ \d{4}, before /);
  assert.ok(bad.iht.alert);
  assert.match(bad.iht.note, /^Funds run out in /);
  assert.ok(bad.hd.tiles.outgoings.alert);
  assert.match(bad.hd.tiles.outgoings.note, /^More than take-home pay: £[\d,]+ spending against £[\d,]+ pay/);
});

test('asset tiles give the house value in the chosen money, and say nothing without a house', () => {
  const { hd, iht } = view(() => {});
  assert.match(hd.tiles.assets.note, /includes house at £\d+k in today's money/);
  assert.match(iht.note, /includes house at £\d+k in today's money/);
  const none = view((raw) => { raw.household.house.value = 0; });
  assert.doesNotMatch(none.hd.tiles.assets.note + none.iht.note, /house/);
});
