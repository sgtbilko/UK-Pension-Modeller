// src/ui/render/assumptions.js — the Assumptions screen (spec 3.2, 5.2, 7.2a item 4).
// Version 0.1, 19 December 2026 (stage 12). Built once; later changes update values, badges and messages in place
// so that typing is never interrupted. Rows come from the input schema: the default, its source, as-of date and
// default version id are read from the field, never copied here.
// Owner decisions (19 Dec 2026): lists only the assumptions with no field elsewhere (the seven rates and the four
// statutory allowances per person); a value the user has set counts as Overridden even when equal to the default,
// until Reset. The status "Newer default available" needs a saved file and comes in stage 13.
import { h } from '../dom.js';
import { PERSON_FIELDS, HOUSEHOLD_FIELDS } from '../../schema/inputs.js';
import { gbp } from '../../output/display.js';

const fromPct = (t) => Number((Number(t) / 100).toFixed(10));
const toPct = (v) => String(Number((v * 100).toFixed(8)));

/** Household assumptions: [path, label, kind, note]. kind 'pct' is typed as a percentage, 'money' as pounds. */
export const HOUSEHOLD_ASSUMPTIONS = [
  ['rates.inflation', 'Inflation (long run)', 'pct', 'Moves prices, the State Pension, DB increases and every threshold after 2030/31.'],
  ['rates.salaryGrowth', 'Salary growth', 'pct', 'Salary, contributions and the bonus rise with it.'],
  ['rates.cash', 'Cash interest rate', 'pct', 'Taxable savings and cash ISAs.'],
  ['rates.sharesIsa', 'Stocks and shares ISA growth', 'pct', 'Nominal, net of charges.'],
  ['rates.pension', 'Pension investment growth', 'pct', 'Nominal, net of charges.'],
  ['rates.house', 'House price growth', 'pct', null],
  ['rates.ltm', 'Lifetime mortgage interest rate', 'pct', 'Fixed rate, rolled up.'],
];

/** Per-person assumptions (one value for each person). */
export const PERSON_ASSUMPTIONS = [
  ['allowances.isa', 'Annual ISA allowance (£)', 'money', 'Held flat in cash terms to April 2031, then rises with inflation.'],
  ['allowances.cashIsa', 'Cash ISA limit (£)', 'money', 'Part of the annual allowance, not on top of it.'],
  ['allowances.lumpSum', 'Lump sum allowance (£)', 'money', 'Tax-free cash limit over a lifetime.'],
  ['allowances.annual', 'Pension annual allowance (£)', 'money', 'Going over it gives a warning only; the taper is not modelled.'],
];

const fieldOf = (scope, path) => (scope === 'household' ? HOUSEHOLD_FIELDS : PERSON_FIELDS).find((f) => f.path === path);
const monthYear = (iso) => { const [y, m] = String(iso).split('-'); return ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][+m] + ' ' + y; };
const shown = (kind, v) => (kind === 'pct' ? `${toPct(v)}%` : gbp(v));

/** One editable cell: input, status badge and Reset button. Returns the element and registers an updater. */
function cell(store, updaters, scope, [path, label, kind]) {
  const f = fieldOf(scope, path);
  const id = `a-${scope}-${path.replace(/\./g, '-')}`;
  const input = h('input', { id, type: 'number', inputmode: 'decimal', step: 'any', min: kind === 'money' ? '0' : undefined, 'aria-label': `${label}, ${scope === 'household' ? 'household' : scope === 'you' ? 'You' : 'Spouse'}`,
    onchange: (e) => {
      const t = e.target.value.trim();
      store.set(scope, path, t === '' ? undefined : kind === 'pct' ? fromPct(t) : Number(t));
    } });
  const badge = h('span', { class: 'badge' });
  const err = h('span', { class: 'err', role: 'alert' });
  const reset = h('button', { class: 'btn small', type: 'button', 'aria-label': `Reset ${label} to its default`, onclick: () => store.set(scope, path, undefined) }, 'Reset');
  input.setAttribute('aria-describedby', `${id}-err`); err.id = `${id}-err`;
  updaters.push((st) => {
    const over = store.get(scope, path) !== undefined;
    if (document.activeElement !== input) input.value = kind === 'pct' ? toPct(store.get(scope, path) ?? f.default) : String(store.get(scope, path) ?? f.default);
    badge.textContent = over ? 'Overridden' : 'Default';
    badge.className = `badge ${over ? 'over' : 'def'}`;
    reset.disabled = !over;
    reset.title = over ? `Default is ${shown(kind, f.default)}` : 'Already the default';
    const e = st.errors.find((x) => x.path === `${scope}.${path}`);
    err.textContent = e ? e.message : ''; input.toggleAttribute('aria-invalid', !!e);
  });
  return h('div', { class: 'acell' }, input, badge, reset, err);
}

