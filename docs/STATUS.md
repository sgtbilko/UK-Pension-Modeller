# STATUS — UK Retirement Model build

Updated 26 December 2026. Spec v1.23 (outgoings tile check; before it, tile colours, values on the graph's lines, Results screen sections and scenario tiles, spec 7.2a; owner requests after stage 20).

## Current stage
**Stages 0 to 20 are built and published.** `node --test`: **318 tests, 318 pass**.

**Stopped: waiting for owner confirmation before any further stage.** No further stage is planned in the build plan. Only if the owner has confirmed: ask which item under "Waiting for review" to take up, and ask its design questions first.

Where an older reading below has since been overtaken (Run button, "tax-free cash already taken", view switch, death tiles, State Pension tile, spec 4.19), the later spec applies.

## Stage 20 (owner, 25 December 2026)
- Built all nine items of spec 4.19. Tests in `test/stage20.test.js`.
- Owner answers: any past one-off is a blocking error, as is an item ended before the start; the funds sentence also shows on "Funds last" tiles with a later run-out; range and market fall note a later run-out.
- Changes to existing results: the scenario range now moves house growth; the range and market-fall wording is judged at the last projected death.
- Checked in headless Chrome at 1280 and 390 px. Not checked: a screen reader or a real phone.

### Readings I chose in stage 20 (please confirm)
1. The funds sentence's figures follow the display switch, so it is left out of the screen-reader headline announcement (it is read with the tile).
2. When only one of the two range scenarios runs out by the last death, the sentence names each scenario separately.
3. "One-offs in the first 12 months" counts what the run actually pays, in the display basis.

## Stage 19 (owner, 24 December 2026)
- Early pension access was considered and **not** adopted: the DC pot stays locked until the later of retirement and the minimum pension age. Instead Results warns of spending that cannot be met before the first retirement (spec 4.1a).
- Validation pack: see `VALIDATION.md`.
- Choices I made: the warning sits above the scenario tiles, reads the both-alive run and ignores a year short by less than £1.

## Waiting for review
- Automatic equity release: extra savings can move the trigger and give a slightly worse result (owner to review later).
- Outgoings table defaults (owner to review their own expected figures first).
- Not tested: screen reader, real phone, 400% zoom.
- Seen, not changed: with no assets at all, the chart axis repeats "£1".

## Stage 18 review (owner, 23 December 2026)
All questions settled; see CHANGELOG. Not checked: a screen reader or a real phone.

## What stage 17 added
- Fields: `db.survivorPct` (Savings), `death.serviceMultiple` (Income), `survivorShare.<line>` (column on Outgoings), `dc.annuityLife` and `death.age` (Assumptions). All hidden with the spouse off. `AWAITING_SCREEN` is gone.
- Results: one tile per death run; a view switch (`store.viewRun`) for headline, notes, tiles, chart, table and CSV; chart death marker; reworded couple note.
- Checked in headless Chrome at 1280 and 390 px. Not checked: a screen reader or a real phone.

## Readings I chose in stage 17 (reviewed by the owner, 25 December 2026; changes in spec 4.19)
1. A dead person's age shows "–" in the table and is blank in the CSV.
2. The chart drops the deceased's later markers; a later DB start reads "DB survivor pension".
3. Reset table also resets the survivor shares.
4. The two death tiles stay visible while a death run is viewed.
5. In a death run, someone who dies before retiring does not set the "assets at retirement" date, and is left off the State Pension tile if they never draw it.
6. The Death of one party section sits after What-if settings.

## What stage 16 added
- `engine/death.js`, `analysis/death.js` (`deathRuns`, `lifeExpectancyAge`); death event, survivor income, inherited pot, survivor outgoings, single LTV table and survivor's age; `horizon(inputs, survivorId)`; posting types `death.transfer`, `death.inService`.
- New inputs: `dc.annuityLife`, `db.survivorPct`, `death.age`, `death.serviceMultiple`, `survivorShare.<line>`. **They have no screen fields yet** (`AWAITING_SCREEN` in `ui/placement.js`); stage 17 adds them.
- **Changes to existing results:** annuity rates refreshed, and an annuity for a couple is now joint life by default. It cannot be switched to single life on screen until stage 17 (a saved settings file can set it). Drawdown results are unchanged.
- Older settings files load with the new fields listed as defaulted (format stays 1). Test fixtures gained the new entries; annuity figures in `release` and `stage6` tests updated.

## Readings I chose in stage 16 (confirmed by the owner, 22 December 2026)
1. An inherited pot is drawn **only for shortfalls**: the fill-personal-allowance withdrawals come from the survivor's own pot only.
2. A joint-life annuity paid to the survivor is tax free if the death was before 75; a DB survivor pension is always taxable.
3. The deceased's tax is refunded month by month to March (full year's allowance).
4. Inherited ISAs use none of the survivor's ISA allowance.
5. Life expectancy is measured from the model start and rounded to the nearest year; under 30 there is no default.
6. Death-in-service is salary only (not bonus), grown with salary growth; no lump sum and death benefit allowance check.
7. Inherited withdrawals use none of the survivor's lump sum allowance.
8. Joint rates assume a partner three years younger whatever the real gap; joint RPI rates are estimated; the figures came through a third-party site.

