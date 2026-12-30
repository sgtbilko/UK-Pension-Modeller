// src/ui/render/outgoings.js — the Outgoings screen: age-band table and dated spending items (spec 3.1a, 3.1c, 7.2a item 3).
// Version 0.5, 30 December 2026 (stage 24: one section at a time). Earlier: v0.4, 25 December 2026 (stage 20: dated item wording). Earlier: v0.3, 22 December 2026 (stage 17: survivor share column). Earlier: v0.2, 19 December 2026 (stage 13: kept older defaults outlined). Earlier: v0.1 (stage 11). Built once; the table is rebuilt only when the visible columns change and the
// dated list only when items are added or removed, so typing is never interrupted.
import { sectioned } from './sections.js';
import { h } from '../dom.js';
import { gbp } from '../../output/display.js';
import { CATEGORIES, HOUSEHOLD_FIELDS } from '../../schema/inputs.js';

const bandLabel = (b) => b.replace('-', '–');
const pad = (n) => String(n).padStart(2, '0');
const monthValue = (m) => (m ? `${m.y}-${pad(m.m)}` : '');
const parseMonth = (t) => { const m = /^(\d{4})-(\d{2})$/.exec(t); return m ? { y: +m[1], m: +m[2] } : undefined; };

/** @returns {{el: HTMLElement, update: (state:Object)=>void}} */
export function buildOutgoings(store) {
  const root = h('div', { class: 'results' });

  // ---- The age-band table ----
  const tableBox = h('section', { class: 'box' });
  let bandsKey = null, tableUpdate = () => {};
  function buildTable(bands, couple) {
    const cells = []; // { input, dec, cat }
    const shares = []; // { input, cat }
    const totals = [], monthlies = [];
    const head = h('tr', {}, h('th', { scope: 'col', class: 'left' }, 'Category'),
      couple ? h('th', { scope: 'col', class: 'num' }, 'Survivor share %') : null, bands.map((b, i) => h('th', { scope: 'col', class: 'num' },
      h('div', { class: 'colhead' }, h('span', {}, bandLabel(b)),
        i < bands.length - 1 ? h('button', { class: 'link small', type: 'button', title: `Copy the ${bandLabel(b)} values into every column to the right`,
          'aria-label': `Copy the ${bandLabel(b)} column to the right`, onclick: () => store.copyColumnRight(b, CATEGORIES.map((c) => c.id)) }, 'Copy →') : null))));
    const shareCell = (c) => {
      const input = h('input', { type: 'number', inputmode: 'decimal', step: 'any', min: '0', max: '100', 'aria-label': `${c.name}, survivor share %`,
        onchange: (e) => { const t = e.target.value.trim(); store.set('household', `survivorShare.${c.id}`, t === '' ? undefined : Number((Number(t) / 100).toFixed(10))); } });
      shares.push({ input, cat: c.id });
      return h('td', { class: 'num share' }, input);
    };
    const body = CATEGORIES.map((c) => h('tr', {}, h('th', { scope: 'row', class: 'left' }, c.name), couple ? shareCell(c) : null, bands.map((b) => {
      const input = h('input', { type: 'number', inputmode: 'decimal', step: 'any', min: '0', 'aria-label': `${c.name}, ${bandLabel(b)}`,
        onchange: (e) => { const t = e.target.value.trim(); store.set('household', `outgoingsTable.${b}.${c.id}`, t === '' ? undefined : Number(t)); } });
      cells.push({ input, dec: b, cat: c.id });
      return h('td', { class: 'num' }, input);
    })));
    const totalRow = h('tr', { class: 'total' }, h('th', { scope: 'row', class: 'left' }, 'Total a year'), couple ? h('td', { class: 'share' }) : null, bands.map(() => { const td = h('td', { class: 'num' }); totals.push(td); return td; }));
    const monthRow = h('tr', { class: 'monthly' }, h('th', { scope: 'row', class: 'left' }, 'Monthly equivalent'), couple ? h('td', { class: 'share' }) : null, bands.map(() => { const td = h('td', { class: 'num' }); monthlies.push(td); return td; }));
    const wrap = h('div', { class: 'table-wrap', tabindex: '0', role: 'region', 'aria-label': 'Outgoings by age band, scrolls sideways' },
      h('table', { class: 'out' }, h('thead', {}, head), h('tbody', {}, body, totalRow, monthRow)));
    tableUpdate = (st) => {
      for (const { input, dec, cat } of cells) {
        if (document.activeElement !== input) input.value = store.isCellOverridden(dec, cat) ? String(store.cell(dec, cat)) : '';
        input.placeholder = String(store.cell(dec, cat)); // the default shows until a value is entered
        const pinned = store.isPinned('household', `outgoingsTable.${dec}.${cat}`);
        input.classList.toggle('overridden', store.isCellOverridden(dec, cat) && !pinned);
        input.classList.toggle('newer', pinned);
        if (pinned) input.title = 'The saved value is kept. A newer default is available (see the Assumptions screen).'; else input.removeAttribute('title');
        const bad = st.errors.some((e) => e.path === `household.outgoingsTable.${dec}.${cat}`);
        input.toggleAttribute('aria-invalid', bad);
      }
      for (const { input, cat } of shares) {
        const path = `survivorShare.${cat}`, set = store.get('household', path);
        const def = HOUSEHOLD_FIELDS.find((x) => x.path === path).default;
        const pct = (v) => String(Number((v * 100).toFixed(8)));
        if (document.activeElement !== input) input.value = set === undefined ? '' : pct(set);
        input.placeholder = pct(def);
        const pinned = store.isPinned('household', path);
        input.classList.toggle('overridden', set !== undefined && !pinned);
        input.classList.toggle('newer', pinned);
        input.toggleAttribute('aria-invalid', st.errors.some((e) => e.path === `household.${path}`));
      }
      bands.forEach((b, i) => {
        const total = CATEGORIES.reduce((s, c) => s + store.cell(b, c.id), 0);
        totals[i].textContent = gbp(total); monthlies[i].textContent = gbp(total / 12);
      });
    };
    return wrap;
  }

  const resetBtn = h('button', { class: 'btn', type: 'button', onclick: () => store.resetOutgoings() }, 'Reset table to defaults');
  const tableHolder = h('div', {});
  const pinNote = h('p', { class: 'note-small newer-note', hidden: true }, 'Cells outlined in amber keep a value saved with an older default; a newer default is available for them. See the Assumptions screen.');
  const shareNote = h('p', { class: 'note-small' }, 'Survivor share is the part of each line still spent by whoever is left after a death. It is used only by the You die first and Spouse dies first results.');
  tableBox.append(
    h('div', { class: 'row between' }, h('div', {}, h('h2', {}, 'Outgoings by age band'),
      h('p', { class: 'tile-note' }, 'Annual £ in today\'s money. A cell you change is outlined; clear it to go back to its default.')), resetBtn),
    tableHolder,
    pinNote,
    shareNote,
    h('p', { class: 'note-small' }, 'The column follows the age of the younger person, and changes in the month of their 30th, 40th, 50th, 60th, 70th, 75th, 80th, 85th, 90th, 95th and 100th birthdays. Only the columns the younger person reaches are shown; values in hidden columns are kept. Care at home, retirement home and nursing costs are not in this table: they, and the share of each line still spent after a move, are set on Assumptions, Care and moving. Dated items below are added on top. One table serves the whole household.'));

  // ---- Dated spending items ----
  const datedBox = h('section', { class: 'box' });
  const listHolder = h('div', { class: 'items' });
  let itemsKey = null, itemsUpdate = () => {};
  function buildItems(items) {
    const updaters = [];
    const rows = items.map((it, i) => {
      const id = it.id, pre = `item-${id}`;
      const lab = (text, forId, ctrl, extra) => h('div', { class: 'field' }, h('label', { for: forId }, text), ctrl, extra);
      const err = (key) => h('span', { class: 'err', role: 'alert' });
      const name = h('input', { id: `${pre}-name`, type: 'text', onchange: (e) => store.setDatedItem(id, 'name', e.target.value) });
      const type = h('select', { id: `${pre}-type`, onchange: (e) => store.setDatedItem(id, 'type', e.target.value) },
        h('option', { value: 'oneoff' }, 'One-off'), h('option', { value: 'annual' }, 'Annual, spread monthly'));
      const amount = h('input', { id: `${pre}-amount`, type: 'number', inputmode: 'decimal', step: 'any', min: '0',
        onchange: (e) => { const t = e.target.value.trim(); store.setDatedItem(id, 'amount', t === '' ? undefined : Number(t)); } });
      const start = h('input', { id: `${pre}-start`, type: 'month', onchange: (e) => store.setDatedItem(id, 'startMonth', parseMonth(e.target.value)) });
      const end = h('input', { id: `${pre}-end`, type: 'month', onchange: (e) => store.setDatedItem(id, 'endMonth', parseMonth(e.target.value) ?? null) });
      const infl = h('select', { id: `${pre}-infl`, onchange: (e) => store.setDatedItem(id, 'inflationLinked', e.target.value === 'true') },
        h('option', { value: 'true' }, 'Yes, rises with prices'), h('option', { value: 'false' }, 'No, paid as this cash amount'));
      const errs = { name: err(), amount: err(), startMonth: err(), endMonth: err() };
      const endField = lab('End month (included)', `${pre}-end`, end, errs.endMonth);
      const startLabel = h('label', { for: `${pre}-start` }, 'Month');
      const startField = h('div', { class: 'field' }, startLabel, start, errs.startMonth);
      const del = h('button', { class: 'btn small', type: 'button', 'aria-label': `Delete ${it.name}`, onclick: () => store.removeDatedItem(id) }, 'Delete');
      updaters.push((st) => {
        const cur = (st.raw.household.datedItems ?? []).find((x) => x.id === id); if (!cur) return;
        const idx = (st.raw.household.datedItems ?? []).indexOf(cur);
        const set = (el, v) => { if (document.activeElement !== el) el.value = v; };
        set(name, cur.name ?? ''); set(amount, cur.amount === undefined ? '' : String(cur.amount));
        set(start, monthValue(cur.startMonth)); set(end, monthValue(cur.endMonth));
        type.value = cur.type ?? 'oneoff'; infl.value = String(cur.inflationLinked ?? true);
        endField.hidden = cur.type !== 'annual';
        startLabel.textContent = cur.type === 'annual' ? 'Start month' : 'Month';
        for (const [key, el] of Object.entries(errs)) {
          const e = st.errors.find((x) => x.path === `household.datedItems.${idx}.${key}`);
          el.textContent = e ? e.message : '';
        }
        for (const [key, el] of [['name', name], ['amount', amount], ['startMonth', start], ['endMonth', end]]) el.toggleAttribute('aria-invalid', !!errs[key].textContent);
      });
      return h('div', { class: 'item' },
        lab('Name', `${pre}-name`, name, errs.name), lab('Type', `${pre}-type`, type), lab('Amount (£, today\'s money)', `${pre}-amount`, amount, errs.amount),
        startField, endField, lab('Inflation-linked', `${pre}-infl`, infl), h('div', { class: 'field end' }, del));
    });
    itemsUpdate = (st) => updaters.forEach((u) => u(st));
    return rows.length ? rows : [h('p', { class: 'tile-note' }, 'No dated items yet. Examples: a mortgage payment until March 2031, a new car in 2030, or help with a grandchild\'s costs for three years.')];
  }
  datedBox.append(
    h('div', { class: 'row between' }, h('div', {}, h('h2', {}, 'Dated spending items'),
      h('p', { class: 'tile-note' }, 'One-off or time-limited costs for the household, added on top of the table. A move to a retirement home does not change them.'),
      h('p', { class: 'tile-note' }, 'Enter every amount in today\'s money. An inflation-linked item is scaled up with inflation to the month it is paid, as the table above is. An item that is not inflation-linked is paid as exactly the cash amount entered.')),
      h('button', { class: 'btn primary', type: 'button', onclick: () => store.addDatedItem() }, 'Add item')),
    listHolder);

  const view = sectioned(store, 'outgoings', 'Sections of Outgoings', [
    { id: 'table', title: 'Outgoings by age band', el: tableBox }, { id: 'dated', title: 'Dated spending items', el: datedBox }]);
  root.append(h('h2', { class: 'screen-title' }, 'Outgoings'), view.el);

  return {
    el: root,
    update(st) {
      const bands = store.visibleBands();
      const couple = !!store.get('household', 'includeSpouse');
      const tableKey = `${bands.join()}#${couple}`;
      if (tableKey !== bandsKey) { bandsKey = tableKey; tableHolder.replaceChildren(buildTable(bands, couple)); }
      shareNote.hidden = !couple;
      tableUpdate(st);
      pinNote.hidden = ![...st.pins.keys()].some((k) => k.startsWith('household.outgoingsTable.') || k.startsWith('household.survivorShare.'));
      const items = st.raw.household.datedItems ?? [];
      const key = items.map((it) => it.id).join();
      if (key !== itemsKey) { itemsKey = key; listHolder.replaceChildren(...buildItems(items)); }
      itemsUpdate(st);
      view.update(st);
    },
  };
}