/** @returns {{el: HTMLElement, update: (state:Object)=>void}} */
export function buildAssumptions(store) {
  const updaters = [];
  const root = h('div', { class: 'results' });

  const srcCell = (f, note) => h('td', { class: 'src' }, h('div', {}, f.source), h('div', { class: 'tile-note' }, `As of ${monthYear(f.asOf)}${note ? ` · ${note}` : ''}`));

  const hhRows = HOUSEHOLD_ASSUMPTIONS.map((a) => {
    const f = fieldOf('household', a[0]);
    return h('tr', {}, h('th', { scope: 'row', class: 'left' }, a[1]), h('td', {}, cell(store, updaters, 'household', a)), srcCell(f, a[3]));
  });
  const hhTable = h('table', { class: 'out assump' },
    h('thead', {}, h('tr', {}, h('th', { scope: 'col', class: 'left' }, 'Assumption'), h('th', { scope: 'col', class: 'left' }, 'Value (%)'), h('th', { scope: 'col', class: 'left' }, 'Source or basis'))),
    h('tbody', {}, hhRows));

  const spouseHead = h('th', { scope: 'col', class: 'left' }, 'Spouse');
  const personRows = PERSON_ASSUMPTIONS.map((a) => {
    const f = fieldOf('you', a[0]);
    const spouseTd = h('td', {}, cell(store, updaters, 'spouse', a));
    spouseTd.setAttribute('data-spouse', '');
    return h('tr', {}, h('th', { scope: 'row', class: 'left' }, a[1]), h('td', {}, cell(store, updaters, 'you', a)), spouseTd, srcCell(f, a[3]));
  });
  const personTable = h('table', { class: 'out assump' },
    h('thead', {}, h('tr', {}, h('th', { scope: 'col', class: 'left' }, 'Assumption'), h('th', { scope: 'col', class: 'left' }, 'You'), spouseHead, h('th', { scope: 'col', class: 'left' }, 'Source or basis'))),
    h('tbody', {}, personRows));
  updaters.push(() => {
    const on = !!store.get('household', 'includeSpouse');
    spouseHead.hidden = !on;
    personTable.querySelectorAll('[data-spouse]').forEach((td) => { td.hidden = !on; });
  });

  root.append(
    h('section', { class: 'box' },
      h('h2', {}, 'Assumptions'),
      h('p', { class: 'tile-note' }, 'These values start on their defaults. Change one and the results update; Reset puts the default back. A value you set counts as Overridden until you reset it, even if it matches the default. Clearing a box also puts the default back. The inputs panel holds the other assumptions (State Pension, retirement ages, DB pension, drawdown strategy, cash reserve, equity release and what-if settings), and the Outgoings screen holds the outgoings table.')),
    h('section', { class: 'box' }, h('h2', {}, 'Household'), h('div', { class: 'table-wrap', tabindex: '0', role: 'region', 'aria-label': 'Household assumptions' }, hhTable)),
    h('section', { class: 'box' }, h('h2', {}, 'Each person'),
      h('p', { class: 'tile-note' }, 'The allowances are one value for each person, held flat in cash terms to April 2031 and then rising with inflation. Spouse values are kept while the spouse switch is off.'),
      h('div', { class: 'table-wrap', tabindex: '0', role: 'region', 'aria-label': 'Per-person assumptions' }, personTable)));
  return { el: root, update: (st) => updaters.forEach((u) => u(st)) };
}
