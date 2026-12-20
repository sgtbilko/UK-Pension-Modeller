// src/ui/main.js — wires the store to the page. Version 0.5, 20 December 2026 (stage 14: skip link, headline announcement, focus kept when results redraw, CSV downloads). Earlier: v0.4 (stage 13: Save and Load settings, notices). Earlier: v0.3 (stage 12), v0.2 (stage 11), v0.1 (stage 9).
import { h, setChildren } from './dom.js';
import { createStore } from './store.js';
import { buildPanel } from './render/panel.js';
import { renderResults } from './render/results.js';
import { buildOutgoings } from './render/outgoings.js';
import { buildAssumptions } from './render/assumptions.js';
import { buildNotices } from './render/notices.js';
import { downloadText } from './download.js';

export function mount(root, now = new Date()) {
  root.replaceChildren();
  const store = createStore(now);
  const panel = buildPanel(store);
  const outgoings = buildOutgoings(store);
  const assumptions = buildAssumptions(store);
  const spouseOn = () => !!store.get('household', 'includeSpouse');

  const loadInput = h('input', { type: 'file', accept: '.json,application/json', hidden: true, 'aria-label': 'Choose a settings file to load', 'data-load-input': '',
    onchange: async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      const text = await f.text(); e.target.value = '';
      await store.loadSettingsText(text, f.name);
    } });
  /** Hands the settings file to the browser as a download. Nothing is sent anywhere. */
  function save() {
    const name = store.settingsFileName(new Date()), text = store.settingsText(new Date());
    downloadText(name, text, 'application/json');
    store.noteSaved(name);
  }
  const notices = buildNotices(store), noticeHolder = h('div', { class: 'notices' });
  let noticeKey = null, lastHeadline = '';

  const basisBtn = (value, label) => h('button', { type: 'button', 'data-basis': value, onclick: () => store.setBasis(value) }, label);
  const todayBtn = basisBtn('today', "Today's money"), actualBtn = basisBtn('actual', 'Actual values');
  const screenBtn = (value, label) => h('button', { type: 'button', 'data-screen': value, onclick: () => store.setScreen(value) }, label);
  const resultsBtn = screenBtn('results', 'Results'), outgoingsBtn = screenBtn('outgoings', 'Outgoings'), assumptionsBtn = screenBtn('assumptions', 'Assumptions');
  const sub = h('span', { class: 'sub' });
  const header = h('header', { class: 'top' },
    h('div', { class: 'brand' }, h('h1', {}, 'UK Retirement Model'), sub),
    h('div', { class: 'row' },
      h('div', { role: 'group', 'aria-label': 'Screen', class: 'seg' }, resultsBtn, outgoingsBtn, assumptionsBtn),
      h('div', { role: 'group', 'aria-label': 'Display basis', class: 'seg' }, todayBtn, actualBtn),
      h('button', { class: 'btn dark', type: 'button', 'data-action': 'load', title: 'Load a settings file saved earlier', onclick: () => loadInput.click() }, 'Load settings'),
      h('button', { class: 'btn dark', type: 'button', 'data-action': 'save', title: 'Save every setting to a file on your computer', onclick: () => save() }, 'Save settings'),
      loadInput));

  const collapseBtn = h('button', { class: 'btn small', type: 'button', onclick: () => store.toggleCollapsed() });
  const side = h('aside', { class: 'side' }, h('h2', {}, 'Inputs'), h('div', { class: 'row end' }, collapseBtn), panel.el);
  const main = h('div', { class: 'main' });
  const prompt = h('div', { class: 'note couple prompt', role: 'status' },
    h('span', {}, 'You have included a spouse. The outgoings table is one table for the whole household and its defaults do not change with household size, so please review it.'),
    h('span', { class: 'row' },
      h('button', { class: 'btn small', type: 'button', onclick: () => { store.setScreen('outgoings'); store.dismissSpousePrompt(); } }, 'Review outgoings'),
      h('button', { class: 'btn small', type: 'button', onclick: () => store.dismissSpousePrompt() }, 'Dismiss')));
  const screens = h('div', { class: 'screens' });
  const skip = h('a', { class: 'skip', href: '#results-main', onclick: (e) => { e.preventDefault(); screens.focus(); } }, 'Skip to results');
  screens.id = 'results-main'; screens.setAttribute('tabindex', '-1');
  // One polite announcement per change of headline; the results themselves are redrawn silently.
  const status = h('div', { class: 'sr', role: 'status', 'aria-live': 'polite' });
  root.append(skip, header, status, h('main', { class: 'layout' }, side, main));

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
    for (const [btn, v] of [[resultsBtn, 'results'], [outgoingsBtn, 'outgoings'], [assumptionsBtn, 'assumptions']]) {
      btn.setAttribute('aria-pressed', String(st.screen === v)); btn.textContent = `${st.screen === v ? '✓ ' : ''}${{ results: 'Results', outgoings: 'Outgoings', assumptions: 'Assumptions' }[v]}`;
    }
    prompt.hidden = !st.spousePrompt;
    outgoings.update(st);
    assumptions.update(st);
    outgoings.el.hidden = st.screen !== 'outgoings';
    assumptions.el.hidden = st.screen !== 'assumptions';
    // The results are rebuilt on every change: put keyboard focus back on the same control (data-fk) afterwards.
    const fk = document.activeElement?.getAttribute?.('data-fk');
    if (st.screen === 'results') setChildren(screens, renderResults(store));
    else { const el = st.screen === 'outgoings' ? outgoings.el : assumptions.el; if (screens.firstChild !== el) setChildren(screens, el); } // keep the node (and focus) while typing
    const nk = notices.key(st);
    if (nk !== noticeKey) { noticeKey = nk; setChildren(noticeHolder, notices.build(st)); }
    setChildren(main, noticeHolder, prompt, screens);
    if (fk && document.activeElement?.getAttribute?.('data-fk') !== fk) screens.querySelector(`[data-fk="${fk}"]`)?.focus();
    const headline = st.screen === 'results' ? screens.querySelector('.banner h2')?.textContent ?? '' : null;
    if (headline !== null && headline !== lastHeadline) { lastHeadline = headline; status.textContent = headline; }
  }
  store.subscribe(render);
  render(store.state);
  store.run(); // blank inputs show what is missing
  return store;
}

if (typeof document !== 'undefined' && document.getElementById('app')?.hasAttribute('data-auto')) mount(document.getElementById('app'));
