// test/stage18.test.js — stage 18: inheritance tax, report only (spec 4.18). Version 0.1, 22 December 2026.
// Rates are zero and nothing is earned or spent, so every expected figure can be worked out by hand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { resolve } from '../src/schema/validate.js';
import { run } from '../src/engine/run.js';
import { deathRuns } from '../src/analysis/death.js';
import { inheritanceTax, inheritanceTaxRuns } from '../src/analysis/iht.js';
import { loadSettings, buildSettingsFile } from '../src/schema/settingsFile.js';
import { DECADES, CATEGORIES } from '../src/schema/inputs.js';
import { monthIndex } from '../src/core/clock.js';

const near = (a, b, t = 0.5) => assert.ok(Math.abs(a - b) <= t, `${a} vs ${b}`);
const noSpend = Object.fromEntries(DECADES.map((d) => [d, Object.fromEntries(CATEGORIES.map((c) => [c.id, 0]))]));
const person = (id, extra = {}) => ({ id, dob: { y: id === 'you' ? 1975 : 1977, m: 1, d: 1 }, sex: id === 'you' ? 'male' : 'female', isaUsedThisYear: 0,
  savings: { taxable: 0 }, statePension: { amount: 0 }, death: { age: id === 'you' ? 80 : 85 }, ...extra });
const raw = ({ two = true, house = 0, household = {}, you = {}, spouse = {} } = {}) => ({
  household: { startMonth: { y: 2027, m: 1 }, includeSpouse: two, house: { value: house }, outgoingsTable: noSpend,
    reserve: { mode: 'off' }, rates: { inflation: 0, salaryGrowth: 0, cash: 0, sharesIsa: 0, pension: 0, house: 0 }, ...household },
  people: [person('you', you), person('spouse', spouse)],
});
const calc = (r) => { const inputs = resolve(r); const result = run(inputs); return { inputs, result, iht: inheritanceTax(inputs, result) }; };
const cash = (n) => ({ savings: { cashIsa: n } });

test('single person: estate above the nil-rate band is taxed at 40%, with the home allowance only for descendants', () => {
  const { iht } = calc(raw({ two: false, house: 400000, you: cash(300000) }));
  assert.equal(iht.status, 'ok');
  assert.equal(iht.month, monthIndex(2055, 1)); // 80th birthday
  near(iht.lines.estate, 700000); near(iht.lines.nilRate, 325000); near(iht.lines.residence, 175000);
  near(iht.lines.tax, 80000);
  const none = calc(raw({ two: false, house: 400000, you: cash(300000), household: { iht: { descendants: false } } })).iht;
  near(none.lines.residence, 0); near(none.lines.tax, 150000);
});

test('couple: the last survivor uses both allowances; other assets count; the earlier death is taxed nothing', () => {
  const { iht } = calc(raw({ house: 600000, you: cash(400000), spouse: cash(200000), household: { iht: { otherAssets: 100000 } } }));
  assert.equal(iht.who, 'spouse'); // You die at 80 (2055), Spouse at 85 (2062)
  assert.equal(iht.month, monthIndex(2062, 1));
  near(iht.lines.estate, 1300000); near(iht.lines.nilRate, 650000); near(iht.lines.residence, 350000);
  near(iht.lines.tax, 120000);
});

test('home allowance: limited to the home passed on, and reduced by £1 for every £2 above £2m', () => {
  near(calc(raw({ two: false, house: 100000, you: cash(500000) })).iht.lines.residence, 100000);
  const big = calc(raw({ two: false, house: 1000000, you: cash(1100000) })).iht;
  near(big.lines.residence, 175000 - 50000);
});

test('pension pots count only for a death from 6 April 2027', () => {
  const old = { dob: { y: 1975, m: 1, d: 1 }, dc: { pot: 500000 }, work: { retireAge: 60 } };
  const later = calc(raw({ two: false, you: old })).iht;
  assert.equal(later.pensionsIncluded, true); assert.ok(later.lines.pensions > 0);
  // Death in February 2027, before the change.
  const early = calc(raw({ two: false, you: { ...old, dob: { y: 1975, m: 2, d: 1 }, death: { age: 52 } } })).iht;
  assert.equal(early.pensionsIncluded, false); near(early.lines.estate, 0);
});

test('gifts: count within 7 years of death only, and use the nil-rate band', () => {
  const at = (month, amount = 100000) => calc(raw({ two: false, you: cash(500000), household: { gifts: [{ id: 'g', giver: 'you', month, amount }] } })).iht;
  near(at({ y: 2048, m: 2 }).lines.nilRate, 225000); // 6 years 11 months before January 2055
  near(at({ y: 2048, m: 1 }).lines.nilRate, 325000); // exactly 7 years
  near(at({ y: 2056, m: 1 }).lines.nilRate, 325000); // after death
  near(at({ y: 2050, m: 1 }, 400000).lines.nilRate, 0);
});

