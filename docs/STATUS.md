# STATUS — UK Retirement Model build

Updated 19 December 2026 (stage 10). Spec v0.25, build plan v0.8, architecture note v0.5.

## Current stage
Stage 10 (chart and what-if extras): **built, tests pass, waiting for owner confirmation before stage 11.** `node --test`: **164 tests, 164 pass** (10 new in `test/whatif.test.js`, 3 in `test/ui.test.js`). Build with `npm install` then `node build.js`.

## What stage 10 added
- `src/analysis/whatif.js`: scenario band (series overlay), market fall (`overlays.marketFall`, applied in `growth.js` v0.3), `sustainableSpending` (integer steps of 0.5%, cap 300%), `earliestRetirement` (whole months, per person), `survivalAt`; `survival.js` (life tables, conditional on alive at start). About 0.5 to 1.3 s for the full set. The main results are untouched.
- `output/chart.js` and `ui/render/chart.js`: SVG stacked assets, Income and outgoings tab, per-person markers, cash gap, reserve breached (orange diamond), funds exhausted, shortfall shading, scenario range tick box (off by default), colour key. `headline.js` v0.2: scenario range, market-fall note, survival odds, sustainable spending and earliest retirement tiles.
- Owner decisions 19 Dec are in CHANGELOG and spec 4.15.

## Readings I chose in stage 10 (please confirm or correct)
1. Salary growth is not moved by the band (it is a separate input); only inflation, DC and shares ISA growth move. My question wording said inflation also moves salary growth; that was wrong.
2. Market fall: applied to the balance at the start of the growth phase in the retirement month, with that month's growth on the reduced balance.
3. Survival odds appear only when funds are exhausted (none when they last); people under 30 at the start get no odds (table starts at 30).
4. Net income line = salary, bonus, DB, State Pension, annuity, DC and savings withdrawals less tax and NI; outgoings = outgoings table plus dated items.
5. Sustainable spending tile = first month's outgoings x 12 x multiplier; the equity release marker is the first month with a property release or lifetime mortgage draw.
6. "Earliest retirement now" is shown as "Now" when funds last even if retiring in the start month.
7. Scenario range wording uses the younger person's age; a scenario where funds last is shown as "the end date (funds last)".

## What stage 9 added
- `build.js` v0.1: bundles `src/ui/main.js` with esbuild into one `<script type="module">` inside `src/ui/page.html`, with `src/ui/styles.css` inlined.
- `src/ui/`: `dom.js` (element builder), `store.js` (raw inputs, basis, results; input change, validate, run, render), `main.js`, `render/panel.js` (Household, You, Spouse cards, edited in place), `render/results.js` (banner, tiles, notes, unfunded total, collapsed year-by-year table), `styles.css`, `page.html`.
- `src/output/`: `display.js` (basis, money and age formats), `table.js` (22 columns, household totals), `headline.js` (headline, tiles, notes, warnings).
- Engine, additive only: `ledger.js` v0.5 `monthWithdrawnByPot`, `record.js` v0.4 and `state.js` v0.7: monthly rows carry `withdrawnByPot` (the `fund.withdraw` flow split by taxable, cashIsa, sharesIsa, dc).
- Owner decisions (18 Dec): editable inputs are core fields only (household start, house, end age, spouse switch; per person date of birth, sex, balances, ISA used, salary, employee and employer contributions, retirement age); everything else on defaults until stage 11. Stage 10 items are left out of the headline until stage 10. The page opens as one person with required fields blank, with a Load example button (the mockup's couple). Table has all 22 approved columns.
- Not in stage 9 (by design): chart and colour key (stage 10), what-if tiles (stage 10), CSV downloads (stage 14), Load and Save settings (stage 13); these appear as disabled buttons where the mockup has them.

## Readings I chose in stage 9 (please confirm or correct)
1. Example inputs: sex (You male, Spouse female), ISA used this year (£0) and the split of the mockup's contributions (employee 5%, employer 10% of salary) are not in the mockup; I chose them.
2. Table: DC withdrawal = planned withdrawals plus shortfall drawn from DC pots; Savings drawn = shortfall drawn from taxable, cash ISA and shares ISA; Outgoings includes Residential costs; Surplus / shortfall = surplus routed to savings minus shortfall met from pots, lifetime mortgage and unfunded (negative in a year that draws on savings); Lifetime mortgage shown as a positive balance owed. Flows are summed month by month in today's money (each month divided by its own price index); balances are year-end.
3. Headline wording and tiles: funds-exhausted sentence quotes guaranteed income (DB, State Pension, annuity) and outgoings in the month funds run out; Annual outgoings now is the first month's outgoings table times 12; Total assets at retirement is balances (including house, net of any lifetime mortgage) in the month before the last working person retires.
4. The page re-runs automatically when a valid input changes, as well as with the Run button.

## Stage 8 owner decisions (17 Dec)
Table gets NI, dated items, unfunded shortfall, lifetime mortgage balance and split ISAs; reserve breached is orange; couple assets tile uses the last working person's retirement date; goal-seek tiles in the main row; You/Spouse labels, ages at end date, over-105 warning and per-item dated items in the monthly CSV all confirmed. Folded into spec v0.24 (7.2a). Review changes (18 Dec, in the approved mockups): dark header banner with a clearer display switch; results order is headline, chart, colour key, tiles, notes (cash gap, reserve, both alive), then scenario range, survival odds and unfunded total; the year-by-year table is collapsible and collapsed by default; the inputs panel summary lists taxable, cash ISA and shares ISA separately. Not drawn in the mockups: the Income and outgoings chart tab.

## What stage 7 added
- `strategy/routing.js` v0.2: `routeHousehold` (spec 4.13 rule 4). Used for the monthly surplus (`phases/cashPool.js` v0.7) and the tax-free lump sum (`engine/events.js` v0.6). Sale proceeds reach it through the cash pool.
- `core/ledger.js` v0.4 `monthTotalsByOwner`; `phases/record.js` v0.3 and `model/state.js` v0.6: monthly rows carry `flowsByOwner` (`you`, `spouse`, `household`), adding up to `flows`. Balances were already per account, so per person.
- Already person-general from stages 2 to 6 and now tested for two: pro rata funding by tier, DC gross-up across both people, reserve over both people's cash, per-person tax, NI, allowance fill and March top-up, the younger person's outgoings column and equity release rules, common end.
- `test/fixtures/couple.json` (runs with `node src/cli/run.js test/fixtures/couple.json`).

## Owner decisions after stage 7 (17 Dec)
1. Spec 4.13 rule 11 and the regression test amended (spec v0.22): equality with a zero spouse holds within one person's ISA allowance a year and savings allowances.
2. Outgoings columns are always age bands of the younger person, never years (owner, spec v0.23); the test example is worded accordingly.

## Next
Only if the owner has confirmed: do stage 11 (remaining inputs) from the build plan.

## Other open items
- Revisit the outgoings table defaults at the end of the build (owner, 14 Dec).
- Annuity rates (23 Nov 2026) not re-checked.
- Rules-derived default version ids are bumped by hand in `defaults.js`.
- A minimum pension age set below 55 would use the age-55 annuity rate (not confirmed).
- Stage 8 or 11: show "tax-free cash already taken" beside the lump sum choice.

Stopped: waiting for owner confirmation to start stage 11.
