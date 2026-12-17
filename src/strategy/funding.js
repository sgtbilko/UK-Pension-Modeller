// src/strategy/funding.js — shortfall funding order and the cash reserve (spec 4.13 rule 5, 4.16; architecture 3.3).
// Version 0.3, 15 December 2026 (stage 6: the lifetime mortgage facility as tier 5).
import { POT_TYPES } from '../model/accounts.js';
import { bisect } from '../solver/bisect.js';

const EPS = 1e-6;
const CASH_TIERS = [1, 2]; // taxable savings, cash ISAs: what counts as the reserve
const DC_TIER = 4;

/** Tiers open without further tests. The caller adds DC from the access date; the facility is stage 6. */
const builtTiers = (id, tier) => tier <= 3;

const tierOf = (accounts, id) => POT_TYPES[accounts.typeOf(id)].fundingTier;

/** The household's readily accessible cash: taxable savings and cash ISAs, all people. */
export const reserveCash = (balances, accounts) => accounts.ids
  .filter((id) => CASH_TIERS.includes(tierOf(accounts, id)))
  .reduce((s, id) => s + (balances[id] ?? 0), 0);

/**
 * The reserve in actual money for one month (0 when off).
 * @param {{mode:'off'|'amount'|'months', amount:number, months:number}} setting
 * @param {number} monthOutgoings this month's regular outgoings (table or residential, plus annual dated items), actual money
 * @param {number} priceIndex I(month)
 */
export function reserveAmount(setting, monthOutgoings, priceIndex) {
  if (setting.mode === 'amount') return setting.amount * priceIndex;
  if (setting.mode === 'months') return setting.months * monthOutgoings;
  return 0;
}

/**
 * Meets a shortfall in tier order, pro rata by balance within a tier. With a reserve, cash is first
 * drawn only down to the reserve; the reserve itself is drawn after DC and before the facility.
 * DC draws are gross: `need` is met net of the extra tax given by `taxOn`. Does not change `balances`.
 * The facility (tier 5, a liability held as a negative balance) lends up to `facilityRoom`, which the caller works out.
 * @param {{need:number, balances:Object<string,number>, accounts:Object, reserve:number, facilityRoom?:number,
 *   eligible?:(id:string, tier:number)=>boolean, taxOn?:(id:string, gross:number)=>number}} args
 * @returns {{draws:Array<{from:string, owner:string, amount:number, tax:number}>,
 *   balances:Object<string,number>, unmet:number}} unmet can be up to 1p below zero after a gross-up
 */
export function fund({ need, balances, accounts, reserve, facilityRoom = 0, eligible = builtTiers, taxOn = () => 0 }) {
  const bal = { ...balances };
  const draws = [];
  let left = need;

  const openIn = (tier) => accounts.ids.filter((id) => tierOf(accounts, id) === tier && eligible(id, tier) && bal[id] > EPS);
  const take = (id, amount, tax = 0) => {
    draws.push({ from: id, owner: accounts.ownerOf(id), amount, tax });
    bal[id] -= amount;
  };

  const drawTier = (tier, cap = Infinity) => {
    const ids = openIn(tier);
    const total = ids.reduce((s, id) => s + bal[id], 0);
    const amount = Math.min(left, total, cap);
    if (amount <= EPS) return 0;
    for (const id of ids) take(id, amount === total ? bal[id] : amount * bal[id] / total);
    left -= amount;
    return amount;
  };

  // Gross shared in proportion to pot balances; each person's tax is on their own income (spec 4.13 rule 5).
  const drawDc = () => {
    const ids = openIn(DC_TIER);
    const total = ids.reduce((s, id) => s + bal[id], 0);
    if (left <= EPS || total <= EPS) return;
    const share = (id, gross) => (gross === total ? bal[id] : gross * bal[id] / total);
    const net = (gross) => ids.reduce((s, id) => s + share(id, gross) - taxOn(id, share(id, gross)), 0);
    const gross = net(total) <= left ? total : bisect(net, left, 0, total);
    left -= net(gross);
    const parts = ids.map((id) => [id, share(id, gross)]);
    for (const [id, amount] of parts) take(id, amount, taxOn(id, amount));
  };

  let above = reserve > 0 ? Math.max(0, reserveCash(bal, accounts) - reserve) : Infinity;
  for (const tier of CASH_TIERS) above -= drawTier(tier, above);
  drawTier(3);
  drawDc();
  if (reserve > 0) for (const tier of CASH_TIERS) drawTier(tier);
  const [facility] = accounts.byType('ltm');
  if (facility && facilityRoom > EPS && left > EPS) {
    const amount = Math.min(left, facilityRoom);
    take(facility, amount);
    left -= amount;
  }

  return { draws, balances: bal, unmet: left > EPS ? left : Math.min(0, left) };
}
