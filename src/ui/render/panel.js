// src/ui/render/panel.js — the inputs panel: Household, You, Spouse (spec 7.2, 7.2a).
// Version 0.3, 19 December 2026 (stage 13: "Newer default available" badge). Earlier: v0.2 (stage 11, remaining inputs), v0.1 (stage 9, core fields only).
// The panel is built once; later changes update values, hidden state and messages in place so that typing is never
// interrupted. Rates and statutory allowances are on the Assumptions screen (stage 12).
// The outgoings table and dated items are on their own screen (render/outgoings.js).
import { h } from '../dom.js';
import { gbp, monthName } from '../../output/display.js';
import { config } from '../../config/config.js';
import { PERSON_FIELDS, HOUSEHOLD_FIELDS } from '../../schema/inputs.js';

const MONEY = 'money', AGE = 'age', PCT = 'percent', SELECT = 'select', BOOL = 'bool';
const YESNO = [[true, 'Yes'], [false, 'No']];

const defaultOf = (scope, path) => (scope === 'household' ? HOUSEHOLD_FIELDS : PERSON_FIELDS).find((f) => f.path === path)?.default;
/** The value the model will use: what was entered, else the default. */
const effective = (store, scope) => (path) => store.get(scope, path) ?? defaultOf(scope, path);

export const PERSON_CARDS = [
  { id: 'position', title: 'Position', fields: [
    ['dob', 'Date of birth', 'date', 'Required.'],
    ['sex', 'Sex', 'sex', 'Required. Used only for survival odds.'],
    ['savings.taxable', 'Taxable savings (£)', MONEY], ['savings.cashIsa', 'Cash ISA (£)', MONEY],
    ['savings.sharesIsa', 'Stocks and shares ISA (£)', MONEY], ['dc.pot', 'DC pension pot (£)', MONEY],
    ['isaUsedThisYear', 'ISA allowance used this tax year (£)', MONEY, 'Required. £0 if none.'],
  ] },
  { id: 'work', title: 'Work and contributions', fields: [
    ['work.salary', 'Salary (£ a year)', MONEY], ['work.eeContrib', 'Employee pension contribution (£ a year)', MONEY],
    ['work.erContrib', 'Employer pension contribution (£ a year)', MONEY],
    ['work.bonus', 'Annual bonus (£ a year, today\'s money)', MONEY, 'Paid in April and grows with salary growth.'],
    ['work.bonusToPension', 'Share of the bonus sent to pension (%)', PCT, '0% sends all of it to savings.', {
      warn: (e) => (e('work.bonus') > 0 && e('work.bonusToPension') > 0
        ? 'The pension share is treated as salary sacrifice (no income tax, and no NI until 5 April 2029). From 6 April 2029 only the first £2,000 a year of salary sacrifice is free of NI. This depends on your employer offering salary sacrifice.' : ''),
    }],
  ] },
  { id: 'retire', title: 'Retirement choices', fields: [
    ['work.retireAge', 'Retirement age', AGE],
    ['minPensionAge', 'Minimum pension age', AGE],
    ['statePension.amount', 'State Pension (£ a year, today\'s money)', MONEY, 'Enter the amount on your gov.uk State Pension forecast. Blank uses the full new State Pension.'],
    ['dc.method', 'How you take your DC pension', SELECT, null, { options: [['drawdown', 'Drawdown'], ['annuity', 'Annuity']] }],
    ['dc.lumpSumTaken', 'Tax-free cash already taken', BOOL, 'Yes means no lump sum at DC access or at annuity purchase, and every withdrawal is fully taxable.', { options: YESNO }],
    ['dc.takeLumpSum', 'Take the 25% tax-free lump sum', BOOL, null, {
      options: YESNO,
      lock: (e) => (e('dc.lumpSumTaken') ? { value: false, note: 'Not available: tax-free cash was already taken.' }
        : e('dc.method') === 'annuity' ? { value: true, note: 'Always taken with an annuity.' } : null),
    }],
    ['dc.annuityType', 'Annuity type', SELECT, null, {
      options: [['level', 'Level'], ['linked', 'Inflation-linked']],
      lock: (e) => (e('dc.method') === 'annuity' ? null : { value: e('dc.annuityType'), note: 'Only used with an annuity.' }),
    }],
  ] },
  { id: 'db', title: 'Defined benefit pension', fields: [
    ['db.amount', 'DB pension (£ a year, today\'s money)', MONEY, 'As payable at the scheme\'s normal pension age.'],
    ['db.npa', 'Scheme normal pension age', AGE],
    ['db.startAge', 'Age you start taking it', AGE, 'Blank means the scheme normal pension age.', {
      warn: (e, st, scope) => {
        const start = e('db.startAge') ?? e('db.npa'), npa = e('db.npa');
        return start < npa && start >= e('minPensionAge') ? `Starting before the scheme normal pension age of ${npa} reduces the pension by ${gbpPct(e('db.earlyReductionPct'))} for each year early.` : '';
      },
    }],
    ['db.earlyReductionPct', 'Reduction for each year taken early (%)', PCT],
    ['db.revalCap', 'Cap on revaluation before payment (%)', PCT, 'Blank means none (full inflation).'],
    ['db.increaseCap', 'Cap on increases in payment (%)', PCT, 'Blank means none (full inflation).'],
  ] },
  { id: 'soFar', title: 'This tax year so far (optional)', fields: [
    ['soFar.income', 'Taxable income so far this tax year (£)', MONEY, 'From 6 April to the day before the model start. Used only to place this year\'s income in the right tax bands.'],
    ['soFar.taxPaid', 'Income tax paid so far this tax year (£)', MONEY, 'Fill in both or neither. Blank uses an estimate.'],
  ] },
];

