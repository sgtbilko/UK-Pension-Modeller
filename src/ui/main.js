// src/ui/main.js — wires the store to the page. Version 0.6, 21 December 2026 (stage 15: six screens on a tab bar, no side panel, Load example and Reset in the header, no Run button). Earlier: v0.5 (stage 14: skip link, headline announcement, focus kept when results redraw, CSV downloads), v0.4 (stage 13: Save and Load settings, notices). Earlier: v0.3 (stage 12), v0.2 (stage 11), v0.1 (stage 9).
import { h, setChildren } from './dom.js';
import { createStore } from './store.js';
import { buildAbout } from './render/about.js';
import { buildIncome } from './render/income.js';
import { buildSavings } from './render/savings.js';
import { renderResults } from './render/results.js';
import { buildOutgoings } from './render/outgoings.js';
import { buildAssumptions } from './render/assumptions.js';
import { buildNotices } from './render/notices.js';
import { SCREENS } from './placement.js';
import { downloadText } from './download.js';

export function mount(root, now = new Date()) {
  root.replaceChildren();
  const store = createStore(now);
  const built = { about: buildAbout(store), income: buildIncome(store), outgoings: buildOutgoings(store), savings: buildSavings(store), assumptions: buildAssumptions(store) };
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

  const sub = h('span', { class: 'sub' });
  const hdrBtn = (action, title, label, onclick) => h('button', { class: 'btn dark', type: 'button', 'data-action': action, title, onclick }, label);
  const header = h('header', { class: 'top' },
    h('div', { class: 'brand' }, h('h1', {}, 'England Retirement Model'), sub),
    h('div', { class: 'row' },
      hdrBtn('load', 'Load a settings file saved earlier', 'Load settings', () => loadInput.click()),
      hdrBtn('save', 'Save every setting to a file on your computer', 'Save settings', () => save()),
      hdrBtn('example', 'Fill every input with a worked household', 'Load example', () => store.loadExample()),
      hdrBtn('reset', 'Clear every input', 'Reset', () => store.reset()),
      loadInput));

  // The screen tab bar (tab pattern: one tab stop, arrow keys move between tabs, Home and End go to the first and last).
  const tabs = SCREENS.map((sc) => {
    const mark = h('span', { class: 'mark', hidden: true }, h('span', { 'aria-hidden': 'true' }, '!'), h('span', { class: 'sr' }, ' (required fields missing)'));
    const btn = h('button', { type: 'button', role: 'tab', id: `tab-${sc.id}`, 'data-screen': sc.id, 'aria-controls': 'screen-panel',
      onclick: () => store.setScreen(sc.id) }, h('span', {}, sc.label), mark);
    return { sc, btn, mark };
  });
  const tablist = h('div', { role: 'tablist', 'aria-label': 'Screens', class: 'screen-tabs',
    onkeydown: (e) => {
      const i = tabs.findIndex((t) => t.btn === document.activeElement); if (i < 0) return;
      const to = { ArrowRight: (i + 1) % tabs.length, ArrowLeft: (i + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault(); store.setScreen(tabs[to].sc.id); tabs[to].btn.focus();
    } }, tabs.map((t) => t.btn));
  // Today's money or actual values: it changes only Results and the CSV files, so it shows on that tab only.
  const basisBtns = [['today', "Today's money"], ['actual', 'Actual values']].map(([id, label]) => ({ id, label,
    btn: h('button', { type: 'button', 'data-basis': id, onclick: () => store.setBasis(id) }, label) }));
  const basisSwitch = h('div', { role: 'group', 'aria-label': 'Display basis', class: 'view-switch' }, basisBtns.map((b) => b.btn));
  const nav = h('nav', { class: 'tabbar', 'aria-label': 'Screens' }, tablist, basisSwitch);

  const main = h('div', { class: 'main' });
  const prompt = h('div', { class: 'note couple prompt', role: 'status' },
    h('span', {}, 'You have included a spouse. The outgoings table is one table for the whole household and its defaults do not change with household size, so please review it.'),
    h('span', { class: 'row' },
      h('button', { class: 'btn small', type: 'button', onclick: () => { store.setSection('outgoings', 'table'); store.setScreen('outgoings'); store.dismissSpousePrompt(); } }, 'Review outgoings'),
      h('button', { class: 'btn small', type: 'button', onclick: () => store.dismissSpousePrompt() }, 'Dismiss')));
  const screens = h('div', { class: 'screens', role: 'tabpanel', id: 'screen-panel' });
  const skip = h('a', { class: 'skip', href: '#screen-panel', onclick: (e) => { e.preventDefault(); screens.focus(); } }, 'Skip to the screen');
  screens.setAttribute('tabindex', '-1');
  // One polite announcement per change of headline; the results themselves are redrawn silently.
  const status = h('div', { class: 'sr', role: 'status', 'aria-live': 'polite' });
  root.append(skip, header, nav, status, h('main', { class: 'layout' }, main),
    h('footer', { class: 'disclaimer' }, 'For England only: Scottish income tax rates are not included. This is not financial advice. The drawdown order and the other strategies are modelling choices, not recommendations.'));

  function render(st) {
    sub.textContent = `${spouseOn() ? 'Household of two (You and Spouse)' : 'One person'} · England only · Not financial advice`;
    const missing = new Set(store.missingRequired().map((m) => m.screen));
    for (const t of tabs) {
      const on = st.screen === t.sc.id;
      t.btn.setAttribute('aria-selected', String(on)); t.btn.tabIndex = on ? 0 : -1;
      t.mark.hidden = !missing.has(t.sc.id);
    }
    basisSwitch.hidden = st.screen !== 'results';
    for (const b of basisBtns) {
      b.btn.setAttribute('aria-pressed', String(st.basis === b.id)); b.btn.textContent = `${st.basis === b.id ? '✓ ' : ''}${b.label}`;
    }
    screens.setAttribute('aria-labelledby', `tab-${st.screen}`);
    prompt.hidden = !st.spousePrompt;
    for (const b of Object.values(built)) b.update(st);
    // The results are rebuilt on every change: put keyboard focus back on the same control (data-fk) afterwards.
    const fk = document.activeElement?.getAttribute?.('data-fk');
    if (st.screen === 'results') setChildren(screens, renderResults(store));
    else { const el = built[st.screen].el; if (screens.firstChild !== el) setChildren(screens, el); } // keep the node (and focus) while typing
    const nk = notices.key(st);
    if (nk !== noticeKey) { noticeKey = nk; setChildren(noticeHolder, notices.build(st)); }
    setChildren(main, noticeHolder, prompt, screens);
    if (fk && document.activeElement?.getAttribute?.('data-fk') !== fk) screens.querySelector(`[data-fk="${fk}"]`)?.focus();
    const headline = st.screen === 'results'
      ? [screens.querySelector('.income-gap'), screens.querySelector('.scenario-detail h2')].map((e) => e?.textContent ?? '').filter(Boolean).join(' ') : null;
    if (headline !== null && headline !== lastHeadline) { lastHeadline = headline; status.textContent = headline; }
  }
  store.subscribe(render);
  render(store.state);
  store.run(); // blank inputs show what is missing
  return store;
}

if (typeof document !== 'undefined' && document.getElementById('app')?.hasAttribute('data-auto')) mount(document.getElementById('app'));
