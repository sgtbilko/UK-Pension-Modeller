// src/engine/phases/cashPool.js — phase 6 (spec 7.5 step 6; 3.1a, 3.1c, 4.1, 4.10, 4.16).
// Version 0.10, 28 December 2026 (stage 21: care costs, move shares, downsize and sale markers). Earlier: v0.9, 21 December 2026 (stage 16: survivor outgoings and inherited pot). Earlier: v0.8, 20 December 2026 (stage 14: outgoings posted per category for the monthly CSV). Earlier: v0.7 (stage 7: surplus routed across both people, spec 4.13 rule 4).
import { CASH_ACCOUNT } from '../../model/accounts.js';
import { addIncome } from '../../model/state.js';
import { dcAccessMonth, splitWithdrawal, taxFreeLeft } from '../../rules/dc.js';
import { fund, reserveAmount, reserveCash } from '../../strategy/funding.js';
import { routeHousehold } from '../../strategy/routing.js';
import { doDownsize, downsizeAgeReached, downsizePending, facilityRoomNow, MIN_RELEASE_AGE, openFacility, youngestYears, openDueMortgage } from '../release.js';
import { atHome, careCosts, houseEmpty, moveShare } from '../care.js';
import { extraTax } from './tax.js';
import { holderOf, living } from '../death.js';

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

/**
 * This month's household outgoings in actual money: the table (by age, scaled after a death and after moves),
 * the household bills of an empty house awaiting sale, dated items, and care costs (spec 4.20).
 */
export function monthOutgoings(state, ctx) {
  const { household: h, people } = ctx.inputs;
  const m = state.month;
  const price = ctx.index.price.at(m);
  // After a death the column follows the survivor's age and each line is scaled (spec 4.17).
  const alive = living(state, people);
  const column = h.outgoingsTable[decadeKey(youngestYears(alive, m))];
  const survivor = (k) => (alive.length < people.length ? h.survivorShare[k] : 1);
  const empty = ctx.care && houseEmpty(state, ctx) ? h.care.emptyBills : 0;
  const share = (k) => survivor(k) * (moveShare(state, ctx, k) + (k === 'bills' ? empty : 0));
  const byCategory = Object.fromEntries(Object.entries(column).map(([k, v]) => [k, v * share(k) / 12 * price]));
  const table = Object.values(byCategory).reduce((a, v) => a + v, 0);
  const dated = [];
  for (const it of h.datedItems) {
    const due = it.type === 'oneoff' ? m === it.startMonth : m >= it.startMonth && m <= it.endMonth;
    if (!due) continue;
    const amount = it.amount / (it.type === 'annual' ? 12 : 1) * (it.inflationLinked ? price : 1);
    dated.push({ id: it.id, type: it.type, amount });
  }
  const care = careCosts(state, ctx);
  const spent = dated.reduce((s, d) => s + d.amount, table);
  const total = Object.values(care).reduce((s, v) => s + v, spent);
  // What a months-of-outgoings reserve is measured on: no one-off items and no care costs (owner).
  const regular = dated.reduce((s, d) => (d.type === 'oneoff' ? s - d.amount : s), spent);
  return { table, byCategory, dated, care, total, regular };
}

/** Will the house be sold in this run, and would that release anything? */
function salePlanned(state, ctx, houseValue) {
  if (!ctx.care || state.household.sold || houseValue <= 0) return false;
  const { care, equityRelease: er } = ctx.inputs.household;
  const home = atHome(state, ctx);
  const empties = home.length ? Math.max(...home.map((p) => ctx.care[p.id].move)) : state.household.emptySince;
  const net = houseValue * (ctx.overlays.salePrice ?? 1) * (1 - er.movingCosts.pct) - er.movingCosts.fixed * ctx.index.price.at(state.month)
    + Math.min(0, state.ledger.balance('household:ltm'));
  return empties + care.saleMonths < ctx.horizon.endMonth && net > HALF_P;
}

