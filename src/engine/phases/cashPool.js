// src/engine/phases/cashPool.js — phase 6 (spec 7.5 step 6; 3.1a, 3.1c, 4.1, 4.10, 4.16).
// Version 0.8, 20 December 2026 (stage 14: outgoings posted per category for the monthly CSV). Earlier: v0.7 (stage 7: surplus routed across both people, spec 4.13 rule 4).
import { CASH_ACCOUNT } from '../../model/accounts.js';
import { addIncome } from '../../model/state.js';
import { dcAccessMonth, splitWithdrawal, taxFreeLeft } from '../../rules/dc.js';
import { fund, reserveAmount, reserveCash } from '../../strategy/funding.js';
import { routeHousehold } from '../../strategy/routing.js';
import { doRelease, facilityRoomNow, MIN_RELEASE_AGE, saleAgeReached, saleStillPossible, youngestYears } from '../release.js';
import { extraTax } from './tax.js';

const EPS = 1e-6;       // smallest amount posted
const HALF_P = 0.005;   // below this a shortfall or balance counts as nothing for the markers

/** Outgoings table column for an age in years: decades to 69, then five-year bands (spec 3.1a). */
export function decadeKey(years) {
  if (years < 20) return '20s';
  if (years >= 100) return '100+';
  if (years < 70) return `${Math.floor(years / 10) * 10}s`;
  const from = Math.floor(years / 5) * 5;
  return `${from}-${from + 4}`;
}

/** This month's household outgoings in actual money. A full sale does not change them (owner, stage 6). */
export function monthOutgoings(state, ctx) {
  const { household: h, people } = ctx.inputs;
  const m = state.month;
  const price = ctx.index.price.at(m);
  const column = h.outgoingsTable[decadeKey(youngestYears(people, m))];
  const byCategory = Object.fromEntries(Object.entries(column).map(([k, v]) => [k, v / 12 * price]));
  const table = Object.values(column).reduce((a, b) => a + b, 0) / 12 * price;
  const dated = [];
  for (const it of h.datedItems) {
    const due = it.type === 'oneoff' ? m === it.startMonth : m >= it.startMonth && m <= it.endMonth;
    if (!due) continue;
    const amount = it.amount / (it.type === 'annual' ? 12 : 1) * (it.inflationLinked ? price : 1);
    dated.push({ id: it.id, type: it.type, amount });
  }
  const total = dated.reduce((s, d) => s + d.amount, table);
  // Regular spending: what a months-of-outgoings reserve is measured on. One-off items are left out (owner).
  const regular = dated.reduce((s, d) => (d.type === 'oneoff' ? s - d.amount : s), total);
  return { table, byCategory, dated, total, regular };
}

/** Cash gap and funds exhausted (spec 4.1), tested in a month with an unmet amount. */
function setMarkers(state, ctx, balances) {
  const { household: h, people } = ctx.inputs;
  const m = state.month;
  const er = h.equityRelease;
  const age = youngestYears(people, m);
  // Release is locked until the younger person is 55 (and until a set trigger age).
  const ageLocked = age < MIN_RELEASE_AGE || (er.trigger === 'age' && age < er.triggerAge);
  const open = er.enabled && h.house.value > 0 && !state.household.downsized && !state.household.sold;
  // A facility at its limit is no further release; a downsize or sale waits only for the age or a shortfall.
  const releasePossible = open && (er.mode === 'ltm' ? ageLocked || facilityRoomNow(state, ctx) > HALF_P : true);
  const houseLocked = releasePossible && ageLocked;
  const dcLocked = people.some((p) => balances[`${p.id}:dc`] > HALF_P && m < dcAccessMonth(p));
  const potsEmpty = ctx.accounts.ids.filter((id) => !id.startsWith('household:')).every((id) => balances[id] <= HALF_P);

  const markers = state.household.markers;
  if (dcLocked || houseLocked) markers.cashGap ??= m;
  if (potsEmpty && !releasePossible) markers.fundsExhausted ??= m;
}