const gbpPct = (f) => `${Number((f * 100).toFixed(4))}%`;

export const HOUSEHOLD_CARDS = [
  { id: 'strategy', title: 'Drawdown strategy', fields: [
    ['strategy.drawdown', 'Planned DC withdrawals', SELECT, 'Fill personal allowance takes the tax-free amount from DC each tax year. Savings first makes no planned withdrawals.', {
      options: [['fillPersonalAllowance', 'Fill personal allowance'], ['savingsFirst', 'Savings first']] }],
  ] },
  { id: 'reserve', title: 'Cash reserve', fields: [
    ['reserve.mode', 'Reserve of readily accessible cash', SELECT, 'Taxable savings and cash ISAs together. Kept untouched while other money lasts, with a warning if it is breached.', {
      options: [['amount', 'Fixed amount'], ['months', 'Months of outgoings'], ['off', 'Off']] }],
    ['reserve.amount', 'Fixed amount (£, today\'s money)', MONEY, null, { show: (e) => e('reserve.mode') === 'amount' }],
    ['reserve.months', 'Months of outgoings', 'number', 'Outgoings from the table; one-off dated items are left out.', { show: (e) => e('reserve.mode') === 'months' }],
  ] },
  { id: 'equity', title: 'Equity release', fields: [
    ['equityRelease.enabled', 'Use equity release', BOOL, 'Never before the younger person is 55.', { options: YESNO }],
    ['equityRelease.mode', 'Method', SELECT, null, { options: [['ltm', 'Lifetime mortgage'], ['downsize', 'Downsize'], ['sale', 'Full sale']], show: (e) => e('equityRelease.enabled') }],
    ['equityRelease.trigger', 'Trigger', SELECT, 'Automatic starts when savings and accessible DC pots are used up.', { options: [['auto', 'Automatic'], ['age', 'At an age']], show: (e) => e('equityRelease.enabled') }],
    ['equityRelease.triggerAge', 'Trigger age (younger person)', AGE, null, { show: (e) => e('equityRelease.enabled') && e('equityRelease.trigger') === 'age' }],
    ['equityRelease.downsizePct', 'New home as a share of the current house value (%)', PCT, null, { show: (e) => e('equityRelease.enabled') && e('equityRelease.mode') === 'downsize' }],
    ['equityRelease.movingCosts.fixed', 'Moving costs: fixed part (£, today\'s money)', MONEY, 'Stamp Duty on the new home is added for a downsize.', { show: (e) => e('equityRelease.enabled') && e('equityRelease.mode') !== 'ltm' }],
    ['equityRelease.movingCosts.pct', 'Moving costs: share of the sale price (%)', PCT, null, { show: (e) => e('equityRelease.enabled') && e('equityRelease.mode') !== 'ltm' }],
  ] },
  { id: 'whatif', title: 'What-if settings', fields: [
    ['whatIf.enabled.band', 'Scenario range', BOOL, null, { options: YESNO }],
    ['whatIf.band.pessimistic.growth', 'Pessimistic: change in DC and shares ISA growth (points)', PCT, null, { show: (e) => e('whatIf.enabled.band') }],
    ['whatIf.band.pessimistic.inflation', 'Pessimistic: change in inflation (points)', PCT, null, { show: (e) => e('whatIf.enabled.band') }],
    ['whatIf.band.optimistic.growth', 'Optimistic: change in DC and shares ISA growth (points)', PCT, null, { show: (e) => e('whatIf.enabled.band') }],
    ['whatIf.band.optimistic.inflation', 'Optimistic: change in inflation (points)', PCT, null, { show: (e) => e('whatIf.enabled.band') }],
    ['whatIf.enabled.marketFall', 'Market fall at retirement', BOOL, null, { options: YESNO }],
    ['whatIf.marketFall.fall', 'Size of the fall (%)', PCT, 'Applied to DC pots and stocks and shares ISAs in the retirement month.', { show: (e) => e('whatIf.enabled.marketFall') }],
    ['whatIf.enabled.goalSeek', 'Sustainable spending and earliest retirement', BOOL, null, { options: YESNO }],
    ['whatIf.enabled.survival', 'Survival odds', BOOL, null, { options: YESNO }],
  ] },
];

