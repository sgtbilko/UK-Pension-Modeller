// test/properties.test.js — checks that must hold for any household, on a fixed set of random ones (seeded, so
// a failure repeats). docs/VALIDATION.md explains what is and is not expected to hold.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from '../src/schema/validate.js';
import { run } from '../src/engine/run.js';
import { DECADES, CATEGORIES } from '../src/schema/inputs.js';

const table = (total) => Object.fromEntries(DECADES.map((d) => [d, Object.fromEntries(CATEGORIES.map((c) => [c.id, c.id === 'bills' ? total : 0]))]));

function households(count, seed = 12345) {
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const pick = (a, b, step = 1) => Math.round((a + rnd() * (b - a)) / step) * step;
  const person = (id) => ({ id, dob: { y: pick(1964, 1980), m: pick(1, 12), d: 15 }, sex: id === 'you' ? 'male' : 'female',
    isaUsedThisYear: 0, savings: { taxable: pick(0, 100000, 1000), cashIsa: pick(0, 100000, 1000), sharesIsa: pick(0, 100000, 1000) },
    dc: { pot: pick(0, 800000, 5000), method: rnd() < 0.25 ? 'annuity' : 'drawdown', takeLumpSum: rnd() < 0.5 },
    work: { salary: pick(0, 120000, 1000), retireAge: pick(64, 70) },
    statePension: { amount: rnd() < 0.5 ? 12547.6 : 0 }, db: { amount: rnd() < 0.3 ? pick(1000, 30000, 500) : 0 } });
  return Array.from({ length: count }, () => {
    const couple = rnd() < 0.5;
    return { household: { startMonth: { y: 2027, m: pick(1, 12) }, includeSpouse: couple, house: { value: pick(0, 800000, 10000) },
      outgoingsTable: table(pick(15000, 90000, 1000)), strategy: { drawdown: rnd() < 0.5 ? 'savingsFirst' : 'fillPersonalAllowance' },
      reserve: { mode: rnd() < 0.5 ? 'off' : 'amount', amount: 50000 },
      equityRelease: { enabled: rnd() < 0.3, mode: ['ltm', 'downsize', 'sale'][pick(0, 2)], trigger: 'auto' } },
    people: [person('you'), ...(couple ? [person('spouse')] : [])] };
  });
}
const model = (raw) => run(resolve(raw));
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
const HOMES = households(80);

test('no pot ever goes below zero', () => {
  for (const raw of HOMES) {
    for (const r of model(raw).monthly) {
      for (const [id, v] of Object.entries(r.balances)) if (id !== 'household:ltm') assert.ok(v > -0.01, `${id} ${v} in month ${r.month}`);
    }
  }
});

test('swapping You and Spouse gives the same household shortfall (within £100)', () => {
  for (const raw of HOMES.filter((h) => h.people.length === 2)) {
    const [a, b] = raw.people;
    const swapped = { ...raw, people: [{ ...b, id: 'you' }, { ...a, id: 'spouse' }] };
    const x = model(raw).unfundedTotal.real, y = model(swapped).unfundedTotal.real;
    assert.ok(Math.abs(x - y) <= 100, `${x} vs ${y}`);
  }
});

test('spending 5% less never leaves more spending unmet (equity release off)', () => {
  for (const raw of HOMES) {
    const off = structuredClone(raw); off.household.equityRelease = { enabled: false };
    const less = structuredClone(off);
    for (const band of Object.values(less.household.outgoingsTable)) band.bills *= 0.95;
    const x = model(off).unfundedTotal.real, y = model(less).unfundedTotal.real;
    assert.ok(y <= x + 100, `${y} after spending less, ${x} before`);
  }
});