/** Cash gap and funds exhausted (spec 4.1, 4.20), tested in a month with an unmet amount. */
function setMarkers(state, ctx, balances) {
  const { household: h, people } = ctx.inputs;
  const m = state.month;
  const er = h.equityRelease;
  const age = youngestYears(living(state, people), m);
  const houseValue = balances['household:house'];
  // Still to come: locked until the younger person is 55 (and until a set trigger age).
  const locked = (trigger, at) => age < MIN_RELEASE_AGE || (trigger === 'age' && age < at);
  const pending = downsizePending(state, ctx);
  const downsizeLocked = pending && locked(er.downsizeTrigger, er.downsizeAge);
  const mortgageLocked = er.lifetimeMortgage && houseValue > 0 && !state.household.sold && !state.household.facility
    && atHome(state, ctx).length > 0 && locked(er.ltmTrigger, er.ltmAge);
  // A shortfall before the planned move and sale is a cash gap: the house is only locked (owner, stage 21).
  const sale = salePlanned(state, ctx, houseValue);
  // A facility at its limit is no further release; a downsize waits only for the age or a shortfall.
  const releasePossible = sale || pending || mortgageLocked || facilityRoomNow(state, ctx, houseValue) > HALF_P;
  const houseLocked = sale || downsizeLocked || mortgageLocked;
  const dcLocked = living(state, people).some((p) => balances[`${p.id}:dc`] > HALF_P && m < dcAccessMonth(p));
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
  let houseValue = balances['household:house'];
  const postings = [];
  const post = (from, to, amount, type, owner, ref) => {
    if (amount > EPS) postings.push({ from, to, amount, type, owner, ...(ref ? { ref } : {}) });
  };

  let net = (balances[CASH_ACCOUNT] ?? 0) - out.total;
  let short = false; // is anything left unmet this month?
  for (const [cat, amount] of Object.entries(out.byCategory)) post(CASH_ACCOUNT, 'ext:spend', amount, 'spend.outgoings', 'household', cat);
  for (const d of out.dated) post(CASH_ACCOUNT, 'ext:spend', d.amount, 'spend.dated', 'household', d.id);
  for (const [kind, amount] of Object.entries(out.care)) post(CASH_ACCOUNT, 'ext:spend', amount, 'spend.care', 'household', kind);

  const reserve = reserveAmount(ctx.inputs.household.reserve, out.regular, price);
  const holder = (id) => holderOf(state, ctx, ctx.accounts.ownerOf(id));
  const person = (id) => ctx.inputs.people.find((p) => p.id === holder(id));
  const isInherited = (id) => state.persons[ctx.accounts.ownerOf(id)].status.dead === true;
  // An inherited pot is wholly tax free or wholly taxable, and uses no lump sum allowance (spec 4.17).
  const parts = (id, gross) => {
    if (isInherited(id)) return ctx.death.taxFree ? { taxFree: gross, taxable: 0 } : { taxFree: 0, taxable: gross };
    return splitWithdrawal(gross, taxFreeLeft(person(id), state.persons[person(id).id].lifetime.lumpSumUsed));
  };

  /** Funds a shortfall of `need` in tier order. Changes nothing, so it can also be a dry run. */
  const runFund = (need) => {
    const request = {
      balances, accounts: ctx.accounts, reserve, facilityRoom: facilityRoomNow(state, ctx, houseValue),
      eligible: (id, tier) => tier <= 3 || (tier === 4 && (isInherited(id) || state.persons[person(id).id].status.dcAccessed)),
    };
    return fund({ ...request, need, taxOn: (id, gross) => extraTax(state, ctx, person(id), parts(id, gross).taxable) });
  };

  // Automatic downsize: when everything else cannot meet the shortfall (so the reserve is spent too, spec 4.16),
  // it happens this month and its proceeds join the cash pool (spec 4.10).
  if (net < -EPS && er.downsizeTrigger === 'auto' && downsizePending(state, ctx) && downsizeAgeReached(state, ctx)
    && runFund(-net).unmet > EPS) {
    const d = doDownsize(state, ctx);
    postings.push(...d.postings);
    net += d.released;
    houseValue = d.newValue;
    balances['household:house'] = houseValue;
    openDueMortgage(state, ctx, houseValue); // a set age already passed: it can lend from this month
  }

  if (net < -EPS) {
    const res = runFund(-net);
    for (const d of res.draws) {
      if (ctx.accounts.typeOf(d.from) === 'ltm') {
        post(d.from, CASH_ACCOUNT, d.amount, 'ltm.draw', 'household');
        const facility = openFacility(state, ctx, houseValue);
        facility.principal += d.amount;
        state.household.events.firstDraw ??= m;
        continue;
      }
      post(d.from, CASH_ACCOUNT, d.amount, 'fund.withdraw', holder(d.from));
      if (ctx.accounts.typeOf(d.from) !== 'dc') continue;
      const s = state.persons[holder(d.from)];
      const { taxFree, taxable } = parts(d.from, d.amount);
      if (!isInherited(d.from)) s.lifetime.lumpSumUsed += taxFree;
      addIncome(s, { nonSavings: taxable });
      s.ytd.taxCharged += d.tax;
      post(CASH_ACCOUNT, 'ext:tax', d.tax, 'tax.income', holder(d.from));
    }
    balances = res.balances;
    if (res.unmet > EPS) {
      // Treated as not spent (spec 4.1): the spend above is the planned amount, this is the part not met.
      post('ext:unfunded', CASH_ACCOUNT, res.unmet, 'unfunded', 'household');
      state.household.unfunded.nominal += res.unmet;
      state.household.unfunded.real += res.unmet / price;
      if (res.unmet > HALF_P) { short = true; setMarkers(state, ctx, balances); }
    }
  } else if (net > EPS) {
    const split = routeHousehold(net, living(state, ctx.inputs.people), (id) => state.persons[id].ytd);
    for (const [id, parts] of Object.entries(split)) {
      for (const [type, amount] of Object.entries(parts)) {
        post(CASH_ACCOUNT, `${id}:${type}`, amount, 'route.surplus', id);
        balances[`${id}:${type}`] += amount;
      }
    }
  }

  // A long shortfall, whatever its cause, counts as failure (spec 4.20; owner, 29 December 2026).
  state.household.shortRun = short ? state.household.shortRun + 1 : 0;
  if (state.household.shortRun > ctx.inputs.household.whatIf.shortfallMonths) {
    state.household.markers.longShortfall ??= { from: m - state.household.shortRun + 1, at: m };
  }

  // Breach: tested every month, after funding and routing (spec 4.16).
  if (reserve > 0 && reserveCash(balances, ctx.accounts) < reserve - HALF_P) {
    state.household.markers.reserveBreach ??= m;
    state.household.reserveBreachMonths += 1;
  }
  return postings;
}
