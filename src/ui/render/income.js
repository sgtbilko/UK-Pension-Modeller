// src/ui/render/income.js — the Income screen (spec 7.2): salary and contributions, the pensions already held, and what
// has been received so far this tax year. Version 0.3, 30 December 2026 (stage 24: one section at a time).
// Earlier: v0.2, 29 December 2026 (stage 23: pensions moved here). Earlier: v0.1, 21 December 2026 (stage 15).
import { personGrid, box } from './fields.js';
import { h } from '../dom.js';
import { sectioned } from './sections.js';

/** @returns {{el: HTMLElement, update: (state:Object)=>void}} */
export function buildIncome(store) {
  const updaters = [];
  const sub = (text) => h('h3', { class: 'sub-head' }, text);
  const sections = {
    work: box('Work and contributions', personGrid(store, updaters, ['work.salary', 'work.eeContrib', 'work.erContrib', 'work.bonus', 'work.bonusToPension', 'death.serviceMultiple'])),
    pensions: box('Pensions',
      h('p', { class: 'tile-note' }, 'The pensions you already have. How and when you take them is set on Assumptions, Retirement model.'),
      sub('State Pension'), personGrid(store, updaters, ['statePension.amount']),
      sub('Defined benefit pension'), personGrid(store, updaters, ['db.amount', 'db.npa', 'db.startAge', 'db.earlyReductionPct', 'db.revalCap', 'db.increaseCap', 'db.survivorPct']),
      sub('Defined contribution pension'), personGrid(store, updaters, ['dc.pot'])),
    soFar: box('This tax year so far (optional)', personGrid(store, updaters, ['soFar.income', 'soFar.taxPaid'])),
  };
  const view = sectioned(store, 'income', 'Sections of Income', [['work', 'Work and contributions'], ['pensions', 'Pensions'], ['soFar', 'This tax year so far']]
    .map(([id, title]) => ({ id, title, el: sections[id] })));
  return { el: view.el, update: (st) => { updaters.forEach((u) => u(st)); view.update(st); } };
}
