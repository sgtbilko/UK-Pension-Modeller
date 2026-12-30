// src/ui/render/about.js — the About you screen (spec 7.2): the Include spouse switch, date of birth and sex.
// Version 0.2, 29 December 2026 (stage 23: retirement age moved to Assumptions). Earlier: v0.1, 21 December 2026 (stage 15). Built once; later changes update values and messages in place.
import { h } from '../dom.js';
import { personGrid, box } from './fields.js';

/** @returns {{el: HTMLElement, update: (state:Object)=>void}} */
export function buildAbout(store) {
  const updaters = [];
  const spouseSwitch = h('button', { class: 'switch', type: 'button', role: 'switch', 'aria-label': 'Include spouse',
    onclick: () => store.set('household', 'includeSpouse', !store.get('household', 'includeSpouse')) });
  updaters.push(() => spouseSwitch.setAttribute('aria-checked', String(!!store.get('household', 'includeSpouse'))));
  const spouseRow = h('div', { class: 'switch-row' }, spouseSwitch,
    h('div', { class: 'card-title' }, h('span', { class: 'card-name' }, 'Include spouse'),
      h('span', { class: 'card-sum' }, 'Values for the spouse are kept when this is off')));
  const el = h('div', { class: 'results' },
    h('section', { class: 'box' }, h('h2', {}, 'Your household'),
      h('p', { class: 'tile-note' }, 'This is a planner for people who are still working. Everyone must retire after the model start month, and no pension or tax-free cash may already be in payment.'),
      spouseRow),
    box('About you', personGrid(store, updaters, ['dob', 'sex'])));
  return { el, update: (st) => updaters.forEach((u) => u(st)) };
}
