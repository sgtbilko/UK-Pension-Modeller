// src/ui/placement.js — which input field is on which screen (spec 7.2, owner, 20 December 2026). Version 0.3, 29 December 2026 (stage 23: retirement age to Assumptions, pensions to Income). Earlier: v0.2, 22 December 2026 (stage 17: death-of-one-party fields placed). Earlier: v0.1 (stage 15).
// Data, so a test can walk the schema and the page and check that every field is on exactly one screen.
// Paths are as in the input schema (schema/inputs.js). A path ending in '.' stands for every field beneath it.

export const SCREENS = [
  { id: 'about', label: 'About you' },
  { id: 'income', label: 'Income' },
  { id: 'outgoings', label: 'Outgoings' },
  { id: 'savings', label: 'Savings' },
  { id: 'assumptions', label: 'Assumptions' },
  { id: 'results', label: 'Results' },
];
export const screenLabel = (id) => SCREENS.find((s) => s.id === id)?.label ?? id;

export const PLACEMENT = {
  about: {
    household: ['includeSpouse'],
    person: ['dob', 'sex'],
  },
  income: {
    household: [],
    person: ['work.salary', 'work.eeContrib', 'work.erContrib', 'work.bonus', 'work.bonusToPension', 'soFar.income', 'soFar.taxPaid', 'death.serviceMultiple',
      'statePension.amount', 'db.amount', 'db.npa', 'db.startAge', 'db.earlyReductionPct', 'db.revalCap', 'db.increaseCap', 'db.survivorPct', 'dc.pot'],
  },
  outgoings: {
    household: ['outgoingsTable.', 'survivorShare.', 'datedItems', 'datedItems.'],
    person: [],
  },
  savings: {
    household: ['house.value', 'iht.otherAssets'],
    person: ['savings.taxable', 'savings.cashIsa', 'savings.sharesIsa', 'isaUsedThisYear'],
  },
  assumptions: {
    household: ['strategy.drawdown', 'reserve.', 'equityRelease.', 'care.', 'whatIf.', 'rates.', 'startMonth', 'endAge', 'iht.descendants', 'gifts', 'gifts.'],
    person: ['work.retireAge', 'dc.method', 'dc.takeLumpSum', 'dc.annuityType', 'dc.annuityLife', 'death.age', 'iht.widowed', 'iht.lateSpousePct', 'iht.lateSpouseHomePct', 'allowances.', 'minPensionAge'],
  },
  results: { household: [], person: [] },
};

/** UI-only settings in the schema that are not input fields on any screen (the display switch is in the header). */
export const NOT_ON_A_SCREEN = ['display.basis'];

const matches = (list, path) => list.some((p) => (p.endsWith('.') ? path.startsWith(p) : path === p));

/** The screen that holds a field, or null. */
export function screenOf(scope, path) {
  const kind = scope === 'household' ? 'household' : 'person';
  return SCREENS.find((s) => matches(PLACEMENT[s.id][kind], path))?.id ?? null;
}
