// test/release.test.js — stage 6: annuity pricing, LTV limit, Stamp Duty and moving costs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { annuityRate, annuityAnnual } from '../src/rules/annuity.js';
import { maxLtv, facilityRoom, stampDuty, downsize, fullSale } from '../src/rules/equityRelease.js';
import { ANNUITY, LTV, SDLT } from '../src/config/tables.js';

const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
const bands = SDLT.byEffectiveFrom[0].bands;
const costs = { fixed: 5000, pct: 0.015 };

test('annuity: table ages, interpolation by month, age 78 uses the age-75 rate', () => {
  assert.equal(annuityRate(65 * 12, 'level', ANNUITY), 7483);
  near(annuityRate(62 * 12 + 6, 'level', ANNUITY), 7201);
  near(annuityRate(57 * 12 + 6, 'linked', ANNUITY), 4337.5);
  assert.equal(annuityRate(78 * 12, 'level', ANNUITY), 8828);
  near(annuityAnnual(200000, 78 * 12, 'linked', ANNUITY), 13690);
});

test('LTV: none before 55, single and joint tables, last row held', () => {
  assert.equal(maxLtv(54, false, LTV), 0);
  assert.equal(maxLtv(60, false, LTV), 0.26);
  assert.equal(maxLtv(60, true, LTV), 0.20);
  assert.equal(maxLtv(95, false, LTV), 0.53);
  near(facilityRoom(50000, 400000, 0.26), 54000);
  assert.equal(facilityRoom(120000, 400000, 0.26), 0);
});

test('Stamp Duty: £2,300 on £240,000; bands move with the index factor', () => {
  near(stampDuty(240000, bands), 2300);
  near(stampDuty(2000000, bands), 2500 + 33750 + 57500 + 60000);
  near(stampDuty(360000, bands, 1.5), 1.5 * 2300);
});

test('downsize (spec 10): £400,000 to 60% releases £146,700; full sale has no duty', () => {
  const d = downsize({ houseValue: 400000, pct: 0.6, costs, priceIndex: 1, bands });
  near(d.newValue, 240000); near(d.costs, 13300); near(d.released, 146700);
  const s = fullSale({ houseValue: 400000, costs, priceIndex: 1.2 });
  near(s.costs, 12000); near(s.released, 388000);
});
