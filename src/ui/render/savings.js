// src/ui/render/savings.js — the Savings screen (spec 7.2): savings and ISAs, the DC pot, the DB pension and the house.
// Version 0.1, 21 December 2026 (stage 15).
import { h } from '../dom.js';
import { personGrid, householdField, box } from './fields.js';

/** @returns {{el: HTMLElement, update: (state:Object)=>void}} */
export function buildSavings(store) {
  const updaters = [];
  const el = h('div', { class: 'results' },
    box('Savings and DC pension', personGrid(store, updaters, ['savings.taxable', 'savings.cashIsa', 'savings.sharesIsa', 'isaUsedThisYear', 'dc.pot'])),
    box('Defined benefit pension', personGrid(store, updaters, ['db.amount', 'db.npa', 'db.startAge', 'db.earlyReductionPct', 'db.revalCap', 'db.increaseCap', 'db.survivorPct'])),
    box('House and other assets', householdField(store, updaters, 'house.value'), householdField(store, updaters, 'iht.otherAssets')));
  return { el, update: (st) => updaters.forEach((u) => u(st)) };
}
