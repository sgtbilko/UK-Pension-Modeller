# STATUS — UK Retirement Model build

Updated 17 December 2026 (stage 8). Spec v0.24, build plan v0.8, architecture note v0.5.

## Current stage
Stage 8 (update mockups, design only): **mockups delivered, awaiting owner approval** (17 Dec). Stages 0 to 7 are built; `node --test` still **144 tests, 144 pass** (no code changed). Mockups: https://claude.ai/artifact/JFRLXu4CkXkTujeMMPPqi7 (five screens: results, results with panel collapsed, all inputs, outgoings and dated items, assumptions and loading). The approved single-person canvas (DuSnvV9aULV2Yj1wmvzS5M) is kept unchanged. **Stage 8 is done only when the owner approves; record the approval here.**

## Stage 8 owner decisions (17 Dec)
Table gets NI, dated items, unfunded shortfall, lifetime mortgage balance and split ISAs; reserve breached is orange; couple assets tile uses the last working person's retirement date; goal-seek tiles in the main row; You/Spouse labels, ages at end date, over-105 warning and per-item dated items in the monthly CSV all confirmed. Folded into spec v0.24 (7.2a). Not drawn in the mockups: the Income and outgoings chart tab.

## What stage 7 added
- `strategy/routing.js` v0.2: `routeHousehold` (spec 4.13 rule 4). Used for the monthly surplus (`phases/cashPool.js` v0.7) and the tax-free lump sum (`engine/events.js` v0.6). Sale proceeds reach it through the cash pool.
- `core/ledger.js` v0.4 `monthTotalsByOwner`; `phases/record.js` v0.3 and `model/state.js` v0.6: monthly rows carry `flowsByOwner` (`you`, `spouse`, `household`), adding up to `flows`. Balances were already per account, so per person.
- Already person-general from stages 2 to 6 and now tested for two: pro rata funding by tier, DC gross-up across both people, reserve over both people's cash, per-person tax, NI, allowance fill and March top-up, the younger person's outgoings column and equity release rules, common end.
- `test/fixtures/couple.json` (runs with `node src/cli/run.js test/fixtures/couple.json`).

## Owner decisions after stage 7 (17 Dec)
1. Spec 4.13 rule 11 and the regression test amended (spec v0.22): equality with a zero spouse holds within one person's ISA allowance a year and savings allowances.
2. Outgoings columns are always age bands of the younger person, never years (owner, spec v0.23); the test example is worded accordingly.

## Next
Owner reviews the mockups. Then either changes to them (a fix chat), or approval, recorded here. Only if the owner has approved the mockups and confirmed: do stage 9 from the build plan.

## Other open items
- Revisit the outgoings table defaults at the end of the build (owner, 14 Dec).
- Stage 10: life tables after 2074 (the owner attaches the ONS cohort workbook); survival by birth year only.
- Annuity rates (23 Nov 2026) not re-checked.
- Rules-derived default version ids are bumped by hand in `defaults.js`.
- A minimum pension age set below 55 would use the age-55 annuity rate (not confirmed).
- Stage 8 or 11: show "tax-free cash already taken" beside the lump sum choice.

Stopped: waiting for owner approval of the stage 8 mockups and confirmation to start stage 9.
