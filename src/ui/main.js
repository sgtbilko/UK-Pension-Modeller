// src/ui/main.js — wires the store to the page. Version 0.1, 18 December 2026 (stage 9).
import { h, setChildren } from './dom.js';
import { createStore } from './store.js';
import { buildPanel } from './render/panel.js';
import { renderResults } from './render/results.js';

export function mount(root, now = new Date()) {
  root.replaceChildren();
  const store = createStore(now);
  const panel = buildPanel(store);
  const spouseOn = () => !!store.get('household', 'includeSpouse');

  const basisBtn = (value, label) => h('button', { type: 'button', 'data-basis': value, onclick: () => store.setBasis(value) }, label);
  const todayBtn = basisBtn('today', "Today's money"), actualBtn = basisBtn('actual', 'Actual values');
  const sub = h('span', { class: 'sub' });
  const header = h('header', { class: 'top' },
    h('div', { class: 'brand' }, h('h1', {}, 'UK Retirement Model'), sub),
    h('div', { class: 'row' },
      h('div', { role: 'group', 'aria-label': 'Display basis', class: 'seg' }, todayBtn, actualBtn),
      h('button', { class: 'btn dark', type: 'button', disabled: true, title: 'Built in stage 13' }, 'Load settings'),
      h('button', { class: 'btn dark', type: 'button', disabled: true, title: 'Built in stage 13' }, 'Save settings')));

  const collapseBtn = h('button', { class: 'btn small', type: 'button', onclick: () => store.toggleCollapsed() });
  const side = h('aside', { class: 'side' }, h('h2', {}, 'Inputs'), h('div', { class: 'row end' }, collapseBtn), panel.el);
  const main = h('div', { class: 'main' });
  root.append(header, h('main', { class: 'layout' }, side, main));

  function render(st) {
    sub.textContent = `${spouseOn() ? 'Household of two (You and Spouse)' : 'One person'} · England, Wales and NI · Not financial advice`;
    for (const [btn, v] of [[todayBtn, 'today'], [actualBtn, 'actual']]) {
      btn.setAttribute('aria-pressed', String(st.basis === v)); btn.textContent = `${st.basis === v ? '✓ ' : ''}${v === 'today' ? "Today's money" : 'Actual values'}`;
    }
    side.classList.toggle('collapsed', st.collapsed);
    collapseBtn.textContent = st.collapsed ? '›' : '‹ Collapse panel';
    collapseBtn.setAttribute('aria-label', st.collapsed ? 'Expand inputs panel' : 'Collapse inputs panel');
    panel.el.hidden = st.collapsed;
    panel.update(st);
    setChildren(main, renderResults(store));
  }
  store.subscribe(render);
  render(store.state);
  store.run(); // blank inputs show what is missing
  return store;
}

if (typeof document !== 'undefined' && document.getElementById('app')?.hasAttribute('data-auto')) mount(document.getElementById('app'));