export function cashPool(state, ctx) {
  const m = state.month;
  const price = ctx.index.price.at(m);
  const out = monthOutgoings(state, ctx);
  const er = ctx.inputs.household.equityRelease;
  let balances = state.ledger.balances();
  const postings = [];
  const post = (from, to, amount, type, owner, ref) => {
    if (amount > EPS) postings.push({ from, to, amount, type, owner, ...(ref ? { ref } : {}) });
  };

  let net = (balances[CASH_ACCOUNT] ?? 0) - out.total;
  for (const [cat, amount] of Object.entries(out.byCategory)) post(CASH_ACCOUNT, 'ext:spend', amount, 'spend.outgoings', 'household', cat);
  for (const d of out.dated) post(CASH_ACCOUNT, 'ext:spend', d.amount, 'spend.dated', 'household', d.id);

  const reserve = reserveAmount(ctx.inputs.household.reserve, out.regular, price);
  const person = (id) => ctx.inputs.people.find((p) => p.id === ctx.accounts.ownerOf(id));
  const parts = (id, gross) => splitWithdrawal(gross, taxFreeLeft(person(id), state.persons[person(id).id].lifetime.lumpSumUsed));
  const oneOffCost = out.total - out.regular;

  /** Funds a shortfall of `need` in tier order. Changes nothing, so it can also be a dry run. */
  const runFund = (need) => {
    const request = {
      balances, accounts: ctx.accounts, reserve, facilityRoom: facilityRoomNow(state, ctx),
      eligible: (id, tier) => tier <= 3 || (tier === 4 && state.persons[person(id).id].status.dcAccessed),
    };
    // The part of a DC draw that pays for a one-off cost is not scaled up in the first-year estimate
    // (spec 4.2): it is the taxable income above what would be drawn without the one-off items.
    const without = {};
    if (oneOffCost > EPS) {
      const base = fund({ ...request, need: Math.max(0, need - oneOffCost),
        taxOn: (id, gross) => extraTax(state, ctx, person(id), parts(id, gross).taxable) });
      for (const d of base.draws) {
        if (ctx.accounts.typeOf(d.from) === 'dc') without[d.from] = parts(d.from, d.amount).taxable;
      }
    }
    const oneOffPart = (id, taxable) => (oneOffCost > EPS ? Math.max(0, taxable - (without[id] ?? 0)) : 0);
    const res = fund({
      ...request, need,
      taxOn: (id, gross) => {
        const { taxable } = parts(id, gross);
        return extraTax(state, ctx, person(id), taxable, oneOffPart(id, taxable));
      },
    });
    return { res, oneOffPart };
  };

  // Automatic downsize or full sale: when everything else cannot meet the shortfall (so the reserve is spent
  // too, spec 4.16), the sale happens this month and its proceeds join the cash pool (spec 4.10).
  if (net < -EPS && er.trigger === 'auto' && saleStillPossible(state, ctx) && saleAgeReached(state, ctx)
    && runFund(-net).res.unmet > EPS) {
    const sale = doRelease(state, ctx);
    postings.push(...sale.postings);
    net += sale.released;
  }

  if (net < -EPS) {
    const { res, oneOffPart } = runFund(-net);
    for (const d of res.draws) {
      if (ctx.accounts.typeOf(d.from) === 'ltm') {
        post(d.from, CASH_ACCOUNT, d.amount, 'ltm.draw', 'household');
        const facility = (state.household.facility ??= { open: true, principal: 0, balance: 0 });
        facility.principal += d.amount;
        continue;
      }
      post(d.from, CASH_ACCOUNT, d.amount, 'fund.withdraw', d.owner);
      if (ctx.accounts.typeOf(d.from) !== 'dc') continue;
      const s = state.persons[d.owner];
      const { taxFree, taxable } = parts(d.from, d.amount);
      const oneOff = oneOffPart(d.from, taxable); // before the allowance used is updated
      s.lifetime.lumpSumUsed += taxFree;
      addIncome(s, { nonSavings: taxable - oneOff });
      addIncome(s, { nonSavings: oneOff, oneOff: true });
      s.ytd.taxCharged += d.tax;
      post(CASH_ACCOUNT, 'ext:tax', d.tax, 'tax.income', d.owner);
    }
    balances = res.balances;
    if (res.unmet > EPS) {
      // Treated as not spent (spec 4.1): the spend above is the planned amount, this is the part not met.
      post('ext:unfunded', CASH_ACCOUNT, res.unmet, 'unfunded', 'household');
      state.household.unfunded.nominal += res.unmet;
      state.household.unfunded.real += res.unmet / price;
      if (res.unmet > HALF_P) setMarkers(state, ctx, balances);
    }
  } else if (net > EPS) {
    const split = routeHousehold(net, ctx.inputs.people, (id) => state.persons[id].ytd);
    for (const [id, parts] of Object.entries(split)) {
      for (const [type, amount] of Object.entries(parts)) {
        post(CASH_ACCOUNT, `${id}:${type}`, amount, 'route.surplus', id);
        balances[`${id}:${type}`] += amount;
      }
    }
  }

  // Breach: tested every month, after funding and routing (spec 4.16).
  if (reserve > 0 && reserveCash(balances, ctx.accounts) < reserve - HALF_P) {
    state.household.markers.reserveBreach ??= m;
    state.household.reserveBreachMonths += 1;
  }
  return postings;
}