const money = (v) => (v === undefined || v === null ? '–' : gbp(v));
const dateText = (d) => (d ? `${d.d} ${monthName({ y: d.y, m: d.m }).replace(/ \d+$/, '').slice(0, 3)} ${d.y}` : 'date of birth not set');
const yn = (v) => (v ? 'yes' : 'no');
const pct = (v) => (v === undefined || v === null ? 'none' : gbpPct(v));

/** Summary line for a person card, read from the store. */
function summary(store, scope, card) {
  const e = effective(store, scope);
  const g = (p) => store.get(scope, p);
  if (card === 'position') {
    return `Born ${dateText(g('dob'))} · taxable ${money(g('savings.taxable') ?? 0)}, cash ISA ${money(g('savings.cashIsa') ?? 0)}, shares ISA ${money(g('savings.sharesIsa') ?? 0)}, DC ${money(g('dc.pot') ?? 0)}`;
  }
  if (card === 'work') return `Salary ${money(g('work.salary') ?? 0)} · employee ${money(g('work.eeContrib') ?? 0)} · employer ${money(g('work.erContrib') ?? 0)} · bonus ${money(g('work.bonus') ?? 0)}`;
  if (card === 'retire') {
    const how = e('dc.method') === 'annuity' ? 'annuity' : `drawdown${e('dc.takeLumpSum') && !e('dc.lumpSumTaken') ? ' with lump sum' : ''}`;
    return `Retire at ${e('work.retireAge')} · ${how} · State Pension ${money(e('statePension.amount'))}`;
  }
  if (card === 'db') return e('db.amount') > 0 ? `${money(e('db.amount'))} a year from ${e('db.startAge') ?? e('db.npa')}` : 'None';
  return g('soFar.income') === undefined && g('soFar.taxPaid') === undefined ? 'Not entered (an estimate is used)' : `Income ${money(g('soFar.income'))} · tax paid ${money(g('soFar.taxPaid'))}`;
}

