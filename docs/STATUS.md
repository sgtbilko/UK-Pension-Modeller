# STATUS — UK Retirement Model build

Updated 19 December 2026 (stage 13). Spec v0.28, build plan v0.12, architecture note v0.6.

## Current stage
Stage 13 (save and load): **built, tests pass, waiting for owner confirmation before stage 14.** `node --test`: **193 tests, 193 pass** (21 new in `test/stage13.test.js`). Build with `npm install` then `node build.js` (the UI tests need the dev dependencies jsdom and esbuild).

## What stage 13 added
- `src/schema/migrate.js` v0.1: format version 1, an empty migration table, `migrate()` upgrading one step at a time (a note for each change; an error if a step is missing; a newer format is returned for a best-effort load).
- `src/schema/settingsFile.js` v0.1 (pure functions): `buildSettingsFile` and `loadSettings`. File layout: `format`, `formatVersion`, `app`, `specVersion`, `savedAt`, `defaultsAsOf`, `display`, `household` (start month, dated items), `people` (required fields), `values` (every other field with a default, as `{ value, overridden, dv }` under its key). Loading keeps saved values; a field not overridden and saved with an older default version id is kept as saved and "pinned" (Newer default available).
- `ui/store.js` v0.4: pins, `settingsText`, `loadSettingsText`, `newerDefaults`, `previewUpdate`, `applyNewerDefaults`, notices. `ui/main.js` v0.4: Save settings (browser download) and Load settings (file picker) are live. `ui/render/notices.js`: load banner with counts and lists, load error, save note, applied-update note. `ui/labels.js`: names and value formats. `assumptions.js` v0.2: Newer defaults box (per-item button, Update all with preview and confirm). `panel.js` v0.3 badge beside a field; `outgoings.js` v0.2 amber outline and note.
- No engine change. Fixtures: `test/fixtures/settings-v1.json` and `settings-v1-older-defaults.json` (four fields saved at older default versions). Spec 7.6, 7.2a item 4 and section 10, the build plan and the architecture note were amended (CHANGELOG).
- Owner decisions (19 Dec): an "assumption" is every optional field with a default (badge wherever the field lives); format 1 is the first format, no version 0 migration (mechanism tested with a constructed older file); a start date is in the past when earlier than the current calendar month.

## Readings I chose in stage 13 (please confirm or correct)
1. File name `uk-retirement-model-settings-YYYY-MM-DD.json`; the layout above. The personal-details note appears after saving (as a dismissible banner), not in a dialog before it.
2. Not tracked for default versions: the dated items' optional "inflation-linked" field (saved inside the item as the user's own entry), the display basis (saved as the display setting) and the page state (chart tab, scenario range tick box, open cards, current screen).
3. A non-overridden entry with the current default version id but a different value: the current default is used and the entry is listed under Ignored. A non-overridden entry with an older version id is badged even if its value equals the current default.
4. Rejected values (listed with the reason): the field takes its default, a required field is left blank. A fifth count, Rejected, is shown beside the four in the spec; required fields missing from the file are listed separately.
5. A missing start month takes the page's default (first of next month). A dated item with a missing or repeated id gets a new id, listed as defaulted. A file in a newer format loads with a warning.
6. Editing or resetting a pinned field takes it out of "Newer default available" (the Reset button on an Assumptions row then means "use the newer default"). Load example and Reset clear pins and notices. Loading replaces all inputs (nothing is merged) and clears the spouse prompt.
7. Update all's "headline after" is one extra run of the main model (no what-if runs); the preview shows the headline sentence only. Saving is never blocked by invalid inputs.
8. A saved file keeps the older version id of a pinned field, so the update stays available after saving again.

## What stage 12 added
- `src/ui/render/assumptions.js` v0.1: the Assumptions screen (header switch Results / Outgoings / Assumptions). Household table: inflation, salary growth, cash, stocks and shares ISA, pension, house, lifetime mortgage rates. Each person table: ISA allowance, cash ISA limit, lump sum allowance, annual allowance, with You and Spouse columns (Spouse only while the spouse switch is on). Each cell: value, Default / Overridden badge, Reset; each row: source or basis and as-of date read from the schema. Rows are the listed paths only; default, source, as-of and dv come from the schema fields.
- `ui/main.js` v0.3, `panel.js` note, `styles.css`. No engine, schema or store change.
- Owner decisions (19 Dec): third screen; only items with no field elsewhere; a user-set value is Overridden even if equal to the default until Reset (clearing the box also resets); DB start age below minimum pension age stays an error (spec 3.2 amended).

