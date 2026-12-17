# STATUS — UK Retirement Model build

Updated 17 December 2026. Spec v0.21, build plan v0.8, architecture note v0.5.

## Current stage
Stage 7 (spouse in the engine): **built and tested** (17 Dec, in the repo). Whole suite `node --test`: **144 tests, 144 pass, 0 fail** (124 earlier tests unchanged, 20 new in `test/household.test.js`). Stages 0 to 7 are built. **Stopped: waiting for owner confirmation to start stage 8.**

## What stage 7 added
- `strategy/routing.js` v0.2: `routeHousehold` (spec 4.13 rule 4). Used for the monthly surplus (`phases/cashPool.js` v0.7) and the tax-free lump sum (`engine/events.js` v0.6). Sale proceeds reach it through the cash pool.
- `core/ledger.js` v0.4 `monthTotalsByOwner`; `phases/record.js` v0.3 and `model/state.js` v0.6: monthly rows carry `flowsByOwner` (`you`, `spouse`, `household`), adding up to `flows`. Balances were already per account, so per person.
- Already person-general from stages 2 to 6 and now tested for two: pro rata funding by tier, DC gross-up across both people, reserve over both people's cash, per-person tax, NI, allowance fill and March top-up, the younger person's outgoings column and equity release rules, common end.
- `test/fixtures/couple.json` (runs with `node src/cli/run.js test/fixtures/couple.json`).

## Points for the owner (not blocking, nothing assumed in code)
1. **Spec 4.13 rule 11 and the regression test say a zero spouse gives the same results as one person.** Under rule 4 that holds only while the surplus fits in one ISA allowance a year and taxable interest stays within one person's savings allowances; beyond that the second allowance and second set of allowances make the couple's tax lower. The regression test uses a case inside those limits. Options: keep the wording as it is, or add "within those limits" to rule 11 and the test.
2. The outgoings column test reads "until March 2030" as: the 40s column through February 2030, the 50s from March 2030 (an age is reached in the month containing the birthday).

## Next
Stage 8 is design only (updated mockups for the household, spec 7.2 and 7.2a). Only if the owner has confirmed: do stage 8 from the build plan.

## Other open items
- Revisit the outgoings table defaults at the end of the build (owner, 14 Dec).
- Stage 10: life tables after 2074 (the owner attaches the ONS cohort workbook); survival by birth year only.
- Annuity rates (23 Nov 2026) not re-checked.
- Rules-derived default version ids are bumped by hand in `defaults.js`.
- A minimum pension age set below 55 would use the age-55 annuity rate (not confirmed).
- Stage 8 or 11: show "tax-free cash already taken" beside the lump sum choice.

Stopped: waiting for owner confirmation to start stage 8.
