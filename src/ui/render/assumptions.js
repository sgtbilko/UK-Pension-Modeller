// src/ui/render/assumptions.js — the Assumptions screen (spec 3.2, 5.2, 7.2a item 4).
// Version 0.7, 29 December 2026 (stage 23: eight sections chosen from a list, one shown at a time). Earlier: v0.6, 22 December 2026 (stage 18: inheritance tax inputs). Earlier: v0.5 (stage 17: annuity life and the Death of one party section). Earlier: v0.4, 22 December 2026 (after-inflation figure under each rate). Earlier: v0.3, 21 December 2026 (stage 15: widened to the sections of spec 7.2, choices first; the moved fields keep their controls). Earlier: v0.2, 19 December 2026 (stage 13: Newer default available, per item and Update all with preview). Earlier: v0.1 (stage 12). Built once; later changes update values, badges and messages in place
// so that typing is never interrupted. Rows come from the input schema: the default, its source, as-of date and
// default version id are read from the field, never copied here.
// Owner decisions (19 Dec 2026): lists only the assumptions with no field elsewhere (the seven rates and the four
// statutory allowances per person); a value the user has set counts as Overridden even when equal to the default,
// until Reset. "Newer default available" (stage 13) is the status of a field kept at an older default after loading a file;
// the box at the top lists every such field, from any screen, with Update all (preview, then confirm).
import { h } from '../dom.js';
import { PERSON_FIELDS, HOUSEHOLD_FIELDS } from '../../schema/inputs.js';
import { gbp } from '../../output/display.js';
import { labelFor, formatValue } from '../labels.js';
import { personGrid, householdField, householdGroup } from './fields.js';
import { buildGifts } from './gifts.js';
import { sectionList } from './sections.js';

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
  ['allowances.isa', 'Annual ISA allowance (£)', 'money', 'Stays fixed in cash terms: it does not rise with inflation.'],
  ['allowances.cashIsa', 'Cash ISA limit (£)', 'money', 'Part of the annual allowance, not on top of it.'],
  ['allowances.lumpSum', 'Lump sum allowance (£)', 'money', 'Tax-free cash limit over a lifetime.'],
  ['allowances.annual', 'Pension annual allowance (£)', 'money', 'Going over it gives a warning only; the taper is not modelled.'],
];

const fieldOf = (scope, path) => (scope === 'household' ? HOUSEHOLD_FIELDS : PERSON_FIELDS).find((f) => f.path === path);
const monthYear = (iso) => { const [y, m] = String(iso).split('-'); return ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][+m] + ' ' + y; };
/** A rate after inflation: (1 + rate) / (1 + inflation) − 1. */
export const afterInflation = (rate, inflation) => (1 + rate) / (1 + inflation) - 1;
const pct1 = (v) => `${v < -0.0005 ? '−' : ''}${Math.abs(v * 100).toFixed(1)}%`;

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
    const pinned = store.isPinned(scope, path);
    if (document.activeElement !== input) input.value = kind === 'pct' ? toPct(store.get(scope, path) ?? f.default) : String(store.get(scope, path) ?? f.default);
    badge.textContent = pinned ? 'Newer default available' : over ? 'Overridden' : 'Default';
    badge.className = `badge ${pinned ? 'newer' : over ? 'over' : 'def'}`;
    reset.disabled = !over;
    reset.title = pinned ? `Use the newer default, ${shown(kind, f.default)}` : over ? `Default is ${shown(kind, f.default)}` : 'Already the default';
    const e = st.errors.find((x) => x.path === `${scope}.${path}`);
    err.textContent = e ? e.message : ''; input.toggleAttribute('aria-invalid', !!e);
  });
  return h('div', { class: 'acell' }, input, badge, reset, err);
}

const monthYearShort = (iso) => (iso ? monthYear(iso) : '');