function householdSummary(store, card) {
  const e = effective(store, 'household');
  if (card === 'strategy') return e('strategy.drawdown') === 'savingsFirst' ? 'Savings first' : 'Fill personal allowance';
  if (card === 'reserve') {
    const m = e('reserve.mode');
    return m === 'off' ? 'Off' : m === 'amount' ? `${money(e('reserve.amount'))} in today's money` : `${e('reserve.months')} months of outgoings`;
  }
  if (card === 'equity') {
    if (!e('equityRelease.enabled')) return 'Off';
    const mode = { ltm: 'Lifetime mortgage', downsize: 'Downsize', sale: 'Full sale' }[e('equityRelease.mode')];
    return `${mode} · ${e('equityRelease.trigger') === 'age' ? `at ${e('equityRelease.triggerAge')}` : 'automatic'}`;
  }
  const on = ['band', 'marketFall', 'goalSeek', 'survival'].filter((k) => e(`whatIf.enabled.${k}`)).length;
  return `${on} of 4 on · market fall ${pct(e('whatIf.marketFall.fall'))}`;
}

const errorFor = (st, scope, path) => {
  const e = st.errors.find((x) => x.path === `${scope}.${path}` || (scope === 'household' && x.path === `household.${path}`));
  if (!e) return '';
  return e.message === 'is required' && !st.touched.has(`${scope}.${path}`) ? '' : e.message;
};

const pad = (n) => String(n).padStart(2, '0');
const fromPct = (t) => Number((Number(t) / 100).toFixed(10));
const toPct = (v) => String(Number((v * 100).toFixed(8)));

