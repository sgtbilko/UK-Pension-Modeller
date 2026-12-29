// src/ui/placement.js — which input field is on which screen (spec 7.2, owner, 20 December 2026). Version 0.2, 22 December 2026 (stage 17: death-of-one-party fields placed). Earlier: v0.1 (stage 15).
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
    person: ['dob', 'sex', 'work.retireAge'],
  },
  income: {
    household: [],
    person: ['work.salary', 'work.eeContrib', 'work.erContrib', 'work.bonus', 'work.bonusToPension', 'soFar.income', 'soFar.taxPaid', 'death.serviceMultiple'],
  },
  outgoings: {
    household: ['outgoingsTable.', 'survivorShare.', 'datedItems', 'datedItems.'],
    person: [],
  },
  savings: {
    household: ['house.value', 'iht.otherAssets'],
    person: ['savings.taxable', 'savings.cashIsa', 'savings.sharesIsa', 'isaUsedThisYear', 'dc.pot',
      'db.amount', 'db.npa', 'db.startAge', 'db.earlyReductionPct', 'db.revalCap', 'db.increaseCap', 'db.survivorPct'],
  },
  assumptions: {
    household: ['strategy.drawdown', 'reserve.', 'equityRelease.', 'whatIf.', 'rates.', 'startMonth', 'endAge', 'iht.descendants', 'gifts', 'gifts.'],
    person: ['dc.method', 'dc.takeLumpSum', 'dc.annuityType', 'dc.annuityLife', 'death.age', 'iht.widowed', 'iht.lateSpousePct', 'iht.lateSpouseHomePct', 'statePension.amount', 'allowances.', 'minPensionAge'],
  },
  results: { household: [], person: [] },
};

/** UI-only settings in the schema that are not input fields on any screen (the display switch is in the header). */
// The home and care settings get their section in stage 22.
export const NOT_ON_A_SCREEN = ['display.basis', 'care.'];

const matches = (list, path) => list.some((p) => (p.endsWith('.') ? path.startsWith(p) : path === p));

/** The screen that holds a field, or null. */
export function screenOf(scope, path) {
  const kind = scope === 'household' ? 'household' : 'person';
  return SCREENS.find((s) => matches(PLACEMENT[s.id][kind], path))?.id ?? null;
}
