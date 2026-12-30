// src/ui/render/fields.js — the shared field builder for every input screen (spec 7.2, architecture 7).
// Version 0.2, 22 December 2026 (stage 17: death-of-one-party fields). Earlier: v0.1, 21 December 2026 (stage 15; the field definitions and row builder moved here from panel.js, ids, labels, hints
// and warnings unchanged). One field row is built once and updated in place, so typing is never interrupted. The same
// builder gives the "Newer default available" badge, the error and warning lines and the lock notes everywhere.
// Which field is on which screen is data in ../placement.js; the screens pick their definitions from here by path.
import { gbp } from '../../output/display.js';
import { h } from '../dom.js';
import { monthIndex } from '../../core/clock.js';
import { PERSON_FIELDS, HOUSEHOLD_FIELDS, CATEGORIES } from '../../schema/inputs.js';
import { lifeExpectancyAge } from '../../analysis/death.js';

const MONEY = 'money', AGE = 'age', PCT = 'percent', SELECT = 'select', BOOL = 'bool', CHECK = 'check';
const YESNO = [[true, 'Yes'], [false, 'No']];
/** Fields that only matter for a couple are hidden while the spouse switch is off. */
const withSpouse = (eff, store) => !!store.get('household', 'includeSpouse');

/** The ONS life expectancy used when the age at death is blank, or null when it cannot be worked out. */
function onsAge(store, scope) {
  const dob = store.get(scope, 'dob'), sex = store.get(scope, 'sex'), start = store.get('household', 'startMonth');
  return dob && sex && start ? lifeExpectancyAge({ dob, sex }, monthIndex(start.y, start.m)) : null;
}

const defaultOf = (scope, path) => (scope === 'household' ? HOUSEHOLD_FIELDS : PERSON_FIELDS).find((f) => f.path === path)?.default;
/** The value the model will use: what was entered, else the default. */
export const effective = (store, scope) => (path) => store.get(scope, path) ?? defaultOf(scope, path);

