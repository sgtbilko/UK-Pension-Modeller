// src/engine/phases/income.js — phase 3 (spec 7.5 step 3; 4.4, 4.7, 4.9, 4.12).
// Version 0.7, 21 December 2026 (stage 16: survivor DB and annuity). Earlier: v0.6 (stage 6).
// Interest on taxable savings stays in the pot.
import { isApril, monthOfTaxYear } from '../../core/clock.js';
import { aprilRef, dbRef } from '../../core/indices.js';
import { CASH_ACCOUNT } from '../../model/accounts.js';
import { addIncome } from '../../model/state.js';
import { dbAnnual } from '../../rules/db.js';
import { statePensionAnnual } from '../../rules/statePension.js';

const EPS = 1e-6;

/** One person's DB and State Pension paid in a month (0 before each starts). Paid whether or not working. */
export function pensionsIn(p, ctx, month) {
  const x = ctx.pensions[p.id];
  return {
    db: month >= x.dbStart ? dbAnnual(p.db, month, x.dbStart, x.revaluation, x.increase, x.dbFactor) / 12 : 0,
    sp: month >= x.spStart ? statePensionAnnual(p.statePension.amount, ctx.index.price, month) / 12 : 0,
  };
}

/** Annuity paid in a month: level, or rising each April with prices from the purchase month (spec 4.14). */
export function annuityIn(p, s, ctx, month) {
  const a = s.status.annuity;
  if (!a) return 0;
  const price = ctx.index.price;
  const up = p.dc.annuityType === 'linked' ? price.at(aprilRef(month, a.refMonth)) / price.at(a.refMonth) : 1;
  return a.amount * up / 12;
}

/** What the survivor receives from the dead partner's DB pension and joint-life annuity in a month. */
export function survivorBenefits(state, ctx, month) {
  const d = ctx.death;
  if (!d || !state.persons[d.person].status.dead) return { db: 0, annuity: 0 };
  const p = ctx.inputs.people.find((q) => q.id === d.person);
  const s = state.persons[p.id];
  return {
    // Paid from the date the deceased's pension started or would have started (owner).
    db: pensionsIn(p, ctx, month).db * p.db.survivorPct,
    annuity: s.status.annuity?.joint ? annuityIn(p, s, ctx, month) * ctx.tables.annuity.jointSurvivorShare : 0,
  };
}

/** Pension income still to come after this month in the same tax year, including any starting later. */
export function pensionsToCome(p, ctx, month, state) {
  const last = Math.min(month + 12 - monthOfTaxYear(month), ctx.horizon.endMonth - 1);
  let total = 0;
  for (let m = month + 1; m <= last; m++) {
    const { db, sp } = pensionsIn(p, ctx, m);
    total += db + sp;
    if (state && p.id === ctx.death?.survivor) total += survivorBenefits(state, ctx, m).db;
  }
  return total;
}

/** Salary, contributions and bonus for one working person. They step up each April with the earnings index. */
function work(p, state, ctx, post) {
  const s = state.persons[p.id];
  const up = ctx.index.earnings.at(aprilRef(state.month, ctx.horizon.startMonth));
  const salary = p.work.salary * up / 12;
  const employee = p.work.eeContrib * up / 12;
  const employer = p.work.erContrib * up / 12;
  const dc = `${p.id}:dc`;

  post('ext:income', CASH_ACCOUNT, salary, 'income.salary', p.id);
  post(CASH_ACCOUNT, dc, employee, 'contrib.employee', p.id);
  post('ext:income', dc, employer, 'contrib.employer', p.id);
  // Net pay: tax on pay less the employee contribution, NI on the full pay (spec 4.4).
  addIncome(s, { nonSavings: Math.max(0, salary - employee), niPay: salary });
  s.ytd.contributions += employee + employer;

  if (isApril(state.month) && p.work.bonus > 0) {
    const bonus = p.work.bonus * up;
    const sacrificed = bonus * p.work.bonusToPension;
    const paid = bonus - sacrificed;
    // Only the sacrifice above the NI-free limit (from April 2029) is charged NI (spec 4.12).
    const cap = ctx.rules(state.taxYear).ni.salarySacrificeNiFreeCap;
    const excess = (total) => (cap === null ? 0 : Math.max(0, total - cap));
    const niOnSacrifice = excess(s.ytd.sacrificed + sacrificed) - excess(s.ytd.sacrificed);
    post('ext:income', CASH_ACCOUNT, paid, 'income.bonus', p.id);
    post('ext:income', dc, sacrificed, 'contrib.sacrifice', p.id);
    addIncome(s, { nonSavings: paid, niPay: paid + niOnSacrifice, oneOff: true });
    s.ytd.sacrificed += sacrificed;
    s.ytd.contributions += sacrificed;
  }

  // Annual allowance: a warning only, once a tax year (spec 4.12).
  const warned = state.household.warnings.some((w) => w.code === 'annualAllowance' && w.person === p.id
    && w.detail.taxYear === state.taxYear);
  if (!warned && s.ytd.contributions > p.allowances.annual + 0.005) {
    state.household.warnings.push({ code: 'annualAllowance', person: p.id, month: state.month,
      detail: { taxYear: state.taxYear, allowance: p.allowances.annual } });
  }
}

/** Pays the survivor's benefits. The annuity share is tax free if the death was before 75. */
function inherited(state, ctx, post) {
  if (!ctx.death) return;
  const { survivor, taxFree } = ctx.death;
  const s = state.persons[survivor];
  const { db, annuity } = survivorBenefits(state, ctx, state.month);
  post('ext:income', CASH_ACCOUNT, db, 'income.db', survivor);
  post('ext:income', CASH_ACCOUNT, annuity, 'income.annuity', survivor);
  const taxable = db + (taxFree ? 0 : annuity);
  addIncome(s, { nonSavings: taxable });
  s.ytd.pensionIncome += taxable;
}

/** DB and State Pension: taxable, no NI (spec 4.2). */
function pensions(p, state, ctx, post) {
  const s = state.persons[p.id];
  const { db, sp } = pensionsIn(p, ctx, state.month);
  if (s.status.dbStarted) s.refs.db = dbRef(state.month, ctx.pensions[p.id].dbStart);
  post('ext:income', CASH_ACCOUNT, db, 'income.db', p.id);
  post('ext:income', CASH_ACCOUNT, sp, 'income.sp', p.id);
  const annuity = annuityIn(p, s, ctx, state.month);
  post('ext:income', CASH_ACCOUNT, annuity, 'income.annuity', p.id);
  addIncome(s, { nonSavings: db + sp + annuity });
  s.ytd.pensionIncome += db + sp + annuity; // kept apart for the first-year estimate
}

export function income(state, ctx) {
  const i = state.month - ctx.horizon.startMonth;
  const postings = [];
  const post = (from, to, amount, type, owner) => {
    if (amount > EPS) postings.push({ from, to, amount, type, owner });
  };
  for (const id of ctx.accounts.byType('taxable')) {
    const amount = state.ledger.balance(id) * ctx.series.cash[i];
    const owner = ctx.accounts.ownerOf(id);
    if (amount > EPS) {
      post('ext:income', id, amount, 'income.interest', owner);
      addIncome(state.persons[owner], { savings: amount });
    }
    // A negative cash rate is a loss, not income.
    post(id, 'ext:growth', -amount, 'growth', owner);
  }
  for (const p of ctx.inputs.people) {
    if (state.persons[p.id].status.dead) continue;
    if (!state.persons[p.id].status.retired) work(p, state, ctx, post);
    pensions(p, state, ctx, post);
  }
  inherited(state, ctx, post);
  return postings;
}
