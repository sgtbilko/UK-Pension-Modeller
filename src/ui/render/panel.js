// src/ui/render/panel.js — the inputs panel: Household, You, Spouse (spec 7.2, 7.2a; stage 9 core fields only).
// Version 0.1, 18 December 2026 (stage 9). The panel is built once; later changes update text and errors in place
// so that typing is never interrupted. Other inputs (outgoings, reserve, DB, equity release, what-if) are stage 11.
import { h } from '../dom.js';
import { gbp, monthName } from '../../output/display.js';
import { config } from '../../config/config.js';

const MONEY = 'money', AGE = 'age';
const PERSON_CARDS = [
  { id: 'position', title: 'Position', fields: [
    ['dob', 'Date of birth', 'date', 'Required.'],
    ['sex', 'Sex', 'sex', 'Required. Used only for survival odds (stage 10).'],
    ['savings.taxable', 'Taxable savings (£)', MONEY], ['savings.cashIsa', 'Cash ISA (£)', MONEY],
    ['savings.sharesIsa', 'Stocks and shares ISA (£)', MONEY], ['dc.pot', 'DC pension pot (£)', MONEY],
    ['isaUsedThisYear', 'ISA allowance used this tax year (£)', MONEY, 'Required. £0 if none.'],
  ] },
  { id: 'work', title: 'Work and contributions', fields: [
    ['work.salary', 'Salary (£ a year)', MONEY], ['work.eeContrib', 'Employee pension contribution (£ a year)', MONEY],
    ['work.erContrib', 'Employer pension contribution (£ a year)', MONEY],
  ] },
  { id: 'retire', title: 'Retirement', fields: [['work.retireAge', 'Retirement age', AGE]] },
];

const money = (v) => (v === undefined ? '–' : gbp(v));
const dateText = (d) => (d ? `${d.d} ${monthName({ y: d.y, m: d.m }).replace(/ \d+$/, '').slice(0, 3)} ${d.y}` : 'date of birth not set');

/** Summary line for a card, read from the store. */
function summary(store, scope, card) {
  const g = (p) => store.get(scope, p);
  if (card === 'position') {
    return `Born ${dateText(g('dob'))} · taxable ${money(g('savings.taxable') ?? 0)}, cash ISA ${money(g('savings.cashIsa') ?? 0)}, shares ISA ${money(g('savings.sharesIsa') ?? 0)}, DC ${money(g('dc.pot') ?? 0)}`;
  }
  if (card === 'work') return `Salary ${money(g('work.salary') ?? 0)} · employee ${money(g('work.eeContrib') ?? 0)} · employer ${money(g('work.erContrib') ?? 0)}`;
  return `Retire at ${g('work.retireAge') ?? config.defaults.person['work.retireAge'].value}`;
}

const errorFor = (st, scope, path) => {
  const e = st.errors.find((x) => x.path === `${scope}.${path}` || (scope === 'household' && x.path === `household.${path}`));
  if (!e) return '';
  const value = e.message === 'is required';
  return value && !st.touched.has(`${scope}.${path}`) ? '' : `${e.message.replace(/^is required$/, 'is required')}`;
};

/** One labelled input. Returns the element and registers an updater for its error text. */
function fieldRow(store, updaters, scope, [path, label, kind, hint]) {
  const id = `f-${scope}-${path.replace(/\./g, '-')}`;
  const cur = store.get(scope, path);
  const commit = (value) => store.set(scope, path, value);
  let input;
  if (kind === 'date') {
    const pad = (n) => String(n).padStart(2, '0');
    input = h('input', { id, type: 'date', value: cur ? `${cur.y}-${pad(cur.m)}-${pad(cur.d)}` : '',
      onchange: (e) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(e.target.value); commit(m ? { y: +m[1], m: +m[2], d: +m[3] } : undefined); } });
  } else if (kind === 'month') {
    const pad = (n) => String(n).padStart(2, '0');
    input = h('input', { id, type: 'month', value: cur ? `${cur.y}-${pad(cur.m)}` : '',
      onchange: (e) => { const m = /^(\d{4})-(\d{2})$/.exec(e.target.value); commit(m ? { y: +m[1], m: +m[2] } : undefined); } });
  } else if (kind === 'sex') {
    input = h('select', { id, onchange: (e) => commit(e.target.value || undefined) },
      h('option', { value: '' }, 'Choose…'), h('option', { value: 'male', ...(cur === 'male' ? { selected: true } : {}) }, 'Male'),
      h('option', { value: 'female', ...(cur === 'female' ? { selected: true } : {}) }, 'Female'));
  } else {
    input = h('input', { id, type: 'number', inputmode: 'decimal', step: kind === AGE ? '1' : 'any', min: '0',
      placeholder: kind === MONEY ? '0' : '', value: cur === undefined ? '' : String(cur),
      onchange: (e) => { const t = e.target.value.trim(); commit(t === '' ? undefined : Number(t)); } });
  }
  const err = h('span', { class: 'err', id: `${id}-err`, role: 'alert' });
  input.setAttribute('aria-describedby', `${id}-err${hint ? ` ${id}-hint` : ''}`);
  const show = () => {
    const v = store.get(scope, path), pad = (n) => String(n).padStart(2, '0');
    if (kind === 'date') return v ? `${v.y}-${pad(v.m)}-${pad(v.d)}` : '';
    if (kind === 'month') return v ? `${v.y}-${pad(v.m)}` : '';
    return v === undefined ? '' : String(v);
  };
  updaters.push((st) => {
    if (document.activeElement !== input) input.value = show(); // keep what is being typed
    const text = errorFor(st, scope, path);
    err.textContent = text; input.toggleAttribute('aria-invalid', !!text);
  });
  return h('div', { class: 'field' }, h('label', { for: id }, label), input,
    hint ? h('span', { class: 'hint', id: `${id}-hint` }, hint) : null, err);
}

