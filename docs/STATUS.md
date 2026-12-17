# STATUS — UK Retirement Model build

Updated 16 December 2026. Spec v0.20, build plan v0.7, architecture note v0.4.

## Current stage
Stage 6 (annuity and equity release): **built and tested** (16 Dec): whole suite 115 tests, 115 pass, 0 fail. Stages 0 to 5 are built. **Stopped: confirm before stage 7.**

**Run 16 Dec:** the first full run had 3 failures, all wrong test expectations, no engine change. (1) `savings` "equity release on" and (2) `stage6` "full sale automatic": they expected funds exhausted never; with a lifetime mortgage at its limit, or sale proceeds spent (about 32 years), it fires later, so they now check it is late. (3) `stage6` "no sale before 55": the window covered the month age 55 is reached; it now checks to that month, and that the sale happens in it. Not run: `config.test.js` (needs real source URLs and life tables).
**Run method:** all files re-read from the Project and copied into a scratch workspace, comments dropped; `config.js`/`rules.js`/`tables.js`/`defaults.js` there are the scratch versions made earlier (`defaults.js` generated, equal in values; URLs placeholders; `lifeTables` empty). A real checkout would still be a better check.

**Written 15 Dec (now run):**
- `src/engine/release.js` (new): facility room, sale triggers, `doRelease` (downsize or sale postings).
- `strategy/funding.js` v0.3: facility as tier 5 (`facilityRoom`). `phases/cashPool.js` v0.6: `ltm.draw`, automatic downsize or sale when a dry run still has an unmet amount (so the reserve is spent first), markers use the facility limit. `phases/growth.js` v0.2: `ltm.interest` and the no-negative-equity write-off (posted as `growth`). `model/accounts.js` v0.3 (`pot()`).
- `engine/events.js` v0.5: annuity purchase (mandatory lump sum unless `lumpSumTaken`), age-triggered sale handler. `phases/income.js` v0.6: `annuityIn`, taxed, counted in `ytd.pensionIncome` so it is not scaled in the first-year estimate.
- `test/stage6.test.js` (new, 15 tests); in `dc.test.js` the "annuity is refused" test is removed.

**Next:** owner to confirm stage 7 (spouse in the engine). Then fold the stage 6 decisions into the documents (list below).

**Done:** `src/rules/annuity.js`, `src/rules/equityRelease.js` (LTV limit, SDLT, moving costs, downsize, sale), `test/release.test.js`.

**Outgoings change: made and run** (`defaults.js` v0.4, `inputs.js` v0.5, `cashPool.js` v0.6, `savings` and `schema` tests): passes.

**Owner decisions, stage 6 (14 Dec)**
1. Tax-free cash already taken: no further lump sum at annuity purchase; the whole pot buys the annuity.
2. SDLT: England's standard home-mover rates, also for Wales and NI, no surcharges or reliefs.
3. SDLT bands: flat to 2030/31, then rise with prices like tax and NI thresholds (`indexFactor`).
4. **Residential costs setting scrapped.** New outgoings line "Residential costs", counted by age band like the other lines. A full sale changes no outgoings. Care home = residential + care.
5. Default for that line: owner wrote "£60 from 80s"; **read as £60,000 a year from age 80**, £0 before (stated to owner). **Also (owner): Household Bills default £0 from age 80** (all bands 80–84 up, including 100+). Default total from 80 becomes £85,000. Apply with the outgoings change, not before.
6. Outgoings columns: decades 20s to 60s, then 5-year bands 70–74, 75–79, 80–84, 85–89, 90–94, 95–99, then 100+. **Read:** other defaults carry over (70s values to 70–79, 80s to 80–89, 90s to 90–99).

**Still to do:** nothing in stage 6. Stop; confirm before stage 7.

## Previous stage
Stage 5 (DB and State Pension): **built**, with the owner's two changes (14 Dec).