## Next
Still due: revisit the outgoings table defaults (see Other open items).

## Publishing
**Publishing (owner, 21 December 2026):** the app is published to both `dist/index.html` on `main` and GitHub Pages (https://sgtbilko.github.io/UK-Pension-Modeller/). `.github/workflows/pages.yml` runs on every push to `main`: it runs the tests, builds from `src/` and deploys only if they pass.

## What stage 15 added
- **Step A, model and schema (spec 3.0a).** Removed `dc.lumpSumTaken` (schema, defaults, labels, settings file, UI, `events.js`, `rules/dc.js`); removed the DB "already in payment" factor (`rules/db.js` v0.3: `dbFactor` is always the early-retirement reduction) and the pre-start pension income in the first-year estimate (`run.js`, `engine/phases/tax.js` v0.5); the market fall now applies in each person's retirement month only (`growth.js`). Three new errors in `schema/validate.js`, each naming the person: retirement month, DB start month (only when the DB amount is above £0) and State Pension month must be strictly later than the model start month (the State Pension error sits on date of birth). A settings file holding `lumpSumTaken` loads with it ignored and listed; format stays 1.
- **Step B, screens (spec 7.2, 7.2a).** Six screens on a tab bar under the header (About you, Income, Outgoings, Savings, Assumptions, Results; the page opens on About you). New `ui/placement.js` (which field is on which screen, as data), `ui/render/fields.js` (shared field rows and the You/Spouse two-column grid; the old `panel.js` is gone), `render/about.js`, `income.js`, `savings.js`; `assumptions.js` v0.3 has the sections Pension realisation, State Pension, Cash reserve, Equity release, What-if settings, Rates, Allowances and ages, Model. Header: display switch, Load settings, Save settings, Load example, Reset (no Run button). A tab holding a missing required field shows a mark; Results lists what is missing with the tab name. Tab pattern with arrow keys, Home and End; `ui/main.js` v0.6, `store.js` v0.5.
- **Tests removed or rewritten.** Removed: the three "tax-free cash already taken" tests (`dc`, `stage6`, `stage11` assertions), the DB "already in payment" test, and the first-year cases for pensions that started before the model start. Rewritten, because the old scenarios had someone already retired or past State Pension age at the start: `dc`, `db`, `household`, `savings`, `stage6` (annuity now bought at 78 in 2040, downsize tests use a person born 1962), `tax`, `whatif` (market fall in the start month now tests that nothing falls), `acceptance`, `ui`, `stage11`, `stage14` (screen navigation, chart tab selectors). Fixtures `settings-v1*.json` lost their `lumpSumTaken` entries. Settings `specVersion` still reads 0.28 (not changed).

## Readings I chose in stage 15 (confirmed in the session)
1. The DB start error applies only when a DB amount above £0 is entered. 2. The State Pension error is shown beside date of birth.
3. Consequence to be aware of: since State Pension age must be after the start, nobody older than about 66 to 68 can be modelled, so the annuity rate held above age 75 only applies to someone who retires after 75.
4. The Spouse column heading and spouse cells are hidden while the spouse switch is off; the single-person layout is capped at 520 px wide.
5. Not tested here (no screen reader or phone): the tab bar on a real narrow window, the mark's wording to a screen reader. A headless Chrome screenshot of About you looked right.

## What stage 14 added
- **CSV files.** `src/output/csv.js` v0.1 (pure functions: `annualCsv`, `monthlyCsv`, `csvField`, `PERSON_MEASURES`), `src/ui/download.js` (browser download, also used by Save settings), `store.csvText` and `store.csvFileName`, live buttons in `render/results.js` v0.3. Layouts are in spec 7.4 (owner decisions 20 Dec: monthly wide, monthly to the penny, annual whole pounds).
- **Engine, additive only.** `ledger.js` v0.6 totals by posting ref and withdrawals by source account; `cashPool.js` v0.8 posts the outgoings table per category (ref = category id; the total is unchanged); `record.js` v0.5 and `state.js` v0.8 put `refs` and `withdrawnByAccount` on each monthly row. All 193 earlier tests passed unchanged.
- **Accessibility pass (WCAG 2.2 AA), spec 7.4a.** Fixed: input and select borders (1.83:1 to 3.57:1), focus ring inside the dark header (1.88:1; now white), newer-default outline (2.95:1 to 4.14:1), pale chart layers (taxable, cash ISA, house were 1.6 to 2.6:1 against white; every layer now has a dark outline, 15:1), small controls (24 px minimum), no skip link (added), chart tabs without panel, roving tab stop or arrow keys (added), keyboard focus lost when the chart or scenario tick box redrew (now restored by `data-fk`), and a results-wide live region that was recreated on every redraw and so announced nothing (replaced by one polite status line carrying the headline, announced once per change).
- **Acceptance list (spec section 10) run.** Checked by reading the test titles against each bullet: every item maps to a test. Six items no earlier test covered are in `test/acceptance.test.js`: real equals nominal at 0% inflation and growth (table), today's-money outgoings unchanged across an age band, the default outgoings step from £3,333 to £7,083 at the 80th birthday, a lifetime mortgage can only delay funds exhausted, nothing recorded before the start date (one month of growth in month one), and hidden outgoings columns surviving save and load. No acceptance test failed. Section by section: Tax and NI, First tax year and Invariants (`tax`, `config`, `core`, `dc`, `acceptance`); Dates, ISAs and savings, Shortfalls and markers, Cash reserve (`core`, `savings`, `tax`, `ui`, `acceptance`); Drawdown strategy and Pensions (`dc`, `db`, `stage6`); Equity release (`release`, `stage6`, `acceptance`); Outgoings and dated items (`savings`, `stage11`, `schema`, `acceptance`); What-if extras (`whatif`); Save, load and display (`stage13`, `stage12`, `ui`, `stage14`, `acceptance`); Two-person household (`household`, `stage14` for exports).

## Readings I chose in stage 14 (reviewed by the owner, 25 December 2026; changes in spec 4.19)
1. Annual CSV age column is text such as `56/52` (as on screen); negatives use a plain minus sign; headers are the on-screen labels.
2. File names `uk-retirement-model-{annual|monthly}-{todays-money|actual-values}-YYYY-MM-DD.csv`; a UTF-8 byte order mark is added to the download so spreadsheets read accented names correctly (the text from `csvText` has none).
3. The household column in the monthly CSV is the sum of the rounded You and Spouse figures, and the outgoings and dated item totals are the sums of the rounded columns beside them, so groups add up exactly; each figure is therefore within 1p per person of the engine's total (tested).
4. Monthly columns I added beyond the spec's list: DC tax-free lump sum, taxable, cash ISA and S&S ISA drawn, ISA top-up, savings interest, growth, surplus routed, sale proceeds and moving costs, lifetime mortgage drawn and interest, house value, and house and mortgage growth. Price index is shown as the actual index in both bases; every other money column follows the display switch month by month.
5. "Outgoings by category" is the seven lines of the outgoings table (Residential costs included); the CSV has one column per dated item, headed `Dated item: name`.
6. Accessibility: tables are not named individually because each sits in a named, keyboard-reachable scroll region (checked by test). Dark chart outlines were chosen over changing the five layer colours, so the look is the same apart from thin lines. No autocomplete attributes were added to the date of birth fields.
7. Not tested here (no browser or screen reader available): a real screen reader, 400% zoom and reflow, a phone's touch targets. The owner should try these.

## Observations not changed in stage 14
- The collapsed Year by year section closes again whenever results redraw (for example when an input in the panel changes). It is not a WCAG failure; remembering the open state is a small change if wanted.
- Adjacent dark layers (stocks-and-shares ISAs and DC pots) are told apart by the outline and by the table and key, not by colour contrast alone.

## What stage 13 added
- `src/schema/migrate.js` v0.1: format version 1, an empty migration table, `migrate()` upgrading one step at a time (a note for each change; an error if a step is missing; a newer format is returned for a best-effort load).
- `src/schema/settingsFile.js` v0.1 (pure functions): `buildSettingsFile` and `loadSettings`. File layout: `format`, `formatVersion`, `app`, `specVersion`, `savedAt`, `defaultsAsOf`, `display`, `household` (start month, dated items), `people` (required fields), `values` (every other field with a default, as `{ value, overridden, dv }` under its key). Loading keeps saved values; a field not overridden and saved with an older default version id is kept as saved and "pinned" (Newer default available).
- `ui/store.js` v0.4: pins, `settingsText`, `loadSettingsText`, `newerDefaults`, `previewUpdate`, `applyNewerDefaults`, notices. `ui/main.js` v0.4: Save settings (browser download) and Load settings (file picker) are live. `ui/render/notices.js`: load banner with counts and lists, load error, save note, applied-update note. `ui/labels.js`: names and value formats. `assumptions.js` v0.2: Newer defaults box (per-item button, Update all with preview and confirm). `panel.js` v0.3 badge beside a field; `outgoings.js` v0.2 amber outline and note.
- No engine change. Fixtures: `test/fixtures/settings-v1.json` and `settings-v1-older-defaults.json` (four fields saved at older default versions). Spec 7.6, 7.2a item 4 and section 10, the build plan and the architecture note were amended (CHANGELOG).
- Owner decisions (19 Dec): an "assumption" is every optional field with a default (badge wherever the field lives); format 1 is the first format, no version 0 migration (mechanism tested with a constructed older file); a start date is in the past when earlier than the current calendar month.

## Readings I chose in stage 13 (reviewed by the owner, 25 December 2026; changes in spec 4.19)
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

## Readings I chose in stage 12 (reviewed by the owner, 25 December 2026; changes in spec 4.19)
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

## Readings I chose in stage 11 (reviewed by the owner, 25 December 2026; changes in spec 4.19)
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

## Readings I chose in stage 10 (reviewed by the owner, 25 December 2026; changes in spec 4.19)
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

## Readings I chose in stage 9 (reviewed by the owner, 25 December 2026; changes in spec 4.19)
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

## Other open items
- Revisit the outgoings table defaults (owner, 14 Dec; deferred 24 Dec until the owner has reviewed their expected figures).
- Annuity rates were refreshed on 21 December 2026 (see stage 16).
- Rules-derived default version ids are bumped by hand in `defaults.js`.
- A minimum pension age set below 55 would use the age-55 annuity rate (not confirmed).