## Readings I chose in stage 12 (please confirm or correct)
1. Rates and allowances are typed as in the inputs panel: rates as percentages, allowances in pounds. The input shows the value in use (default or override) rather than a blank placeholder.
2. Validation messages appear under the cell (rate must be above −100%, money 0 or more); an ISA allowance below the ISA used this year is reported on the ISA used field.
3. No "Reset all" button (spec asks for per-row reset only).
4. "Newer default available" and "Update all" were built in stage 13.

## What stage 11 added
- `src/ui/render/panel.js` v0.2: every remaining per-person and household input. Per person: bonus and share sent to pension, retirement choices (minimum pension age, State Pension amount, drawdown or annuity, tax-free cash already taken, lump sum, annuity type), a Defined benefit card (amount, normal pension age, start age, early reduction, revaluation and increase caps) and an optional This tax year so far card (taxable income and tax paid). Household: drawdown strategy, cash reserve (off, fixed amount, months of outgoings), equity release (switch, method, trigger, trigger age, downsize %, moving costs) and the what-if settings (four switches, band changes, market fall size). Fields that do not apply are hidden or locked, with a note.
- `src/ui/render/outgoings.js` and `output/bands.js`: the Outgoings screen (header switch Results / Outgoings). Age-band table with only the bands the younger person reaches, total row, monthly equivalent row, per-cell default shown as the placeholder, changed cells outlined, Reset table, and a Copy button on each column. The dated spending items list (add, edit, delete).
- `ui/store.js` v0.3: screen, spouse prompt, outgoings and dated item operations. `ui/main.js` v0.2: screen switch and the spouse prompt banner (shown each time the spouse switch goes on, until dismissed or reviewed).
- The couple caveat and the headline warnings (annual allowance naming the person, over 105) were already built in stage 9; the new warnings beside fields are the DB early start and the bonus salary sacrifice treatment.
- No engine change. Owner decisions (19 Dec) are in CHANGELOG and spec 3.1a, 7.2a.

## Readings I chose in stage 11 (please confirm or correct)
1. Copy: each column header (except the last visible one) has a Copy → button that copies that column's values into every visible column to its right; hidden columns are untouched. Reset table clears every override, hidden columns included. Clearing one cell goes back to its default.
2. Add item creates a one-off of £0 starting in the model start month, so the results keep running. Changing it to annual shows "end month is required" and hides results until an end month is entered (I did not choose an end month for it).
3. Rates and statutory allowances are now on the Assumptions screen (stage 12).
4. Percent fields are typed as percentages (band changes as percentage points). A blank number field means the default; selects and yes/no fields store the chosen value once changed.
5. With an annuity the lump sum is shown as Yes and locked; with tax-free cash already taken it is shown as No and locked (the stored lump sum value is not changed). The annuity type is greyed out with drawdown.
6. State Pension left blank uses the full new State Pension (£12,547.60 in 2026/27); the field says to enter the gov.uk forecast.
7. Moving costs fields show only for a downsize or full sale; trigger age only when the trigger is "at an age"; downsize % only for a downsize.
8. With a date of birth or start month missing, the outgoings table shows every column.
9. Decided 19 Dec: stays an error; spec amended.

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
- Not in stage 9 (by design): chart and colour key (stage 10), what-if tiles (stage 10), CSV downloads (stage 14), Load and Save settings (stage 13, now built); these appeared as disabled buttons where the mockup has them.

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
Only if the owner has confirmed: do stage 14 (finish) from the build plan: annual and monthly CSV from the ledger, accessibility pass, the whole acceptance list in spec section 10, final publish, and mark the spec as built.

## Other open items
- Revisit the outgoings table defaults at the end of the build (owner, 14 Dec).
- Annuity rates (23 Nov 2026) not re-checked.
- Rules-derived default version ids are bumped by hand in `defaults.js`.
- A minimum pension age set below 55 would use the age-55 annuity rate (not confirmed).

Stopped: waiting for owner confirmation to start stage 14.
