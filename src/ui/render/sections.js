// src/ui/render/sections.js — the list of sections on a screen (spec 7.2, owner, 29 December 2026). Version 0.1 (stage 23).
// A list of buttons (down the left or across the top) and, on a narrow screen, a drop-down with the same entries.
// The caller decides what picking one does: show that section only (Assumptions) or jump to it (the other screens).
import { h } from '../dom.js';

/**
 * @param {string} label the accessible name of the list
 * @param {[string,string][]} items [id, text] in order
 * @param {(id:string)=>void} onPick
 * @param {{placement?:'side'|'across', jump?:boolean}} [opts] jump: the drop-down returns to its prompt after each pick
 */
export function sectionList(label, items, onPick, { placement = 'side', jump = false } = {}) {
  const buttons = items.map(([id, text]) => {
    const mark = h('span', { class: 'mark', hidden: true }, h('span', { 'aria-hidden': 'true' }, '!'), h('span', { class: 'sr' }, ' (needs attention)'));
    return { id, text, mark, btn: h('button', { type: 'button', 'data-section': id, 'data-fk': `section-${id}`, onclick: () => onPick(id) }, h('span', {}, text), mark) };
  });
  const options = items.map(([id, text]) => ({ id, text, el: h('option', { value: id }, text) }));
  const select = h('select', { 'aria-label': label, 'data-fk': 'section-select',
    onchange: (e) => { const id = e.target.value; if (jump) e.target.value = ''; if (id) onPick(id); } },
    jump ? h('option', { value: '' }, 'Jump to a section…') : null, options.map((o) => o.el));
  const el = h('nav', { class: `sections ${placement}`, 'aria-label': label }, h('ul', {}, buttons.map((b) => h('li', {}, b.btn))), select);
  return {
    el,
    /** @param {string|null} current the section showing; @param {Set<string>} [marked] sections that need attention */
    update(current, marked = new Set()) {
      for (const b of buttons) {
        if (b.id === current) b.btn.setAttribute('aria-current', 'true'); else b.btn.removeAttribute('aria-current');
        b.mark.hidden = !marked.has(b.id);
      }
      for (const o of options) o.el.textContent = marked.has(o.id) ? `${o.text} (needs attention)` : o.text;
      if (!jump && current) select.value = current;
    },
  };
}

/** Scroll to a section and put keyboard focus on it, opening it first if it is closed. */
export function jumpTo(el) {
  if (!el) return;
  const fold = el.querySelector('details');
  if (fold) fold.open = true;
  el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: true });
  el.scrollIntoView?.({ block: 'start' });
}
