// src/ui/render/savings.js — the Savings screen (spec 7.2): savings and ISAs, and the house and other assets.
// Version 0.2, 29 December 2026 (stage 23: pensions moved to Income; two sections). Earlier: v0.1, 21 December 2026 (stage 15).
import { h } from '../dom.js';
import { personGrid, householdField, box } from './fields.js';

/** @returns {{el: HTMLElement, update: (state:Object)=>void}} */
export function buildSavings(store) {
  const updaters = [];
  const el = h('div', { class: 'results' },
    box('Savings', personGrid(store, updaters, ['savings.taxable', 'savings.cashIsa', 'savings.sharesIsa', 'isaUsedThisYear'])),
    box('Other assets', householdField(store, updaters, 'house.value'), householdField(store, updaters, 'iht.otherAssets')));
  return { el, update: (st) => updaters.forEach((u) => u(st)) };
}
