// src/ui/render/notices.js — banners for saving, loading and updating to newer defaults (spec 7.6, 7.2a item 4).
// Version 0.2, 25 December 2026 (stage 20: start month moved). Earlier: v0.1, 19 December 2026 (stage 13). Rebuilt only when the store's notice objects change, so an opened list stays open.
import { h } from '../dom.js';
import { labelFor } from '../labels.js';

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

function list(title, items) {
  if (!items.length) return null;
  return h('details', { class: 'what' }, h('summary', {}, `${title} (${items.length})`), h('ul', {}, items.map((t) => h('li', {}, t))));
}

function loadBanner(store, r) {
  const keyText = (k) => (/^(household|you|spouse|display)\./.test(k) && !k.includes('[') ? labelFor(k) : k);
  const counts = [
    `Loaded ${r.loaded}`, `Migrated ${r.migrated.length}`, `Defaulted ${r.defaulted.length}`, `Ignored ${r.ignored.length}`, `Rejected ${r.rejected.length}`,
    ...(r.blank.length ? [`Required fields missing ${r.blank.length}`] : []),
  ].join(' · ');
  return h('div', { class: 'note warn load-note', role: 'status' },
    h('div', { class: 'row between' },
      h('strong', {}, `Settings loaded from ${r.fileName}`),
      h('button', { class: 'btn small', type: 'button', onclick: () => store.dismiss('loadReport') }, 'Dismiss')),
    h('p', {}, r.startMoved ? 'Your saved values were kept, apart from the model start month (see below). ' : 'Your saved values were kept; loading does not change your numbers. ',
      r.newer > 0 ? `${plural(r.newer, 'newer default is', 'newer defaults are')} available. ` : 'No newer defaults are available. ',
      h('button', { class: 'link', type: 'button', onclick: () => store.setScreen('assumptions') }, 'Open the Assumptions screen')),
    ...r.warnings.map((w) => h('p', { class: 'load-warning' }, w)),
    h('p', { class: 'tile-note' }, counts),
    list('Required inputs missing from the file, left blank', r.blank.map(keyText)),
    list('Rejected, with the reason', r.rejected.map((x) => `${keyText(x.key)}: ${x.message}. The default is used.`)),
    list('Migrated', r.migrated),
    list('Defaulted: not in the file, so the current default is used', r.defaulted.map(keyText)),
    list('Ignored', r.ignored));
}

function applied(store, u) {
  const text = (t) => t ?? 'no results (some inputs need attention)';
  return h('div', { class: 'note couple', role: 'status' },
    h('div', { class: 'row between' },
      h('strong', {}, `Applied ${plural(u.count, 'newer default', 'newer defaults')}`),
      h('button', { class: 'btn small', type: 'button', onclick: () => store.dismiss('lastUpdate') }, 'Dismiss')),
    h('p', {}, `Headline before: ${text(u.before)}. Headline after: ${text(u.after)}.`),
    h('p', { class: 'tile-note' }, 'To undo, load the settings file again.'));
}

/** @returns {{key:Function, build:Function}} key(state) changes when the notices must be rebuilt. */
export function buildNotices(store) {
  const ids = new Map(); let n = 0;
  const idOf = (o) => { if (!o) return 0; if (!ids.has(o)) ids.set(o, ++n); return ids.get(o); };
  return {
    key: (st) => [st.loadError, st.loadReport, st.saveNote, st.lastUpdate].map(idOf).join('.'),
    build(st) {
      const out = [];
      if (st.loadError) out.push(h('div', { class: 'note bad', role: 'alert' }, h('div', { class: 'row between' }, h('span', {}, st.loadError), h('button', { class: 'btn small', type: 'button', onclick: () => store.dismiss('loadError') }, 'Dismiss'))));
      if (st.loadReport) out.push(loadBanner(store, st.loadReport));
      if (st.saveNote) {
        out.push(h('div', { class: 'note couple', role: 'status' }, h('div', { class: 'row between' },
          h('span', {}, `Saved ${st.saveNote.fileName}. The file holds personal financial details, including dates of birth. It was made in your browser and nothing was sent anywhere; keep it somewhere private.`),
          h('button', { class: 'btn small', type: 'button', onclick: () => store.dismiss('saveNote') }, 'Dismiss'))));
      }
      if (st.lastUpdate) out.push(applied(store, st.lastUpdate));
      return out;
    },
  };
}