export const PERSON_CARDS = [
  { id: 'position', title: 'Position', fields: [
    ['dob', 'Date of birth', 'date', 'Required.'],
    ['sex', 'Sex', 'sex', 'Required. Used only for survival odds.'],
    ['savings.taxable', 'Taxable savings (£)', MONEY], ['savings.cashIsa', 'Cash ISA (£)', MONEY],
    ['savings.sharesIsa', 'Stocks and shares ISA (£)', MONEY], ['dc.pot', 'DC pension pot (£)', MONEY],
    ['isaUsedThisYear', 'ISA allowance used this tax year (£)', MONEY, 'Required. £0 if none.'],
  ] },
  { id: 'work', title: 'Work and contributions', fields: [
    ['work.salary', 'Salary before tax (£ a year, today\'s money)', MONEY, 'Your gross salary; the model works out tax and NI. Rises with salary growth.'], ['work.eeContrib', 'Employee pension contribution (£ a year, today\'s money)', MONEY, 'The full amount taken from your pay before income tax. Rises with salary growth.'],
    ['work.erContrib', 'Employer pension contribution (£ a year, today\'s money)', MONEY, 'Rises with salary growth.'],
    ['work.bonus', 'Annual bonus before tax (£ a year, today\'s money)', MONEY, 'Paid in April and grows with salary growth.'],
    ['work.bonusToPension', 'Share of the bonus sent to pension (%)', PCT, '0% sends all of it to savings.', {
      warn: (e) => (e('work.bonus') > 0 && e('work.bonusToPension') > 0
        ? 'The pension share is treated as salary sacrifice (no income tax, and no NI until 5 April 2029). From 6 April 2029 only the first £2,000 a year of salary sacrifice is free of NI. This depends on your employer offering salary sacrifice.' : ''),
    }],
    ['death.serviceMultiple', 'Death-in-service lump sum (times salary)', 'number', 'Paid to the survivor on a death before retirement, tax free.', { show: withSpouse }],
  ] },
  { id: 'retire', title: 'Retirement choices', fields: [
    ['work.retireAge', 'Retirement age', AGE],
    ['minPensionAge', 'Minimum pension age', AGE],
    ['statePension.amount', 'State Pension before tax (£ a year, today\'s money)', MONEY, 'Enter the amount on your gov.uk State Pension forecast. Blank uses the full new State Pension.'],
    ['dc.method', 'How you take your DC pension', SELECT, null, { options: [['drawdown', 'Drawdown'], ['annuity', 'Annuity']] }],
    ['dc.takeLumpSum', 'Take the 25% tax-free lump sum', BOOL, 'Any of it that does not fit in ISAs is held in taxable savings, earning the cash rate.', {
      options: YESNO,
      lock: (e) => (e('dc.method') === 'annuity' ? { value: true, note: 'Always taken with an annuity.' } : null),
    }],
    ['dc.annuityType', 'Annuity type', SELECT, null, {
      options: [['level', 'Level'], ['linked', 'Inflation-linked']],
      lock: (e) => (e('dc.method') === 'annuity' ? null : { value: e('dc.annuityType'), note: 'Only used with an annuity.' }),
    }],
    ['dc.annuityLife', 'Annuity: single or joint life', SELECT, 'Joint life pays the survivor 50%.', {
      options: [['joint', 'Joint life'], ['single', 'Single life']], show: withSpouse,
      lock: (e) => (e('dc.method') === 'annuity' ? null : { value: e('dc.annuityLife'), note: 'Only used with an annuity.' }),
    }],
    ['death.age', 'Projected age at death', AGE, 'Blank means ONS life expectancy (for a survivor, worked out again from the first death). Used for inheritance tax and the death runs; cash flows in the main results are not changed.', {
      placeholder: (store, scope) => { const a = onsAge(store, scope); return a === null ? '' : `${a} (ONS)`; },
    }],
    ['iht.widowed', 'Widowed from an earlier marriage or civil partnership', CHECK, 'Tick only if a late husband, wife or civil partner from before left part of their inheritance tax allowances unused.'],
    ['iht.lateSpousePct', 'Late spouse\'s unused main allowance (%)', PCT, 'Share of their £325,000 band not used. 100% at most.', { show: (e) => e('iht.widowed') }],
    ['iht.lateSpouseHomePct', 'Late spouse\'s unused home allowance (%)', PCT, 'Share of their £175,000 band not used. 100% at most.', { show: (e) => e('iht.widowed') }],
  ] },
  { id: 'db', title: 'Defined benefit pension', fields: [
    ['db.amount', 'DB pension before tax (£ a year, today\'s money)', MONEY, 'As payable at the scheme\'s normal pension age.'],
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
    ['db.survivorPct', 'DB survivor pension (%)', PCT, 'Share paid to the survivor after a death.', { show: withSpouse }],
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
  { id: 'care', title: 'Care and the move', fields: [
    ['care.enabled', 'Care and the move to a retirement home', BOOL, 'No means no care costs, no move and no house sale.', { options: YESNO }],
    ['care.move', 'Do you move separately or together?', SELECT, 'Separately: each at their own birthday. Together: all on the younger person\'s birthdays; if they die first, the survivor\'s own ages then apply.', {
      options: [['separate', 'Separately'], ['together', 'Together']], show: (e, store) => e('care.enabled') && withSpouse(e, store) }],
    ['care.careAge', 'Age care at home starts', AGE, null, { show: (e) => e('care.enabled') }],
    ['care.moveAge', 'Age you move to a retirement home', AGE, null, { show: (e) => e('care.enabled') }],
    ['care.nursingAge', 'Age nursing care starts', AGE, null, { show: (e) => e('care.enabled') }],
  ] },
  { id: 'careCosts', title: 'Care costs', fields: [
    ['care.homeCare', 'Care at home, one person (£ a year, today\'s money)', MONEY, null, { show: (e) => e('care.enabled') }],
    ['care.homeCareSecond', 'Care at home: extra for a second person (%)', PCT, null, { show: (e, store) => e('care.enabled') && withSpouse(e, store) }],
    ['care.retirementHome', 'Retirement home, one person, care included (£ a year, today\'s money)', MONEY, null, { show: (e) => e('care.enabled') }],
    ['care.retirementHomeSecond', 'Retirement home: extra for a second person (%)', PCT, null, { show: (e, store) => e('care.enabled') && withSpouse(e, store) }],
    ['care.nursing', 'Nursing care, one person, care included (£ a year, today\'s money)', MONEY, null, { show: (e) => e('care.enabled') }],
    ['care.nursingSecond', 'Nursing care: extra for a second person (%)', PCT, null, { show: (e, store) => e('care.enabled') && withSpouse(e, store) }],
    ['care.growth', 'Care cost growth above inflation, a year (%)', PCT, null, { show: (e) => e('care.enabled') }],
  ] },
  { id: 'shares', title: 'Outgoings still spent after a move', fields: [
    ...[['oneMoved', 'One moved, one at home', (e, store) => e('care.enabled') && withSpouse(e, store)],
      ['allMoved', 'Everyone living has moved', (e) => e('care.enabled')]].flatMap(([key, when, show]) =>
      CATEGORIES.map((c) => [`care.${key}.${c.id}`, `${when}: ${c.name} (%)`, PCT, null, { show }])),
  ] },
  { id: 'equity', title: 'Downsize and lifetime mortgage', fields: [
    ['equityRelease.downsize', 'Downsize', BOOL, 'Never before the younger person is 55. A move to a retirement home that comes first cancels it.', { options: YESNO }],
    ['equityRelease.downsizeTrigger', 'Downsize: when', SELECT, 'Automatic is when savings and accessible DC pots are used up.', { options: [['age', 'At an age'], ['auto', 'Automatic']], show: (e) => e('equityRelease.downsize') }],
    ['equityRelease.downsizeAge', 'Downsize age (younger person)', AGE, null, { show: (e) => e('equityRelease.downsize') && e('equityRelease.downsizeTrigger') === 'age' }],
    ['equityRelease.downsizePct', 'New home as a share of the current house value (%)', PCT, null, { show: (e) => e('equityRelease.downsize') }],
    ['equityRelease.lifetimeMortgage', 'Lifetime mortgage', BOOL, 'Drawn only for shortfalls, after any downsize. The limit is fixed when it is taken out.', { options: YESNO }],
    ['equityRelease.ltmTrigger', 'Mortgage: when', SELECT, 'Automatic takes it out at the first draw. A later first draw can mean a larger loan and less left at the end.', { options: [['age', 'At an age'], ['auto', 'Automatic']], show: (e) => e('equityRelease.lifetimeMortgage') }],
    ['equityRelease.ltmAge', 'Mortgage age (younger person)', AGE, null, { show: (e) => e('equityRelease.lifetimeMortgage') && e('equityRelease.ltmTrigger') === 'age' }],
  ] },
  { id: 'sale', title: 'House sale', fields: [
    ['care.saleMonths', 'Months from leaving home to the house sale', 'number', null, { show: (e) => e('care.enabled') }],
    ['care.emptyBills', 'Household bills still paid while the empty house is unsold (%)', PCT, null, { show: (e) => e('care.enabled') }],
  ] },
  { id: 'moving', title: 'Moving costs', fields: [
    ['equityRelease.movingCosts.fixed', 'Moving costs: fixed part (£, today\'s money)', MONEY, 'Also used when the house is sold after a move. Stamp Duty on the new home is added for a downsize.'],
    ['equityRelease.movingCosts.pct', 'Moving costs: share of the sale price (%)', PCT, null],
  ] },
  { id: 'iht', title: 'Inheritance tax', fields: [
    ['iht.descendants', 'Do children or grandchildren inherit?', BOOL, 'Yes gives the extra allowance for a home.', { options: YESNO }],
  ] },
  { id: 'whatif', title: 'What-ifs', fields: [
    ['whatIf.enabled.band', 'Scenario range', BOOL, null, { options: YESNO }],
    ['whatIf.band.pessimistic.growth', 'Pessimistic: change in DC, shares ISA and house growth (points)', PCT, null, { show: (e) => e('whatIf.enabled.band') }],
    ['whatIf.band.pessimistic.inflation', 'Pessimistic: change in inflation (points)', PCT, null, { show: (e) => e('whatIf.enabled.band') }],
    ['whatIf.band.optimistic.growth', 'Optimistic: change in DC, shares ISA and house growth (points)', PCT, null, { show: (e) => e('whatIf.enabled.band') }],
    ['whatIf.band.optimistic.inflation', 'Optimistic: change in inflation (points)', PCT, null, { show: (e) => e('whatIf.enabled.band') }],
    ['whatIf.enabled.marketFall', 'Market fall at retirement', BOOL, null, { options: YESNO }],
    ['whatIf.marketFall.fall', 'Size of the fall (%)', PCT, 'Applied to DC pots and stocks and shares ISAs in the retirement month.', { show: (e) => e('whatIf.enabled.marketFall') }],
    ['whatIf.enabled.goalSeek', 'Sustainable spending and earliest retirement', BOOL, null, { options: YESNO }],
    ['whatIf.enabled.survival', 'Survival odds', BOOL, null, { options: YESNO }],
    ['whatIf.enabled.moveDate', 'Care and the move earlier and later', BOOL, 'Only with care and the move switched on.', { options: YESNO }],
    ['whatIf.move.years', 'Years earlier and later', 'number', 'Moves care at home, the move and nursing care together.', { show: (e) => e('whatIf.enabled.moveDate') }],
    ['whatIf.enabled.sale', 'Late, lower house sale', BOOL, 'Only with care and the move switched on.', { options: YESNO }],
    ['whatIf.sale.months', 'Months from the house emptying to the sale', 'number', null, { show: (e) => e('whatIf.enabled.sale') }],
    ['whatIf.sale.priceShare', 'Sale price as a share of the projected value (%)', PCT, null, { show: (e) => e('whatIf.enabled.sale') }],
    ['whatIf.shortfallMonths', 'Months of shortfall allowed before it counts as failure', 'number',
      'A shortfall lasting longer fails sustainable spending, earliest retirement, the scenario tiles and the two care what-ifs.'],
  ] },
];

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
  } else if (kind === CHECK) {
    input = h('input', { id, type: 'checkbox', onchange: (e) => commit(e.target.checked) });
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
  const wrap = h('div', { class: kind === CHECK ? 'field check' : 'field' }, h('div', { class: 'lab' }, h('label', { for: id }, label), newer), input,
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
  const shownDefault = (v) => {
    if (v === null || v === undefined) return 'none';
    if (kind === PCT) return `${toPct(v)}%`;
    if (kind === MONEY) return gbp(v);
    if (kind === BOOL || kind === CHECK) return v ? 'Yes' : 'No';
    return opts.options?.find(([id]) => id === v)?.[1] ?? String(v);
  };
  updaters.push((st) => {
    const lock = opts.lock ? opts.lock(eff) : null;
    wrap.hidden = opts.show ? !opts.show(eff, store) : false;
    if (opts.placeholder) input.placeholder = opts.placeholder(store, scope);
    if (lock) { input.value = String(lock.value); input.disabled = true; lockNote.textContent = lock.note; }
    else { if (kind === CHECK) input.checked = !!(store.get(scope, path) ?? def); else if (document.activeElement !== input) input.value = show(); input.disabled = false; lockNote.textContent = ''; }
    const pinned = store.isPinned(scope, path);
    newer.hidden = !pinned;
    newer.title = pinned ? `A newer default is available (${shownDefault(def)}); the saved value is kept. See the Assumptions screen.` : '';
    const text = errorFor(st, scope, path);
    err.textContent = text; input.toggleAttribute('aria-invalid', !!text);
    warn.textContent = !wrap.hidden && opts.warn && !text ? opts.warn(eff, st, scope) : '';
  });
  return wrap;
}


const PERSON_LIST = PERSON_CARDS.flatMap((c) => c.fields);
const HOUSEHOLD_EXTRA = [
  ['startMonth', 'Model start month', 'month', 'Defaults to next month.'],
  ['endAge', 'End age (the younger person)', AGE],
  ['house.value', 'House value (£)', MONEY],
  ['iht.otherAssets', 'Other assets (£, today\'s money)', MONEY, 'Property, possessions or investments not entered above. Used only for inheritance tax.'],
];
const HOUSEHOLD_LIST = [...HOUSEHOLD_EXTRA, ...HOUSEHOLD_CARDS.flatMap((c) => c.fields)];
/** Field definitions by path: [path, label, kind, hint, options]. */
export const PERSON_DEFS = Object.fromEntries(PERSON_LIST.map((f) => [f[0], f]));
export const HOUSEHOLD_DEFS = Object.fromEntries(HOUSEHOLD_LIST.map((f) => [f[0], f]));

const spouseOn = (store) => !!store.get('household', 'includeSpouse');

/** One household field row. */
export const householdField = (store, updaters, path) => fieldRow(store, updaters, 'household', HOUSEHOLD_DEFS[path]);

/**
 * A section of per-person fields with You and Spouse side by side, one row per field (spec 7.2).
 * The Spouse column is shown only while the switch is on; its values are kept when it is off.
 */
export function personGrid(store, updaters, paths) {
  const grid = h('div', { class: 'pgrid' });
  const youHead = h('h3', { class: 'pcol' }, 'You'), spouseHead = h('h3', { class: 'pcol', 'data-spouse': '' }, 'Spouse');
  grid.append(youHead, spouseHead);
  const spouseCells = [];
  for (const path of paths) {
    const def = PERSON_DEFS[path];
    if (!def) throw new Error(`No field definition for ${path}`);
    const you = fieldRow(store, updaters, 'you', def), spouse = fieldRow(store, updaters, 'spouse', def);
    spouse.setAttribute('data-spouse', ''); spouseCells.push(spouse);
    grid.append(you, spouse);
  }
  updaters.push(() => {
    const on = spouseOn(store);
    grid.classList.toggle('one', !on);
    spouseHead.hidden = !on;
    if (!on) spouseCells.forEach((c) => { c.hidden = true; }); // when on, each field keeps its own visibility
    youHead.hidden = !on; // a single person needs no column heading
  });
  return grid;
}

/** A titled box holding the given children. */
export const box = (title, ...kids) => h('section', { class: 'box' }, h('h2', {}, title), ...kids);

/** The rows of one group of household fields (a card id in HOUSEHOLD_CARDS: strategy, reserve, equity, whatif). */
export function householdGroup(store, updaters, cardId) {
  const card = HOUSEHOLD_CARDS.find((c) => c.id === cardId);
  return card.fields.map((f) => fieldRow(store, updaters, 'household', f));
}
