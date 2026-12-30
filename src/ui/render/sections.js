// src/ui/render/sections.js — a screen split into sections chosen from a list (spec 7.2, owner, 30 December 2026).
// Version 0.2 (stage 24: one behaviour for every sectioned screen; jumping removed). Earlier: v0.1 (stage 23).
// A list of buttons down the left, or a drop-down on a narrow screen, showing one section at a time.
import { h } from '../dom.js';

/**
 * @param {Object} store
 * @param {string} screen the screen id; `store.state.sections[screen]` is the section showing
 * @param {string} label the accessible name of the list
 * @param {{id:string, title:string, el:HTMLElement}[]} sections in the order of the list
 * @returns {{el: HTMLElement, update: (state:Object)=>void}} call update after the fields have updated, so that marks are current
 */
export function sectioned(store, screen, label, sections) {
  const pick = (id) => store.setSection(screen, id);
  const buttons = sections.map(({ id, title }) => {
    const mark = h('span', { class: 'mark', hidden: true }, h('span', { 'aria-hidden': 'true' }, '!'), h('span', { class: 'sr' }, ' (needs attention)'));
    return { id, mark, btn: h('button', { type: 'button', 'data-section': id, 'data-fk': `section-${id}`, onclick: () => pick(id) }, h('span', {}, title), mark) };
  });
  const options = sections.map(({ id, title }) => ({ id, title, el: h('option', { value: id }, title) }));
  const select = h('select', { 'aria-label': label, 'data-fk': 'section-select', onchange: (e) => pick(e.target.value) }, options.map((o) => o.el));
  const nav = h('nav', { class: 'sections', 'aria-label': label }, h('ul', {}, buttons.map((b) => h('li', {}, b.btn))), select);
  const el = h('div', { class: 'with-side' }, nav, h('div', { class: 'results' }, sections.map((x) => x.el)));
  return {
    el,
    update(st) {
      const current = st.sections[screen];
      // A section is marked while it holds an invalid or missing value, so it can be found from any other.
      // A missing value shows no error until the box has been used, so it is looked up by the field's id.
      const missing = store.missingRequired().map((m) => `#f-${m.scope}-${m.path.replaceAll('.', '-')}`);
      const marked = new Set(sections.filter((x) => x.el.querySelector(['[aria-invalid]', ...missing].join(','))).map((x) => x.id));
      for (const x of sections) x.el.hidden = x.id !== current;
      for (const b of buttons) {
        if (b.id === current) b.btn.setAttribute('aria-current', 'true'); else b.btn.removeAttribute('aria-current');
        b.mark.hidden = !marked.has(b.id);
      }
      for (const o of options) o.el.textContent = marked.has(o.id) ? `${o.title} (needs attention)` : o.title;
      select.value = current;
    },
  };
}
