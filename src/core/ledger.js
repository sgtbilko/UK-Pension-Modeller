// src/core/ledger.js — posting ledger (spec 6; architecture 3.4).
// Version 0.7, 21 December 2026 (stage 16: death posting types). Earlier: v0.6, 20 December 2026 (stage 14: month totals by posting ref, withdrawals by account). Earlier: v0.5 (stage 9: month withdrawals by pot type). Earlier: v0.4 (stage 7: month totals by owner). Earlier: 'growth' and tax totals are net (stage 3).
// The only code that changes balances. Balances are derived from postings.

/** Stable posting types: extend only by adding. */
export const POSTING_TYPES = new Set([
  'income.salary', 'income.bonus', 'income.db', 'income.sp', 'income.annuity', 'income.interest',
  'contrib.employee', 'contrib.employer', 'contrib.sacrifice', 'tax.income', 'tax.ni', 'tax.trueup',
  'spend.outgoings', 'spend.dated', 'spend.residential', 'spend.care', 'ltm.repay', 'route.surplus', 'fund.withdraw',
  'dc.planned', 'dc.lumpSum', 'dc.annuityPurchase', 'isa.topup', 'growth', 'ltm.draw', 'ltm.interest',
  'property.release', 'property.costs', 'unfunded', 'death.transfer', 'death.inService',
]);

export const isExternal = (id) => id.startsWith('ext:');

const TOL = 1e-6;

/**
 * @param {{mode?: 'detail'|'summary', liabilities?: string[]}} opts
 *   liabilities: internal accounts allowed below zero (for example household:ltm, held as a negative balance)
 */
export function createLedger({ mode = 'detail', liabilities = [] } = {}) {
  const bal = new Map();
  const ext = new Map();
  const liab = new Set(liabilities);
  const postings = [];
  const totals = {};
  let month = null, monthTotals = {}, ownerTotals = {}, withdrawn = {}, refTotals = {}, withdrawnByAccount = {}, openTotal = 0, inflow = 0, outflow = 0;

  const internalTotal = () => { let s = 0; for (const v of bal.values()) s += v; return s; };
  const add = (map, id, v) => map.set(id, (map.get(id) ?? 0) + v);

  function check(p) {
    const bad = (why) => { throw new Error(`Ledger: bad posting in month ${month} (${why}): ${JSON.stringify(p)}`); };
    if (!(Number.isFinite(p.amount) && p.amount > 0)) bad('amount must be > 0');
    if (typeof p.from !== 'string' || typeof p.to !== 'string' || p.from === p.to) bad('accounts');
    if (!POSTING_TYPES.has(p.type)) bad('unknown type');
    if (!p.owner) bad('owner');
    if (isExternal(p.from) && isExternal(p.to)) bad('external to external');
  }

  return {
    mode,
    /** Opening balances (not postings; spec 10: opening balances equal the inputs). */
    open(balances) {
      for (const [id, v] of Object.entries(balances)) {
        if (isExternal(id)) throw new Error(`Ledger: cannot open external account ${id}`);
        bal.set(id, v);
      }
    },
    balance: (id) => (isExternal(id) ? ext.get(id) ?? 0 : bal.get(id) ?? 0),
    balances: () => Object.fromEntries(bal),
    externals: () => Object.fromEntries(ext),
    beginMonth(m) { month = m; monthTotals = {}; ownerTotals = {}; withdrawn = {}; refTotals = {}; withdrawnByAccount = {}; openTotal = internalTotal(); inflow = outflow = 0; },
    /** @param {Array<{month:number, from:string, to:string, amount:number, type:string, owner:string, ref?:string}>} list */
    apply(list) {
      for (const p of list) {
        check(p);
        add(isExternal(p.from) ? ext : bal, p.from, -p.amount);
        add(isExternal(p.to) ? ext : bal, p.to, p.amount);
        if (isExternal(p.from)) inflow += p.amount;
        if (isExternal(p.to)) outflow += p.amount;
        const reversed = (p.type === 'growth' && isExternal(p.to)) || (p.type.startsWith('tax.') && isExternal(p.from));
        const signed = reversed ? -p.amount : p.amount;
        totals[p.type] = (totals[p.type] ?? 0) + signed;
        monthTotals[p.type] = (monthTotals[p.type] ?? 0) + signed;
        if (p.type === 'fund.withdraw') { const pot = p.from.split(':')[1]; withdrawn[pot] = (withdrawn[pot] ?? 0) + p.amount; }
        if (p.ref) { const r = (refTotals[p.type] ??= {}); r[p.ref] = (r[p.ref] ?? 0) + signed; }
        if (p.type === 'fund.withdraw') withdrawnByAccount[p.from] = (withdrawnByAccount[p.from] ?? 0) + p.amount;
        const by = (ownerTotals[p.owner] ??= {});
        by[p.type] = (by[p.type] ?? 0) + signed;
        if (mode === 'detail') postings.push({ ...p, month });
      }
    },
    /** Reconciliation and no-negative checks. Throws (a bug) naming the month and account. */
    endMonth() {
      const change = internalTotal() - openTotal;
      if (Math.abs(change - (inflow - outflow)) > TOL * Math.max(1, Math.abs(change))) {
        throw new Error(`Ledger: month ${month} does not reconcile (change ${change}, net flows ${inflow - outflow})`);
      }
      for (const [id, v] of bal) {
        if (v < -TOL && !liab.has(id)) throw new Error(`Ledger: ${id} below zero (${v}) in month ${month}`);
      }
    },
    monthTotals: () => ({ ...monthTotals }),
    /** This month's totals by owner (`you`, `spouse`, `household`); they add up to `monthTotals`. */
    monthTotalsByOwner: () => structuredClone(ownerTotals),
    /** This month's 'fund.withdraw' totals by pot type (taxable, cashIsa, sharesIsa, dc): a split of that one flow, not extra money. */
    monthWithdrawnByPot: () => ({ ...withdrawn }),
    /** This month's totals by posting type and ref (outgoings category, dated item id): a split of those flows, not extra money. */
    monthRefTotals: () => structuredClone(refTotals),
    /** This month's 'fund.withdraw' totals by source account (for example you:dc). */
    monthWithdrawnByAccount: () => ({ ...withdrawnByAccount }),
    totals: () => ({ ...totals }),
    postings: () => (mode === 'detail' ? postings : null),
  };
}
