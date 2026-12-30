// src/ui/render/savings.js — the Savings screen (spec 7.2): savings and ISAs, and the house and other assets.
// Version 0.3, 30 December 2026 (stage 24: one section at a time). Earlier: v0.2, 29 December 2026 (stage 23: pensions moved to Income; two sections). Earlier: v0.1, 21 December 2026 (stage 15).
import { sectioned } from './sections.js';
import { personGrid, householdField, box } from './fields.js';

/** @returns {{el: HTMLElement, update: (state:Object)=>void}} */
export function buildSavings(store) {
  const updaters = [];
  const view = sectioned(store, 'savings', 'Sections of Savings', [
    { id: 'savings', title: 'Savings', el: box('Savings', personGrid(store, updaters, ['savings.taxable', 'savings.cashIsa', 'savings.sharesIsa', 'isaUsedThisYear'])) },
    { id: 'other', title: 'Other assets', el: box('Other assets', householdField(store, updaters, 'house.value'), householdField(store, updaters, 'iht.otherAssets')) },
  ]);
  return { el: view.el, update: (st) => { updaters.forEach((u) => u(st)); view.update(st); } };
}
