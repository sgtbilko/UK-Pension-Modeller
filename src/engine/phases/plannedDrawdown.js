// src/engine/phases/plannedDrawdown.js — phase 4 (spec 4.5a, 7.5 step 4).
// Version 0.2, 14 December 2026 (stage 5: DB and State Pension still to come this tax year).
// Version 0.3, 21 December 2026 (stage 16): own pots of the living only; an inherited pot is drawn for shortfalls.
import { CASH_ACCOUNT } from '../../model/accounts.js';
import { addIncome } from '../../model/state.js';
import { earlierPay } from '../../rules/earlierPay.js';
import { grossForTaxable, splitWithdrawal, taxFreeLeft } from '../../rules/dc.js';
import { DRAWDOWN_STRATEGIES } from '../../strategy/drawdown.js';
import { pensionsToCome } from './income.js';

export function plannedDrawdown(state, ctx) {
  const strategy = DRAWDOWN_STRATEGIES[ctx.inputs.household.strategy.drawdown];
  const allowance = ctx.rules(state.taxYear).incomeTax.personalAllowance;
  const postings = [];
  for (const p of ctx.inputs.people) {
    const s = state.persons[p.id];
    const from = `${p.id}:dc`;
    const pot = state.ledger.balance(from);
    if (s.status.dead || !s.status.dcAccessed || p.dc.method !== 'drawdown' || pot <= 1e-6) continue;
    const target = strategy({ allowance, month: state.month, startMonth: ctx.horizon.startMonth,
      nonSavingsToDate: s.ytd.nonSavingsIncome, soFar: p.soFar, pay: earlierPay(p, ctx.horizon.startMonth), later: pensionsToCome(p, ctx, state.month, state) });
    const left = taxFreeLeft(p, s.lifetime.lumpSumUsed);
    const gross = Math.min(pot, grossForTaxable(target, left));
    if (gross <= 1e-6) continue;
    const { taxFree, taxable } = splitWithdrawal(gross, left);
    s.lifetime.lumpSumUsed += taxFree;
    addIncome(s, { nonSavings: taxable });
    postings.push({ from, to: CASH_ACCOUNT, amount: gross, type: 'dc.planned', owner: p.id });
  }
  return postings;
}