/** The table of fields kept at an older default: item, saved value, newer default and source, with an optional per-row button. */
function newerTable(store, rows, withButtons) {
  return h('div', { class: 'table-wrap', tabindex: '0', role: 'region', 'aria-label': 'Fields with a newer default available' },
    h('table', { class: 'out assump' },
      h('thead', {}, h('tr', {}, h('th', { scope: 'col', class: 'left' }, 'Item'), h('th', { scope: 'col', class: 'left' }, 'Your saved value'), h('th', { scope: 'col', class: 'left' }, 'Newer default'), h('th', { scope: 'col', class: 'left' }, 'Source or basis'), withButtons ? h('th', { scope: 'col', class: 'left' }, h('span', { class: 'sr' }, 'Action')) : null)),
      h('tbody', {}, rows.map((r) => h('tr', {},
        h('th', { scope: 'row', class: 'left' }, labelFor(r.key)),
        h('td', {}, formatValue(r.field, r.saved)), h('td', {}, formatValue(r.field, r.current)),
        h('td', { class: 'src' }, h('div', {}, r.source), h('div', { class: 'tile-note' }, `As of ${monthYearShort(r.asOf)}`)),
        withButtons ? h('td', {}, h('button', { class: 'btn small', type: 'button', 'aria-label': `Use the newer default for ${labelFor(r.key)}`, onclick: () => store.applyNewerDefaults([r.key]) }, 'Use newer default')) : null)))));
}

/** The box listing every field with a newer default available, from any screen (spec 7.6). Rebuilt only when its content changes. */
function buildNewerBox(store) {
  const box = h('section', { class: 'box newer-box', hidden: true });
  let sig = null;
  return {
    el: box,
    update(st) {
      const rows = store.newerDefaults(), pv = st.updatePreview;
      box.hidden = rows.length === 0;
      const next = `${rows.map((r) => `${r.key}=${JSON.stringify(r.saved)}`).join('|')}#${pv ? JSON.stringify([pv.before, pv.after]) : ''}`;
      if (next === sig) return; sig = next;
      if (!rows.length) { box.replaceChildren(); return; }
      const head = h('div', { class: 'row between' },
        h('div', {}, h('h2', {}, `Newer defaults available (${rows.length})`),
          h('p', { class: 'tile-note' }, 'These were not overridden when the file was saved, and their default has since changed. Your saved values are kept until you choose to update. A value you have overridden is never touched.')),
        pv ? null : h('button', { class: 'btn primary', type: 'button', onclick: () => store.previewUpdate() }, 'Update all to current defaults…'));
      const text = (t) => t ?? 'no results (some inputs need attention)';
      const preview = pv ? h('div', { class: 'preview', role: 'region', 'aria-label': 'Preview of updating all newer defaults' },
        h('h3', {}, 'Preview: update all'),
        h('p', {}, h('strong', {}, 'Headline now: '), text(pv.before)),
        h('p', {}, h('strong', {}, 'Headline after updating: '), text(pv.after)),
        h('div', { class: 'row' },
          h('button', { class: 'btn primary', type: 'button', onclick: () => store.applyNewerDefaults() }, `Apply all ${rows.length} changes`),
          h('button', { class: 'btn', type: 'button', onclick: () => store.cancelPreview() }, 'Cancel'))) : null;
      box.replaceChildren(head, newerTable(store, rows, !pv), preview ?? '');
    },
  };
}