## Files
- `src/config/`: `config.js` (`cfg-2026-12-13`), `rules.js`, `tables.js`, `lifeTables.js`, `defaults.js` (v0.3)
- `src/core/`: `clock`, `series`, `indices`, `ledger`, `ruleSets`, `money`
- `src/schema/`: `inputs.js` (v0.4), `validate.js`; `src/model/`: `accounts.js`, `state.js` (v0.5)
- `src/rules/`: `incomeTax`, `savingsTax`, `ni`, `statePension` (age and amount), `dc`, `db` (v0.2)
- `src/solver/bisect.js`; `src/strategy/`: `funding`, `routing`, `drawdown`
- `src/engine/`: `run`, `step`, `horizon`, `events.js` (retirement, DC access, DB, State Pension); `phases/`: `startOfMonth`, `events`, `income`, `plannedDrawdown`, `tax`, `cashPool`, `growth`, `yearEnd`, `record`
- `src/output/annual.js`, `src/cli/run.js`
- `test/`: `db.test.js` (12), `dc`, `engine`, `tax`, `savings`, `schema`, `core`, `config`; `fixtures/single.json`

## Test result (16 Dec, whole suite except `config.test.js`)
115 tests: **115 pass, 0 fail.** (14 Dec, before stage 6: 106 tests, 105 pass, 1 skipped.)
Run against copies of the project files in a scratch workspace: comments dropped; source URLs and default "source" text placeholders; `lifeTables.js` empty. `config.test.js` not run, so the real URLs and life tables are unchecked.
**To do in a real checkout:** `node --test` (covers `config.test.js`).

## Stage 5 changes to older tests
The State Pension defaults to the full amount, so it is paid in any run reaching State Pension age. `dc` and `savings` set it to £0 (the default-rates invariant counts it). The `savings` "cash gap" assertion was corrected for stage 4 DC drawing.

## How stage 5 works
- DB and State Pension start in the month the age is reached (model start if past), paid whether or not working, no NI.
- **Owner:** a DB already in payment at the start is entered as actually received, with no further early reduction. "Already in payment" is read as: start age reached before the start month. Reached in or after the start month: reduced as normal.
- **Owner:** the first-year tax estimate counts a pension in the earlier months only from the month it started; pensions are not scaled up from the modelled months.
- DB caps limit each month's price rise to the monthly equivalent of the annual cap.
- `ctx.pensions[id]` = DB and State Pension start months, DB factor and indices, and pension received earlier in the first tax year (new Context field, for architecture 3.2).
- `ytd.pensionIncome` added to the state.

## Open questions for the owner
None for stage 5.

## Earlier owner decisions (spec 4.5a, stage 4)
Planned withdrawals recalculated monthly; savings interest does not reduce the allowance fill; first part-year without "so far" figures uses a pro-rata allowance; a DB or State Pension starting later in the tax year is allowed for; input `dc.lumpSumTaken`; after 2030/31 all thresholds rise with prices; months reserve leaves out one-off items.

## Note for stage 6
Two-person surplus (and a two-person lump sum or sale) throws until stage 7. A minimum pension age set below 55 would use the age-55 annuity rate (not confirmed by the owner).

## For stage 8
Show "tax-free cash already taken" beside the lump sum choice.

## To fold into documents (not yet done)
Spec 4.2 (pensions in the first-year estimate), 4.7 (DB already in payment); spec 3.0, 3.2, 4.6 (`dc.lumpSumTaken`), 4.5a, 4.16 (months reserve excludes one-offs), 4.14, 5.4, 8, 9 (indexation of all thresholds); architecture 2 and 4 (`household:cash`, tax phase, events phase, State Pension age), 3.2 (`pensions`), 3.4 (growth totals net); CHANGELOG lines for stages 2 to 5. Stage 6 outgoings decisions: spec 3.0, 3.1, 3.1a, 3.1c, 3.2, 4.10, 4.14, 4.16, 5.2, 7.2a, 8, 10; architecture 3.1; build plan stages 6, 10, 11.

## Other open items
- **Revisit the outgoings table defaults at the end of the build (owner, 14 Dec).** Car & Travel is £0 from age 80 (owner; already so in `defaults.js`).
- Stage 10: life tables after 2074; survival by birth year only.
- Annuity rates (23 Nov 2026) not re-checked.
- Rules-derived default version ids are bumped by hand in `defaults.js`.

Stopped: stage 6 built and tested. Do not start stage 7 until the owner confirms.