function card(store, updaters, key, title, summaryFn, body) {
  const sum = h('span', { class: 'card-sum' });
  const btn = h('button', { class: 'link', type: 'button', 'aria-controls': `body-${key}`, onclick: () => store.toggleOpen(key) });
  const bodyEl = h('div', { class: 'card-body', id: `body-${key}` }, body);
  updaters.push((st) => {
    sum.textContent = summaryFn(); const open = !!st.open[key];
    bodyEl.hidden = !open; btn.textContent = open ? 'Close' : 'Edit'; btn.setAttribute('aria-expanded', String(open));
  });
  return h('div', { class: 'card' }, h('div', { class: 'card-head' }, h('div', { class: 'card-title' }, h('span', { class: 'card-name' }, title), sum), btn), bodyEl);
}

/** @returns {{el: HTMLElement, update: (state:Object)=>void}} */
export function buildPanel(store) {
  const updaters = [];
  const root = h('div', { class: 'panel-body' });
  const hh = (path, label, kind, hint) => fieldRow(store, updaters, 'household', [path, label, kind, hint]);

  const spouseSwitch = h('button', { class: 'switch', type: 'button', role: 'switch', 'aria-label': 'Include spouse',
    onclick: () => store.set('household', 'includeSpouse', !store.get('household', 'includeSpouse')) });
  updaters.push(() => spouseSwitch.setAttribute('aria-checked', String(!!store.get('household', 'includeSpouse'))));

  const household = card(store, updaters, 'household', 'Household',
    () => `Start ${monthName(store.get('household', 'startMonth'))} · house ${money(store.get('household', 'house.value') ?? 0)} · end age ${store.get('household', 'endAge') ?? config.defaults.household.endAge.value} (younger person)`,
    [hh('startMonth', 'Model start month', 'month', 'Defaults to next month.'), hh('house.value', 'House value (£)', MONEY),
      hh('endAge', 'End age (the younger person)', AGE)]);

  const spouseRow = h('div', { class: 'switch-row' }, spouseSwitch,
    h('div', { class: 'card-title' }, h('span', { class: 'card-name' }, 'Include spouse'), h('span', { class: 'card-sum' }, 'Values for the spouse are kept when this is off')));

  const personSection = (id, name) => {
    const sec = h('div', { class: 'section' }, h('h3', { class: 'section-title' }, name));
    for (const c of PERSON_CARDS) {
      sec.append(card(store, updaters, `${id}.${c.id}`, c.title, () => summary(store, id, c.id),
        c.fields.map((f) => fieldRow(store, updaters, id, f))));
    }
    return sec;
  };
  const you = personSection('you', 'You');
  const spouse = personSection('spouse', 'Spouse');
  updaters.push(() => { spouse.hidden = !store.get('household', 'includeSpouse'); });

  const d = config.defaults.household;
  const note = h('p', { class: 'note-small' }, `Everything else uses the defaults until stage 11 (outgoings ${gbp(Object.entries(d).filter(([k]) => /^outgoingsTable\.(40s)\./.test(k)).reduce((s, [, v]) => s + v.value, 0))} a year in your 40s and so on, cash reserve ${gbp(d['reserve.amount'].value)}, drawdown with the lump sum, no equity release).`);
  const actions = h('div', { class: 'row' },
    h('button', { class: 'btn primary', type: 'button', onclick: () => store.run() }, 'Run'),
    h('button', { class: 'btn', type: 'button', onclick: () => store.loadExample() }, 'Load example'),
    h('button', { class: 'btn', type: 'button', onclick: () => store.reset() }, 'Reset'));

  root.append(h('div', { class: 'section' }, h('h3', { class: 'section-title' }, 'Household'), household, spouseRow), you, spouse, note, actions);
  return { el: root, update: (st) => updaters.forEach((u) => u(st)) };
}
