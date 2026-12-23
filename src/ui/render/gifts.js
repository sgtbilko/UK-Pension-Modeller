// src/ui/render/gifts.js — the list of gifts on Assumptions (spec 4.18). Version 0.1, 22 December 2026 (stage 18).
// Rows are rebuilt only when gifts are added or removed, or the spouse switch changes, so typing is never interrupted.
import { h } from '../dom.js';

const pad = (n) => String(n).padStart(2, '0');

/** @returns {{el: HTMLElement, update: (state:Object)=>void}} */
export function buildGifts(store) {
  const holder = h('div', { class: 'items' });
  let key = null, rowsUpdate = () => {};
  function build(gifts, couple) {
    const updaters = [];
    const rows = gifts.map((g) => {
      const pre = `gift-field-${g.id}`;
      const field = (text, id, ctrl, extra) => h('div', { class: 'field' }, h('label', { for: id }, text), ctrl, extra);
      const giver = h('select', { id: `${pre}-giver`, onchange: (e) => store.setGift(g.id, 'giver', e.target.value) },
        h('option', { value: 'you' }, 'You'), h('option', { value: 'spouse' }, 'Spouse'));
      const month = h('input', { id: `${pre}-month`, type: 'month',
        onchange: (e) => { const m = /^(\d{4})-(\d{2})$/.exec(e.target.value); store.setGift(g.id, 'month', m ? { y: +m[1], m: +m[2] } : undefined); } });
      const amount = h('input', { id: `${pre}-amount`, type: 'number', inputmode: 'decimal', step: 'any', min: '0',
        onchange: (e) => { const t = e.target.value.trim(); store.setGift(g.id, 'amount', t === '' ? undefined : Number(t)); } });
      const errs = { month: h('span', { class: 'err', role: 'alert' }), amount: h('span', { class: 'err', role: 'alert' }) };
      const future = h('p', { class: 'warn-text gift-future', role: 'status' });
      const amountField = field('Amount (£)', `${pre}-amount`, amount, errs.amount);
      const giverField = field('Given by', `${pre}-giver`, giver);
      giverField.hidden = !couple;
      updaters.push((st) => {
        const list = st.raw.household.gifts ?? [], i = list.findIndex((x) => x.id === g.id), cur = list[i];
        if (!cur) return;
        giver.value = cur.giver ?? 'you';
        if (document.activeElement !== month) month.value = cur.month ? `${cur.month.y}-${pad(cur.month.m)}` : '';
        if (document.activeElement !== amount) amount.value = cur.amount === undefined ? '' : String(cur.amount);
        const start = st.raw.household.startMonth;
        const later = !!cur.month && cur.month.y * 12 + cur.month.m >= start.y * 12 + start.m;
        future.textContent = later ? 'This gift is in the future. Also add it as a dated item on Outgoings, or the money stays in the estate and the tax is overstated.' : '';
        future.hidden = !later;
        amountField.querySelector('label').textContent = later ? 'Amount (£, today\'s money)' : 'Amount (£, pounds given)';
        for (const [k, el] of [['month', month], ['amount', amount]]) {
          const e = st.errors.find((x) => x.path === `household.gifts.${i}.${k}`);
          errs[k].textContent = e ? e.message : ''; el.toggleAttribute('aria-invalid', !!e);
        }
      });
      return h('div', { class: 'item' }, giverField, field('Month given', `${pre}-month`, month, errs.month),
        amountField,
        h('div', { class: 'field end' }, h('button', { class: 'btn small', type: 'button', 'aria-label': 'Delete gift', onclick: () => store.removeGift(g.id) }, 'Delete')), future);
    });
    rowsUpdate = (st) => updaters.forEach((u) => u(st));
    return rows.length ? rows : [h('p', { class: 'tile-note' }, 'No gifts entered.')];
  }
  const el = h('div', { class: 'gifts' },
    h('div', { class: 'row between' }, h('div', {}, h('h3', {}, 'Gifts'),
      h('p', { class: 'tile-note' }, 'A gift counts only if death is within 7 years of it. Enter the part left after exemptions such as the £3,000 a year. A past gift: the pounds you gave. A future gift: today\'s money, and also add it as a dated item on Outgoings, or it stays in the estate.')),
      h('button', { class: 'btn', type: 'button', 'data-add-gift': '', onclick: () => store.addGift() }, 'Add gift')),
    holder);
  return {
    el,
    update(st) {
      const gifts = st.raw.household.gifts ?? [], couple = !!store.get('household', 'includeSpouse');
      const next = `${gifts.map((g) => g.id).join()}#${couple}`;
      if (next !== key) { key = next; holder.replaceChildren(...build(gifts, couple)); }
      rowsUpdate(st);
    },
  };
}
