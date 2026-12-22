// src/ui/render/income.js — the Income screen (spec 7.2): salary, pension contributions, bonus, and what has been received so far this tax year.
// Version 0.1, 21 December 2026 (stage 15).
import { personGrid, box } from './fields.js';
import { h } from '../dom.js';

/** @returns {{el: HTMLElement, update: (state:Object)=>void}} */
export function buildIncome(store) {
  const updaters = [];
  const el = h('div', { class: 'results' },
    box('Work and contributions', personGrid(store, updaters, ['work.salary', 'work.eeContrib', 'work.erContrib', 'work.bonus', 'work.bonusToPension', 'death.serviceMultiple'])),
    box('This tax year so far (optional)', personGrid(store, updaters, ['soFar.income', 'soFar.taxPaid'])));
  return { el, update: (st) => updaters.forEach((u) => u(st)) };
}