test('gifts by the first to die reduce what passes on; a late spouse percentage adds, capped at one extra band', () => {
  const gift = { gifts: [{ id: 'g', giver: 'you', month: { y: 2050, m: 1 }, amount: 325000 }] };
  near(calc(raw({ household: gift })).iht.lines.nilRate, 325000);
  near(calc(raw({ two: false, you: { iht: { lateSpousePct: 0.5 } } })).iht.lines.nilRate, 487500);
  near(calc(raw({ spouse: { iht: { lateSpousePct: 1 } } })).iht.lines.nilRate, 650000);
});

test('allowances rise with inflation after April 2031', () => {
  const { iht, result } = calc(raw({ two: false, you: cash(900000), household: { rates: { inflation: 0.025, salaryGrowth: 0, cash: 0, sharesIsa: 0, pension: 0, house: 0 } } }));
  assert.ok(result); // tax year 2054-55: April 2054 is 23 years after April 2031
  near(iht.lines.nilRate, 325000 * 1.025 ** 23, 600);
});

test('projected death beyond the end date is held at the end date; no age under 30 gives no figure', () => {
  const { iht, result } = calc(raw({ two: false, you: { death: { age: 110 } } }));
  assert.equal(iht.capped, true); assert.equal(iht.month, result.horizon.endMonth);
  const young = calc(raw({ two: false, you: { dob: { y: 2005, m: 1, d: 1 }, death: { age: null } } })).iht;
  assert.equal(young.status, 'noAge');
});

test('death runs: tax on the survivor’s death; no figure when the survivor is projected to die first; nothing else changes', () => {
  const inputs = resolve(raw({ house: 600000, you: cash(400000), spouse: cash(200000) }));
  const result = run(inputs), deaths = deathRuns(inputs);
  const before = JSON.stringify(result.monthly);
  const all = inheritanceTaxRuns(inputs, result, deaths);
  assert.equal(JSON.stringify(result.monthly), before);
  assert.equal(all.you.status, 'ok'); assert.equal(all.you.who, 'spouse');
  near(all.you.lines.savings, 600000);
  assert.equal(all.spouse.status, 'earlier'); assert.equal(all.spouse.who, 'you'); // You (80) die before Spouse (85)
});

test('settings file: the new inputs and gifts round trip; an older file without them loads with defaults', () => {
  const r = raw({ household: { iht: { descendants: false, otherAssets: 5000 }, gifts: [{ id: 'gift-1', giver: 'spouse', month: { y: 2030, m: 6 }, amount: 9000 }] }, you: { iht: { lateSpousePct: 0.25 } } });
  const file = buildSettingsFile({ raw: r }, new Date(2026, 11, 22));
  const load = (f) => loadSettings(JSON.stringify(f), { now: new Date(2026, 11, 22), defaultStartMonth: { y: 2027, m: 1 } });
  const back = load(file);
  assert.deepEqual(back.raw.household.gifts, r.household.gifts);
  assert.equal(back.raw.household.iht.descendants, false); assert.equal(back.raw.people[0].iht.lateSpousePct, 0.25);
  delete file.household.gifts;
  assert.deepEqual(load(file).raw.household.gifts, []);
});

test('page: inputs on their screens, the tile and breakdown in every view, a single person included', async () => {
  const dom = new JSDOM('<!doctype html><div id="app"></div>', { pretendToBeVisual: true });
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, Node: dom.window.Node });
  const { mount } = await import('../src/ui/main.js');
  const root = dom.window.document.getElementById('app'), doc = dom.window.document;
  const store = mount(root, new Date(2026, 11, 21));
  await store.loadExample();
  const tile = () => [...root.querySelectorAll('.tile')].find((t) => t.textContent.startsWith('Inheritance tax'));
  store.setScreen('results');
  assert.ok(tile()); assert.match(root.querySelector('.iht').textContent, /Nothing is due on the first death/);
  assert.match(root.querySelector('.iht').textContent, /both-alive figures/);
  root.querySelector('[data-run=you]').click();
  assert.ok(tile()); assert.doesNotMatch(root.querySelector('.iht')?.textContent ?? '', /both-alive figures/);
  store.setScreen('savings'); assert.ok(doc.getElementById('f-household-iht-otherAssets'));
  store.setScreen('assumptions');
  assert.ok(doc.getElementById('f-you-iht-lateSpousePct') && doc.getElementById('f-household-iht-descendants'));
  root.querySelector('[data-add-gift]').click();
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(store.state.raw.household.gifts.length, 1);
  const amount = doc.getElementById('gift-field-gift-1-amount');
  amount.value = '50000'; amount.dispatchEvent(new window.Event('change'));
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(store.state.raw.household.gifts[0].amount, 50000);
  await store.set('household', 'includeSpouse', false);
  assert.equal(doc.getElementById('f-you-death-age').closest('.field').hidden, false);
  store.setScreen('results');
  assert.ok(tile()); assert.doesNotMatch(root.querySelector('.iht').textContent, /first death/);
});