/** One labelled input. Returns the element and registers an updater for its value, lock, visibility and messages. */
function fieldRow(store, updaters, scope, [path, label, kind, hint, opts = {}]) {
  const id = `f-${scope}-${path.replace(/\./g, '-')}`;
  const eff = effective(store, scope);
  const def = defaultOf(scope, path);
  const commit = (value) => store.set(scope, path, value);
  let input;
  if (kind === 'date') {
    input = h('input', { id, type: 'date', value: store.get(scope, path) ? `${store.get(scope, path).y}-${pad(store.get(scope, path).m)}-${pad(store.get(scope, path).d)}` : '',
      onchange: (e) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(e.target.value); commit(m ? { y: +m[1], m: +m[2], d: +m[3] } : undefined); } });
  } else if (kind === 'month') {
    input = h('input', { id, type: 'month', value: '',
      onchange: (e) => { const m = /^(\d{4})-(\d{2})$/.exec(e.target.value); commit(m ? { y: +m[1], m: +m[2] } : undefined); } });
  } else if (kind === 'sex') {
    input = h('select', { id, onchange: (e) => commit(e.target.value || undefined) },
      h('option', { value: '' }, 'Choose…'), h('option', { value: 'male' }, 'Male'), h('option', { value: 'female' }, 'Female'));
  } else if (kind === SELECT || kind === BOOL) {
    input = h('select', { id, onchange: (e) => commit(kind === BOOL ? e.target.value === 'true' : e.target.value) },
      opts.options.map(([v, text]) => h('option', { value: String(v) }, text)));
  } else {
    const placeholder = def === null || def === undefined ? '' : kind === PCT ? toPct(def) : String(def);
    input = h('input', { id, type: 'number', inputmode: 'decimal', step: kind === AGE ? '1' : 'any', min: opts.signed || kind === PCT ? undefined : '0', placeholder,
      onchange: (e) => { const t = e.target.value.trim(); commit(t === '' ? undefined : kind === PCT ? fromPct(t) : Number(t)); } });
  }
  const err = h('span', { class: 'err', id: `${id}-err`, role: 'alert' });
  const lockNote = h('span', { class: 'hint', id: `${id}-lock` });
  const warn = h('span', { class: 'warn-text', id: `${id}-warn` });
  input.setAttribute('aria-describedby', `${id}-err ${id}-warn${hint ? ` ${id}-hint` : ''}`);
  const newer = h('span', { class: 'badge newer', hidden: true }, 'Newer default available');
  const wrap = h('div', { class: 'field' }, h('div', { class: 'lab' }, h('label', { for: id }, label), newer), input,
    hint ? h('span', { class: 'hint', id: `${id}-hint` }, hint) : null, lockNote, warn, err);

  const show = () => {
    const v = store.get(scope, path);
    if (kind === 'date') return v ? `${v.y}-${pad(v.m)}-${pad(v.d)}` : '';
    if (kind === 'month') return v ? `${v.y}-${pad(v.m)}` : '';
    if (kind === 'sex') return v ?? '';
    if (kind === SELECT || kind === BOOL) return String(v ?? def);
    if (v === undefined || v === null) return '';
    return kind === PCT ? toPct(v) : String(v);
  };
  updaters.push((st) => {
    const lock = opts.lock ? opts.lock(eff) : null;
    wrap.hidden = opts.show ? !opts.show(eff) : false;
    if (lock) { input.value = String(lock.value); input.disabled = true; lockNote.textContent = lock.note; }
    else { if (document.activeElement !== input) input.value = show(); input.disabled = false; lockNote.textContent = ''; }
    const pinned = store.isPinned(scope, path);
    newer.hidden = !pinned;
    newer.title = pinned ? `A newer default is available (${def === null || def === undefined ? 'none' : String(def)}); the saved value is kept. See the Assumptions screen.` : '';
    const text = errorFor(st, scope, path);
    err.textContent = text; input.toggleAttribute('aria-invalid', !!text);
    warn.textContent = !wrap.hidden && opts.warn && !text ? opts.warn(eff, st, scope) : '';
  });
  return wrap;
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
  const hh = (f) => fieldRow(store, updaters, 'household', f);

  const spouseSwitch = h('button', { class: 'switch', type: 'button', role: 'switch', 'aria-label': 'Include spouse',
    onclick: () => store.set('household', 'includeSpouse', !store.get('household', 'includeSpouse')) });
  updaters.push(() => spouseSwitch.setAttribute('aria-checked', String(!!store.get('household', 'includeSpouse'))));

  const household = card(store, updaters, 'household', 'Household',
    () => `Start ${monthName(store.get('household', 'startMonth'))} · house ${money(store.get('household', 'house.value') ?? 0)} · end age ${store.get('household', 'endAge') ?? config.defaults.household.endAge.value} (younger person)`,
    [hh(['startMonth', 'Model start month', 'month', 'Defaults to next month.']), hh(['house.value', 'House value (£)', MONEY]),
      hh(['endAge', 'End age (the younger person)', AGE])]);
  const householdCards = HOUSEHOLD_CARDS.map((c) => card(store, updaters, `household.${c.id}`, c.title, () => householdSummary(store, c.id), c.fields.map(hh)));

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

  // Outgoings live on their own screen; this card opens it.
  const outBtn = h('button', { class: 'link', type: 'button', onclick: () => store.setScreen('outgoings') }, 'Open');
  const outgoings = h('div', { class: 'card' }, h('div', { class: 'card-head' },
    h('div', { class: 'card-title' }, h('span', { class: 'card-name' }, 'Outgoings and dated items'), (() => {
      const s = h('span', { class: 'card-sum' }); updaters.push(() => {
        const n = (store.get('household', 'datedItems') ?? []).length;
        s.textContent = `Age-band table (follows the younger person) · ${n} dated item${n === 1 ? '' : 's'}`;
      }); return s; })()), outBtn));

  const note = h('p', { class: 'note-small' }, 'Growth and inflation rates and the statutory allowances are on the Assumptions screen (header switch).');
  const actions = h('div', { class: 'row' },
    h('button', { class: 'btn primary', type: 'button', onclick: () => store.run() }, 'Run'),
    h('button', { class: 'btn', type: 'button', onclick: () => store.loadExample() }, 'Load example'),
    h('button', { class: 'btn', type: 'button', onclick: () => store.reset() }, 'Reset'));

  root.append(h('div', { class: 'section' }, h('h3', { class: 'section-title' }, 'Household'), household, spouseRow, outgoings, householdCards), you, spouse, note, actions);
  return { el: root, update: (st) => updaters.forEach((u) => u(st)) };
}