/** @returns {{el: HTMLElement, update: (state:Object)=>void}} */
export function buildAssumptions(store) {
  const updaters = [];
  const root = h('div', { class: 'results' });
  const newerBox = buildNewerBox(store);

  const srcCell = (f, note) => h('td', { class: 'src' }, h('div', {}, f.source), h('div', { class: 'tile-note' }, `As of ${monthYear(f.asOf)}${note ? ` · ${note}` : ''}`));

  const hhRows = HOUSEHOLD_ASSUMPTIONS.map((a) => {
    const f = fieldOf('household', a[0]);
    const value = cell(store, updaters, 'household', a);
    if (a[0] !== 'rates.inflation') {
      // What the rate is worth once prices are taken out (owner, 22 December 2026).
      const real = h('span', { class: 'real', id: `a-household-${a[0].replace(/\./g, '-')}-real` });
      value.append(real);
      const input = value.querySelector('input');
      input.setAttribute('aria-describedby', `${input.getAttribute('aria-describedby')} ${real.id}`);
      updaters.push(() => {
        const rate = store.get('household', a[0]) ?? f.default;
        const inflation = store.get('household', 'rates.inflation') ?? fieldOf('household', 'rates.inflation').default;
        const v = afterInflation(rate, inflation);
        real.textContent = Number.isFinite(v) && inflation > -1 ? `After inflation: ${pct1(v)} a year` : '';
      });
    }
    return h('tr', {}, h('th', { scope: 'row', class: 'left' }, a[1]), h('td', {}, value), srcCell(f, a[3]));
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

  const section = (title, ...kids) => h('section', { class: 'box' }, h('h2', {}, title), ...kids);
  const sub = (text) => h('h3', { class: 'sub-head' }, text);
  const note = (text) => h('p', { class: 'tile-note' }, text);
  const group = (id) => householdGroup(store, updaters, id);
  const gifts = buildGifts(store);
  updaters.push((st) => gifts.update(st));
  /** [id, title, box] in the order of the list (owner, 29 December 2026). */
  const sections = [
    ['retirement', 'Retirement model',
      note('When each person retires, how pensions are taken, and the period the model covers.'),
      personGrid(store, updaters, ['work.retireAge', 'dc.method', 'dc.takeLumpSum', 'dc.annuityType', 'dc.annuityLife', 'minPensionAge']),
      ...group('strategy'), householdField(store, updaters, 'startMonth'), householdField(store, updaters, 'endAge')],
    ['reserve', 'Cash reserve', ...group('reserve')],
    ['care', 'Care and moving',
      note('Care at home and the move to a retirement home. Money is in today\'s money. Retirement home and nursing costs include care.'),
      sub('Care and the move'), ...group('care'),
      sub('Care costs'), ...group('careCosts'),
      sub('Outgoings still spent after a move'),
      note('The share of each line of the outgoings table still spent after a move. The survivor share still applies after a death.'),
      ...group('shares')],
    ['house', 'House',
      note('Downsizing, a lifetime mortgage and the sale of the house. The house is sold only after a move, so only with care and the move switched on. The house value is on Savings.'),
      sub('Downsize and lifetime mortgage'), ...group('equity'),
      sub('House sale after a move'), ...group('sale'),
      sub('Moving costs'), ...group('moving')],
    ['death', 'Death and inheritance',
      note('Inheritance tax is worked out on the death of the last survivor, at these ages (or the model end date if earlier). With a spouse, the results also show a run for each of you dying first.'),
      personGrid(store, updaters, ['death.age', 'iht.widowed', 'iht.lateSpousePct', 'iht.lateSpouseHomePct']),
      ...group('iht'), gifts.el],
    ['whatif', 'What-ifs', ...group('whatif')],
    ['rates', 'Rates and allowances',
      sub('Rates'), note('Enter each rate including inflation. The figure under it is what is left after inflation, before any tax.'),
      h('div', { class: 'table-wrap', tabindex: '0', role: 'region', 'aria-label': 'Rates' }, hhTable),
      sub('Allowances'), note('There is one value for each person. The allowances stay fixed in cash terms: they do not rise with inflation. Spouse values are kept while the spouse switch is off.'),
      h('div', { class: 'table-wrap', tabindex: '0', role: 'region', 'aria-label': 'Allowances' }, personTable)],
  ].map(([id, title, ...kids]) => ({ id, title, el: section(title, ...kids) }));
  const list = sectionList('Sections of Assumptions', sections.map((x) => [x.id, x.title]), (id) => store.setSection(id));
  root.append(
    newerBox.el,
    h('p', { class: 'tile-note' }, 'Rates, allowances and the other settings start on their defaults: change one and the results update, and clearing a box puts the default back. A rate or allowance you set counts as Overridden until you press Reset, even if it matches the default.'),
    h('div', { class: 'with-side' }, list.el, h('div', { class: 'results' }, sections.map((x) => x.el))));
  return {
    el: root,
    update(st) {
      updaters.forEach((u) => u(st));
      newerBox.update(st);
      for (const x of sections) x.el.hidden = x.id !== st.section;
      list.update(st.section, new Set(sections.filter((x) => x.el.querySelector('[aria-invalid]')).map((x) => x.id)));
    },
  };
}
