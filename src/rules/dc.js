// src/rules/dc.js — DC pension access and tax-free cash for one person (spec 4.5, 4.6).
// Version 0.2, 13 December 2026 (stage 4: tax-free cash already taken).
import { monthAtAge } from '../core/clock.js';

export const TAX_FREE_SHARE = 0.25;

/** First month the pot can be drawn: the later of retirement and the minimum pension age. */
export const dcAccessMonth = (person) => monthAtAge(person.dob, Math.max(person.work.retireAge, person.minPensionAge));

/** Tax-free lump sum: 25% of the pot, capped by the lump sum allowance left. */
export const lumpSum = (pot, allowance, used) => Math.min(pot * TAX_FREE_SHARE, Math.max(0, allowance - used));

/** Tax-free cash still available from withdrawals (none if a lump sum is taken in the model or was before the start). */
export const taxFreeLeft = (person, used) => (person.dc.takeLumpSum || person.dc.lumpSumTaken
  ? 0 : Math.max(0, person.allowances.lumpSum - used));

/** @returns {{taxFree:number, taxable:number}} the two parts of a gross withdrawal */
export function splitWithdrawal(gross, left) {
  const taxFree = Math.min(gross * TAX_FREE_SHARE, left);
  return { taxFree, taxable: gross - taxFree };
}

/** The gross withdrawal whose taxable part is `taxable`. */
export function grossForTaxable(taxable, left) {
  const gross = taxable / (1 - TAX_FREE_SHARE);
  return gross * TAX_FREE_SHARE <= left ? gross : taxable + left;
}
