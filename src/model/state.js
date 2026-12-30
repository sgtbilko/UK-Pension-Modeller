// src/model/state.js — initial state from resolved inputs (architecture 3.5).
// Version 0.8, 20 December 2026 (stage 14: pending refs and withdrawals by account). Earlier: v0.7 (stage 9: pending withdrawals by pot). Earlier: v0.6 (stage 7: pending flows by owner). Earlier: pension income to date (stage 5).
import { accountId, CASH_ACCOUNT } from './accounts.js';
import { taxYearLabel } from '../core/clock.js';

const emptyYtd = () => ({
  nonSavingsIncome: 0, savingsIncome: 0, taxableTotal: 0, taxCharged: 0,
  isaUsed: 0, cashIsaUsed: 0, contributions: 0, sacrificed: 0,
});

/** This month's figures that the tax phase needs beyond the year to date. */
const emptyMonth = () => ({ niPay: 0 });

/**
 * Records a person's taxable income for the month (the money itself moves by posting).
 * @param {Object} person state.persons[id]
 * @param {{nonSavings?:number, savings?:number, niPay?:number}} income
 */
function addIncome(person, { nonSavings = 0, savings = 0, niPay = 0 }) {
  const y = person.ytd;
  y.nonSavingsIncome += nonSavings;
  y.savingsIncome += savings;
  y.taxableTotal += nonSavings + savings;
  person.now.niPay += niPay;
}

/**
 * @param {Object} inputs resolved inputs
 * @returns {{state:Object, opening:Object<string, number>}} opening balances equal the inputs (spec 10)
 */
export function initialState(inputs) {
  const start = inputs.household.startMonth;
  const opening = {};
  const persons = {};
  for (const p of inputs.people) {
    opening[accountId(p.id, 'taxable')] = p.savings.taxable;
    opening[accountId(p.id, 'cashIsa')] = p.savings.cashIsa;
    opening[accountId(p.id, 'sharesIsa')] = p.savings.sharesIsa;
    opening[accountId(p.id, 'dc')] = p.dc.pot;
    const ytd = emptyYtd();
    // Allowance used before the start (spec 3.1). The cash limit equals the total allowance,
    // so the one figure counts against both (spec 3.1, "one total figure is enough").
    ytd.isaUsed = p.isaUsedThisYear;
    ytd.cashIsaUsed = p.isaUsedThisYear;
    persons[p.id] = {
      ytd,
      now: emptyMonth(),
      lifetime: { lumpSumUsed: 0 },
      status: { retired: false, dcAccessed: false, dbStarted: false, spStarted: false, niStopped: false, moved: false, annuity: null },
      refs: { db: null, sp: start },
    };
  }
  opening[accountId('household', 'house')] = inputs.household.house.value;
  opening[accountId('household', 'ltm')] = 0;
  opening[CASH_ACCOUNT] = 0;
  const state = {
    month: start,
    taxYear: taxYearLabel(start),
    persons,
    household: {
      facility: null, downsized: false, sold: false, emptySince: null,
      markers: { cashGap: null, fundsExhausted: null, reserveBreach: null, longShortfall: null },
      shortRun: 0, // consecutive months with an unmet amount, up to this one
      events: { downsize: null, downsizeCancelled: null, mortgage: null, firstDraw: null, emptied: null, sale: null }, // what happened to the house (spec 4.20)
      reserveBreachMonths: 0,
      unfunded: { nominal: 0, real: 0 },
      warnings: [],
    },
    ledger: null,
    rows: [],
    pendingFlows: {},
    pendingByOwner: {},
    pendingWithdrawn: {},
    pendingRefs: {},
    pendingWithdrawnByAccount: {},
  };
  return { state, opening };
}

export { emptyYtd, emptyMonth, addIncome };
