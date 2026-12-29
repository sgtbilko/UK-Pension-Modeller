# England Retirement Model: Change History

The specification, build plan and architecture note hold current content only. This file holds the history of how they were reached. Build stages do not need to read it.

---

**Owner decisions for stage 22 (29 December 2026), spec v1.30 (documentation only):** any shortfall lasting more than 3 consecutive months (editable) counts as failure; older settings files with no downsize choice keep downsize off; what-ifs shift the care, move and nursing dates 5 years either way and test a sale after 36 months at 70% of value; all what-if settings stay together under their current name, on their own tab if many settings are added.

**Stage 21, home and care plan engine (29 December 2026), spec v1.29:** on the `stage-21` branch, not published. New `engine/care.js`; `engine/release.js` rewritten (separate downsize and mortgage, fixed mortgage limit, sale after the move; the chosen full sale removed); care costs as their own table and CSV column; new defaults (care on, downsize at 65, 80+ outgoings as the 70s); older settings files converted. The outgoings reference cases were regenerated with care and downsize off. An independent review led to fixes for an automatic downsize followed by an overdue mortgage, the "Sustainable spending: not possible" note and the Outgoings screen note.

Prompt for stage 22: "Start stage 22 (home and care plan: screens and results, spec 4.20) from the `stage-21` branch. The stage 22 decisions are in spec 4.20 and STATUS.md. Publish to main when tests pass."

**Home and care plan specified (27 December 2026), spec v1.28, build plan v0.22 (documentation only):** the owner reviewed the equity release approach. Specified in spec 4.20 as stages 21 and 22: downsize, lifetime mortgage with a fixed limit, care at home, a move to a retirement home, nursing care and a sale after leaving home, with care costs moved out of the outgoings table. Owner answers to the open questions: nursing care from age 90; 50% of household bills until the empty house is sold; the full sale removed; the proposed readings accepted.

**First part year and graph interest (27 December 2026), spec v1.27:** the April bonus is included in the estimate of earlier pay; planned DC draws use the salary and bonus estimate as the income already received (with none entered, the pro-rata share as before); the graph counts interest once, when earned.

**Owner answers to the income tax review (27 December 2026), spec v1.26:** labelled as an England calculator (app name, header, footer, download file names); with no "so far" figures, earlier pay is estimated from the entered salary, replacing the average of the modelled months and the one-off DC rule of stage 4; an employee contribution above salary is an error; the graph's net income includes savings interest and deducts contributions; the table says "Income tax", splits it by person, adds pension contributions and home sale money, and splits DC draws into planned and shortfall, so each row adds up.

**Income tax review (27 December 2026):** at the owner's request. Income tax and NI for full tax years matched a separately written calculator; that check is now `test/taxAudit.test.js`. The salary, bonus, DB and State Pension inputs now say "before tax", and the employee contribution hint says it is taken before income tax. No calculation changed. Two points are recorded as open in `STATUS.md`.

**Owner answers to the consistency pass questions (27 December 2026), spec v1.25:** the outgoings tile counts all income after tax; scenario tiles show both ages at the last death; the lump sum note about cash that does not fit in ISAs is on screen. Confirmed as built: the stage 19 income gap warning choices, the stage 20 scenario range and one-off readings, and the age-55 annuity rate for a minimum pension age below 55.

**Consistency pass (26 December 2026), spec v1.24, build plan v0.20, architecture v0.11:** at the owner's request (default outgoings not reviewed). App: the Assumptions screen no longer says the ISA, cash ISA, lump sum and annual allowances rise with inflation (they are fixed, as the model already had it); the disclaimer of spec 1 is on every screen; choices and rates show their on-screen names in the newer-default list and tooltip; an empty graph no longer repeats "£1"; unused couple notes and styles removed; settings files now record spec 1.24. Documents: superseded wording removed from the spec and the Results screen described in one place; architecture note, build plan, README, validation instructions and STATUS brought up to date.

**Outgoings tile check (26 December 2026), spec v1.23:** regular spending (table and annual items) is compared with take-home pay; one-offs make the tile amber when savings are needed; red when spending cannot be covered; months after the first retirement are not compared.

**Tile colours (26 December 2026), spec v1.22:** asset tiles are red, with the reason, when funds run out by the last projected death; the outgoings tile is red when first-year spending exceeds take-home pay; otherwise green. Both asset tiles give the house value in the total.

**Values on the graph (26 December 2026), spec v1.21:** hovering near a line, or using the arrow keys, shows a dot with the tax year and value (stacked bands show their own value; scenario range lines included).

**Scenario tiles (26 December 2026), spec v1.20:** tiles are green whenever funds last to the last projected death, with any "would run out if living longer" line in red (amber tiles removed); the funds-exhausted money sentence moves from the tiles to Scenario detail.

**Results screen sections (26 December 2026), spec v1.19:** earliest retirement and sustainable spending tiles move into a Scenarios section under the graph; the scenario detail and the inheritance tax breakdown are collapsible like Year by year; all collapsible sections are closed by default.

**Review changes built (25 December 2026, stage 20), spec v1.18, build plan v0.19:** the funds-exhausted sentence is back, inside each scenario tile where money runs out, with 12-month actual figures; the outgoings tile flags early one-offs; a past start month moves to next month on loading; Load example starts next month; dated items wholly before the start month are errors; clearer dated item wording; house growth moves in the scenario range; range and market fall are judged at the last projected death and note a later run-out; Year by year stays open and looks expandable. Owner answers at the start of the stage: blocking error for any past one-off and for items ended before the start; sentence also on "Funds last" tiles with a later run-out; later run-out noted in the range and market-fall wording.

**Review of the build readings (25 December 2026), spec v1.17, build plan v0.18 (documentation only):** the owner reviewed the readings from stages 9 to 14 and 17. Changes are specified in spec 4.19 as stage 20 and not yet built: the funds-exhausted sentence returns to the scenario tiles with 12-month actual figures (it was found to be no longer shown, and to multiply a one-off by 12); the outgoings tile flags one-offs; past start months move to next month; Load example starts next month; one-offs before the start are flagged; dated item wording; house growth in the scenario range; range and market fall judged at the last projected death; Year by year stays open. Everything else confirmed as built.

**Missing-fields notice on loading (25 December 2026):** loading a one-person settings file no longer lists the unused spouse's required fields as missing. They are still listed when the spouse is switched on.

**Income gap warning, validation pack and documentation tidy (24 December 2026, stage 19), spec v1.16:** a warning on Results when income and savings cannot cover spending before the first retirement; 17 hand-worked settings files with tests; random-household tests; statutory figures rechecked; README and VALIDATION.md added; stale passages corrected. Early pension access before retirement was considered and rejected by the owner.

**Amber tiles and death markers (23 December 2026), spec v1.15:** amber when funds last to the last death but not to the model end; death markers on the graph; labelled markers removed from the key.

**Goal-seeks and cash reserve at the last death (23 December 2026), spec v1.14:** sustainable spending, earliest retirement and the cash reserve tile now use the same last-projected-death rule as the scenario tiles.

**Tiles judged at the last death (23 December 2026), spec v1.13:** green when funds last to the last projected death, with any later run-out noted; applies to Both alive too.

**Scenario tile wording (23 December 2026), spec v1.12:** one short, consistent form for all three tiles; assumptions no longer restated.

**Tile order (23 December 2026), spec v1.11:** tiles under the graph reordered; total assets at last death (with inheritance tax in its note) replaces the inheritance tax tile; the State Pension tile is removed.

**Cash reserve tile (23 December 2026), spec v1.10:** the cash reserve is a green or red tile under the graph; the explanation lines are merged into the scenario tiles.

**Tab bar switch and tile notes (23 December 2026), spec v1.9:** the display switch moved to the tab bar (Results only); the couple, cash gap and reserve notes moved into the scenario tiles.

**Scenario tiles (23 December 2026), spec v1.8:** the view switch, headline banner and three scenario tiles are now one row of tiles above the graph that choose the run shown.

**Display switch (23 December 2026), spec v1.7:** the today's money / actual values switch moved from the header to the top of Results; salary and contribution labels say today's money and rise with salary growth; a gift's amount label says today's money or pounds given.

**Death view wording (23 December 2026), spec v1.6:** views renamed You die first and Spouse dies first; both ages and dates of death quoted in their tiles and banner; tiles green when funds last.

**Stage 18 review (23 December 2026), spec v1.5:** the owner reviewed the stage 18 readings one at a time. Changed: in the death views the survivor's life expectancy is worked out from the first death; a previous-marriage tick box with separate main and home allowance percentages; a warning beside a future gift. Kept: both-alive view ages; home and other assets half each on the first death; the simple downsizing limit; the error for a passed age at death; no CSV or chart output.

**Stage 18 (22 December 2026, build), spec v1.4:** inheritance tax, report only (spec 4.18), designed with the owner in grouped question rounds. New `analysis/iht.js`, `ui/render/gifts.js`, `test/stage18.test.js`; IHT rules in `config/rules.js`; new inputs (other assets, descendants, late-spouse percentage, gifts). Projected age at death now applies to a single person, so it must be after the model start for them too. Settings format stays 1. 271 tests. No existing cash-flow result changes.

**Stage 17 (22 December 2026, build), spec v1.3, build plan v0.16:** death of one party on screen, designed with the owner in two question rounds: one tile per death run, a view switch (headline, chart, table, CSV), new fields spread across Income, Outgoings, Savings and Assumptions, survivor share as a column of the outgoings table, the couple note reworded, no mockup. New `test/stage17.test.js`; 260 tests.

**Inflation fix and after-inflation figures (22 December 2026):** after the owner's review of the inflation treatment. Fixed: today's-money **balances** were about 0.2% too high at 2.5% inflation, because a month-end balance was divided by the price index at the start of the month (`record.js` v0.6 adds `balancePriceIndex`; used by the table, chart, headline and monthly CSV). Flows, markers and the engine's results are unchanged. New: the Assumptions Rates table shows each rate after inflation (`assumptions.js` v0.4), the owner's choice over entering rates as inflation plus a margin. New `test/inflation.test.js`; 257 tests.

**Stage 16 (22 December 2026, build), spec v1.2, build plan v0.15, architecture note v0.9:** death of one party in the engine (spec 4.17), designed with the owner on 21 December in grouped question rounds; staged as 16 (engine), 17 (screens and results), 18 (inheritance tax). New inputs (annuity single or joint life, DB survivor %, age at death, death-in-service multiple, survivor share per outgoings line). Annuity rates refreshed for single life and added for joint life 50% (joint RPI estimated); **results with an annuity change**. New `engine/death.js`, `analysis/death.js`, `test/stage16.test.js`; 254 tests.

**Publishing (21 December 2026, no code change):** owner rule: publish to both `dist/index.html` on `main` and GitHub Pages. The owner added `.github/workflows/pages.yml`; spec 7.1, the build plan end-of-stage step and `STATUS.md` now record the rule. GitHub Pages replaces the private app artifact (owner, 21 December 2026).

**Stage 15 (21 December 2026, build), spec v1.1 (built), build plan v0.14, architecture note v0.8:** pre-retirement scope and input screens, built as specified. Engine and schema: `dc.lumpSumTaken` removed everywhere, `rules/dc.js` v0.3, `rules/db.js` v0.3 (no in-payment factor), `engine/phases/tax.js` v0.5 and `run.js` (no pre-start pension income), market fall only in the retirement month, three start-month errors in `schema/validate.js`. Screens: new `ui/placement.js`, `render/fields.js`, `about.js`, `income.js`, `savings.js`; `assumptions.js` v0.3, `main.js` v0.6, `store.js` v0.5; `panel.js` removed. Owner answers during the build: the DB error applies only with a DB amount above £0; the State Pension error is placed on date of birth. 235 tests.

**Spec v1.1 update, build plan v0.14, STATUS (20 December 2026, docs only):** the seven proposed readings of the stage 15 entry below were put to the owner and settled. Strict boundary (a retirement, DB start or State Pension month equal to the model start month is also an error). Settings format stays 1, the removed field ignored and listed. Moved fields on Assumptions keep their existing controls; section order is choices first (Pension realisation, State Pension, Cash reserve, Equity release, What-if settings, Rates, Allowances and ages, Model), with the minimum pension age a field beneath the allowances table. Missing required fields are listed on Results and the tab holding each is marked. The example couple already satisfies the new rules (checked in the code), kept so by a test. No new mockup. Tab bar on its own row on a narrow window, header controls wrap. Spec section 9 now has no open items for stage 15.

**Spec v1.1, build plan v0.14, architecture note v0.8 (20 December 2026, docs only; stage 15 specified, not built):** owner change after the first build, put as a review of whether the inputs panel could become screens and settled question by question. **Screens (spec 7.2, 7.2a):** six full-width screens on a tab bar under the header, in the order About you, Income, Outgoings, Savings, Assumptions, Results; the page opens on About you; no side panel or collapsed rail, and no results strip on the input screens (owner chose none); You and Spouse side by side; all fields open (no collapsible cards); Load example and Reset move into the header beside Load and Save settings, and the Run button is dropped (every edit already re-runs the model). **Field placement:** retirement age and the spouse switch on About you; salary, contributions, bonus and its pension share, and the "so far this tax year" income and tax paid on Income (anything received so far); taxable savings, cash ISA, shares ISA, ISA used, DC pot, the DB pension and house value on Savings; on Assumptions: model start month, end age, the rates, the allowances and minimum pension age, State Pension (its own section), Pension realisation (DC method, lump sum, annuity type and the drawdown strategy), cash reserve, equity release and what-if settings. **Pre-retirement scope (spec 3.0a):** the owner said the app is a pre-retirement planner not meant for anyone receiving a pension, so the "already in payment" concept is removed: retirement, DB start and State Pension months must be later than the model start month (errors naming the person), and the "tax-free cash already taken" input is removed with its rules (4.5a, 4.6, 4.7), the DB already-in-payment exemption (stage 5), the pre-start pension income in the first-year estimate (stage 5) and the start-month hit of the market-fall run (stage 10). This replaced the owner's earlier answer in the same round to give pensions in payment their own fields on Income. **Proposed, not owner decisions (spec section 9):** the boundary month, the settings format staying at version 1 with the removed field ignored on load, how the moved fields look on Assumptions, how missing required fields are flagged across three screens, example data under the new rules, no new mockup, and header wrapping. The planned change for the death of one party (11a) moves from stage 15 to stage 16. Code untouched; 222 tests unchanged.

**Stage 14 (20 December 2026, build), spec v1.0 (built), build plan v0.13, architecture note v0.7:** finish. New `output/csv.js` (annual CSV: the 22 table columns, whole pounds; monthly CSV: wide, household totals then You and Spouse columns that add up exactly, outgoings by category, one column per dated item), `ui/download.js`; the two CSV buttons are live (`ui/render/results.js` v0.3, `ui/store.js` `csvText` and `csvFileName`). Engine, additive only: `ledger.js` v0.6 (`monthRefTotals`, `monthWithdrawnByAccount`), `cashPool.js` v0.8 (the outgoings table is posted per category, ref = category id; totals unchanged), `record.js` v0.5 and `state.js` v0.8 (rows carry `refs` and `withdrawnByAccount`). Accessibility pass against WCAG 2.2 AA (spec 7.4a): skip link, chart tabs pattern with arrow keys and focus kept on redraw, polite headline announcement (replacing the results-wide live region, which was recreated on every redraw and so announced nothing), dark outlines on the chart layers, input borders `#7F8899`, white focus ring in the header, `#A87200` for the newer-default outline, 24 px minimum targets. Owner decisions (20 December): monthly CSV wide; monthly to the penny, annual whole pounds; final publish is the rebuilt `dist/index.html` on main, spec marked built as v1.0; WCAG 2.2 AA with failures fixed. Acceptance list (spec section 10) run: every item is covered by a test; six items that no test covered are in the new `test/acceptance.test.js`. New `test/stage14.test.js` (23 tests); 222 of 222 pass.

**Stage 13 (19 December 2026, build), spec v0.28, build plan v0.12, architecture note v0.6:** save and load settings. New `schema/migrate.js` (format version 1, empty migration table, step-by-step upgrade), `schema/settingsFile.js` (build and load the file, pinned older defaults), `ui/labels.js`, `ui/render/notices.js`; `ui/store.js` v0.4, `ui/main.js` v0.4 (live Save and Load buttons), `render/assumptions.js` v0.2 (newer defaults box, Update all with preview), `panel.js` v0.3, `outgoings.js` v0.2, styles. No engine change. Owner decisions (19 December): an "assumption" for save and load is every optional field with a default (badge on the field wherever it lives); format 1 is the first format, no version 0 migration (mechanism tested with a constructed older file); a start date is in the past when earlier than the current calendar month. Spec 7.6, 7.2a item 4 and section 10 amended. Fixtures: `test/fixtures/settings-v1.json` and `settings-v1-older-defaults.json`.

**Build plan v0.11 (19 December 2026):** owner asked that each stage rebuilds `dist/index.html` before committing, and that `dist/` is removed from `.gitignore` (built app tracked in the repo).

**Stage 12 (19 December 2026, build) and spec v0.27:** Assumptions screen. New `ui/render/assumptions.js`; `ui/main.js` v0.3 (third screen on the header switch), `panel.js` note updated, styles. No engine or schema change. Owner decisions (19 December): third screen with You and Spouse columns; lists only the seven rates and the four statutory allowances per person (nothing duplicated); a value set by the user is Overridden even if equal to the default, until Reset; a DB start age below the minimum pension age stays an error (spec 3.2 amended). New `test/stage12.test.js` (3 tests); 172 of 172 pass.

**Stage 11 (19 December 2026, build) and spec v0.26:** remaining inputs. New `ui/render/outgoings.js`, `output/bands.js`; `ui/render/panel.js` v0.2, `ui/store.js` v0.3, `ui/main.js` v0.2 (Results and Outgoings screens). No engine change. Owner decisions (19 December): bonus and its pension share, the State Pension amount and the drawdown strategy are editable now (rates and statutory allowances wait for the Assumptions panel in stage 12); the outgoings table and dated items are on a separate Outgoings screen; Reset restores the whole table and Copy copies a column into every visible column to its right; the spouse prompt shows each time the Include spouse switch goes on, until dismissed. New `test/stage11.test.js` (5 tests); 169 of 169 pass.

**Stage 10 (19 December 2026, build) and spec v0.25:** chart and what-if extras. New `src/analysis/` (`whatif.js`: scenario band, market fall, sustainable-spending and earliest-retirement searches; `survival.js`), `output/chart.js`, `ui/render/chart.js` (SVG chart, Assets and Income and outgoings tabs, scenario range tick box off by default, colour key). Engine, additive: `growth.js` v0.3 applies `overlays.marketFall`; `clock.dateAtAge` accepts fractional years as whole months. Owner decisions (19 December): band scope as proposed; goal-seek success is no unfunded shortfall; both searches use the central run, retirement searched from the start month to the end date; market fall shown as a headline note; life tables after 2074 improve 2074 rates 1.1% a year; two earliest-retirement tiles for a couple; survival odds conditional on alive at start, own age on the date, interpolated by month, age-99 rate held; already-retired people hit in the start month; spending search capped at 300% in 0.5% steps. Spec 4.15 amended. 164 of 164 tests pass.

**Stage 9 (19 December 2026, build):** app shell and results, no spec change. New `build.js` (esbuild bundle into one `index.html`), `src/ui/` (store, panel, results, styles) and `src/output/` `display.js`, `table.js` (22 columns), `headline.js`. Engine change, additive: monthly rows carry `withdrawnByPot` (`ledger.js` v0.5, `record.js` v0.4, `state.js` v0.7). Owner decisions (18 December): core input fields only until stage 11; stage 10 items left out of the headline; blank single-person start with a Load example button; all 22 table columns. New `test/ui.test.js` (7 tests, jsdom); 151 of 151 pass. Dev dependencies esbuild and jsdom added to `package.json`.

**Stage 8 (17 December 2026, design):** household mockups published at https://claude.ai/artifact/JFRLXu4CkXkTujeMMPPqi7 (a new canvas; the approved single-person canvas is kept). Spec v0.24: owner confirmed the proposed items of 7.2a: the extra table columns NI, dated items, unfunded shortfall and lifetime mortgage balance, and the ISAs split into cash and stocks-and-shares; reserve breached shown in orange (diamond marker); total assets at retirement for a couple at the date the last working person retires; goal-seek tiles in the main tile row; You and Spouse labels; each person's age at the end date beside the headline; a warning when the older person is over 105 at the end date; dated items listed individually in the monthly CSV. Owner approved the mockups on 18 December 2026 after layout changes: dark header banner and clearer display switch, results order (headline, chart, key, tiles, notes, scenario facts), year-by-year table collapsible and collapsed by default, ISAs listed separately in the panel summary. No code change.

**Spec v0.23 (17 December 2026):** owner clarification: the outgoings table columns (20s, 30s, 40s and so on) are always age bands of the younger person, never calendar years or decades (3.1a). The two-person outgoings column test (section 10) reworded to give the dates as consequences of the birth dates (Spouse's 50th birthday, 1 March 2030) and a second example (born 15 June 1980: 50s column from June 2030). No code change.

**Spec v0.22 (17 December 2026):** owner decision after stage 7: the zero-spouse equivalence (4.13 rule 11 and the section 10 regression test) holds only within one person's ISA allowance a year of surplus and one person's savings allowances; wording amended, the regression test comment and title say so.

**Stage 7 (17 December 2026, build):** the spouse in the engine, no spec change. `strategy/routing.js` v0.2 adds `routeHousehold` (spec 4.13 rule 4): a surplus, tax-free lump sum or sale proceeds are shared into ISAs in proportion to each person's remaining ISA allowance, each share cash ISA first then shares ISA, any excess to taxable savings split equally; with one person it equals `routeSurplus`. Used by `phases/cashPool.js` v0.7 (surplus) and `engine/events.js` v0.6 (lump sum); the two "built in stage 7" errors are gone. Funding (pro rata by tier, DC gross-up across both people, reserve across both people's cash), tax, NI, allowance fill, March top-up, horizon, outgoings column and equity release were already per person or per younger person. New: `ledger.monthTotalsByOwner`, and monthly rows carry `flowsByOwner` (you, spouse, household) adding up to `flows`. New `test/household.test.js` (20 tests) and `test/fixtures/couple.json`.

---

**Spec v0.21, architecture note v0.5 and build plan v0.8 (17 December 2026, spec fix chat):** the owner decisions of stages 2 to 6 folded into the documents. **Stage 2 (13 Dec):** a months-of-outgoings cash reserve leaves out one-off dated items (spec 4.16, 10). **Stage 3 (13 Dec):** after 2030/31 every tax, savings and NI threshold rises with prices, not only the personal allowance, higher-rate threshold and NI (4.2, 4.14, 5.4, 8, 9, new test). **Stage 4 (13 Dec):** the allowance fill is recalculated monthly, savings interest does not reduce it, a first part-year without "so far" figures uses a pro-rata allowance (4.5a, now owner-confirmed rather than proposed; the text matches the code: pensions still to come, no salary projection); new input `dc.lumpSumTaken` (tax-free cash already taken: no lump sum, withdrawals fully taxable; 3.0, 3.2, 4.6); a DC withdrawal paying for a one-off item is left unscaled in the first-year estimate (4.2). **Stage 5 (14 Dec):** a DB already in payment before the start is entered as received, with no further reduction (4.7); the first-year estimate counts a pension in the earlier months only from the month it started and never scales pensions (4.2); a DB or State Pension starting later in the tax year is allowed for in the allowance fill (4.5a). **Stage 6 (14 Dec):** no lump sum at annuity purchase if tax-free cash was already taken (4.6, 4.7); England's standard SDLT rates for all three nations, bands rising with prices after 2030/31 (4.10, 4.14, 5.3); the residential costs setting is scrapped and becomes an outgoings table line, so a full sale changes no outgoings (3.0, 3.1a, 3.1c, 3.2, 4.10, 4.13, 4.16, 5.2, 7.2a, 7.5, 8, 10); outgoings columns are decades to 69, five-year bands 70-74 to 95-99, then 100+; defaults are no bills, holidays or car from 80 and Residential costs of £60,000 a year from 80 (£85,000 total from 80), to be revisited at the end of the build; the goal-seek multiplier scales the whole table (4.15). The owner confirmed on 17 December that the "£60 from 80s" reading, the band carry-over, the DB "already in payment" rule and the code-matching allowance fill wording are decisions, not proposals. Architecture note v0.5: `engine/release.js`, `household:cash`, `ctx.pensions` and `ctx.tables`, net ledger totals, the extra `ytd` fields, outgoings bands, `dc.lumpSumTaken`, and the events, income, plannedDrawdown, tax, cashPool and growth phase notes; `spend.residential` kept but no longer posted. Build plan v0.8: stages 6, 10 and 11, and the file location corrected (the GitHub repo, not the Project docs).

**Spec v0.20 and architecture note v0.4 (12 December 2026):** the optional cash reserve, at the owner's request (new spec 4.16; built in stage 2, no code written yet). Owner decisions: a household setting with three choices (fixed amount, the default and on by default at £50,000 in today's money; off; months of outgoings, default 6, counting the outgoings table or residential costs plus dated items); the reserve is the household's taxable savings and cash ISAs together; with it on, the funding order is cash above the reserve, then stocks-and-shares ISAs, then DC, then the reserve itself, then the lifetime mortgage facility; a breach is flagged from the first month cash is below the reserve, including at the start. Spec edits: 3.2 (new row), 4.1 (third marker), 4.8 and 4.13 rule 5 (pointers), new 4.16, 5.2, 7.2a (headline note and chart marker), 7.5, 8, 9 and 10 (new tests). The owner also confirmed that the reserve is on by default and that the breach is measured after the month's funding and routing. Tests in section 10 that do not mention the reserve run with it off. Architecture note v0.4: `reserve` household input, funding tiers split at the reserve, `reserveBreach` marker and warning code, stage 2 scope. **Build plan v0.7 (12 December 2026):** stage 2 builds the reserve; stages 8 to 11 gain its note, marker and input; the header versions are brought up to date; stale references corrected (missing-day rule, bonus percentage split, Pension Tax Allowance not modelled, age-65 cash limit gone).

**Spec v0.19 and architecture note v0.3 (12 December 2026, spec fix chat):** the stage 1 decisions applied to the spec, and input defaults moved out of the schema. Code: every input default value now lives in the new data-only `src/config/defaults.js` (value, source, as-of date and default version id per default), reached through `config.defaults`; `src/schema/inputs.js` keeps only the field rules and reads the values; `validate.js` takes the dated item defaults from the same file. The ISA allowance, cash ISA limit, lump sum allowance, annual allowance and State Pension amount are not copied: their defaults are read from the 2026-27 rules in `rules.js` (the cash ISA default reads `isa.cashLimit`; the rules key was renamed from `cashLimitUnder65`, values unchanged). Required fields (date of birth, sex, ISA used this year, start month) have no default, source, as-of date or version id. Rule: changing a default means updating its default version id, including when a rules value that a default reads changes. The engine never reads defaults. No behaviour change: resolved inputs are identical to before; two schema tests added and one rewritten; stage 1 tests 24 of 24 pass. `config/config.js` loader header corrected (`CONFIG_VERSION` not bumped). Spec edits: missing-day rule in 3.1 and 4.1 (no longer proposed); bonus as a percentage split in 3.1, 3.2, 4.12, 8 and 10 (the pension share is salary sacrifice and the £2,000 NI cap applies to it; split test case added); defaults held in `defaults.js` with statutory defaults read from the rules (3.2, 5, 6, 8); sex required, date of birth and ISA used required, other £ position fields default £0, and the choice defaults (3.0, 3.1, 3.2). Architecture note v0.3: `config/defaults.js` added to the module map, section 3.1 rewritten for defaults as data, extension point, principle 2, testing structure and the engine rule that it never reads defaults.

**Stage 1 and architecture note v0.2 (11 December 2026):** foundations built (`src/core/`, `src/schema/`, `src/model/`, engine skeleton, minimal annual CSV and command line; 22 tests pass). Owner decisions at the start of the stage: a 29 February birthday is 1 March in non-leap years; sex is in the schema now, per person, required; date of birth and ISA used this year are required, other £ position fields default to £0; choice defaults are drawdown, lump sum not taken, level annuity, lifetime mortgage, automatic trigger, trigger age 75 and downsize 60%. Architecture note v0.2: `config/config.js` as the single entry point; the rule loader is `core/ruleSets.js`; rates and percentages are fractions; the save-file person field `allowances.cashIsaUnder65` is named `allowances.cashIsa` (cash limit now applies at all ages); `household.startMonth` and dated item months are `{y, m}` in the raw inputs and month indices in resolved inputs; the lifetime mortgage is held as a negative balance in a liability account; the horizon's end month (younger person's end-age birthday month) is not modelled; a minimal `output/annual.js` and `cli/run.js` are built from stage 1 so every stage has a command-line copy. After review the owner decided: the bonus is a user-chosen percentage split between savings and pension (`work.bonusToPension`, default all to savings), replacing the two-choice route; a day missing from a month is the 1st of the next month (generalising the 29 February rule). Spec edits for these and the stage 1 defaults were applied in v0.19 (see above). Index months before the start extrapolate back at the first month's rate (owner confirmed).

**Spec v0.18 (10 December 2026, spec fix chat):** the stage 0 results applied to the spec. Cash ISA limit £20,000 at all ages, age-65 rule dropped, cash-ISA-first routing kept (3.2, 4.8, 5.4, 8; noted that routed money now all goes to the cash ISA). Savings rates 24/44/49% from 2027/28, personal savings allowance and £5,000 starting rate unchanged, personal allowance against non-savings income first from 2027/28 (4.2, 5.4, 8). Pension Tax Allowance removed (4.2, 4.9, 5.4, 8). LTV replaced by L&G single and joint tables of 26/08/2026 (4.10, 4.13, 5.3, 8). State Pension age for births 6 Apr 1977 to 5 Apr 1978 as fixed dates; rise to 68 under review (4.9). Life tables source ONS 2024-based, data not yet loaded (5.3, 9). Monthly NI thresholds filled in (4.2, 5.4). Section 9 verification tasks marked done, with the post-2030/31 indexing rule added as proposed. Tests in section 10 updated (State Pension 2027/28 tax £93.28, ISA routing and top-up at £20,000, new State Pension age and LTV tests). Consequential fixes outside the listed sections: 3.1 ISA-used note, the dated-changes example in 6, and new stage 0 sources in 12.

**Stage 0 (10 December 2026):** verification done and `src/config/` created (rules by tax year, tables, sources). Changes found and the owner's decisions: (1) Budget 2026 reversed the £12,000 cash ISA limit, so the cash ISA limit is £20,000 at all ages; cash-ISA-first routing kept. (2) Savings income tax from 2027/28 is 24/44/49% as announced at Budget 2026 (22/42/47% enacted, kept as a note). (3) Lifetime mortgage LTV updated to L&G's table of 26/08/2026: the single table with the spouse off, the joint table with the spouse on, by the younger person's age. (4) The Pension Tax Allowance is not modelled. (5) The State Pension age for those born 6 April 1977 to 5 April 1978 is a fixed-date table. (6) The life tables source is now ONS 2024-based; data not yet loaded. The spec edits for v0.18 are listed in `STATUS.md`, waiting to be applied.

**Build plan v0.6, spec v0.17 and architecture note (10 December 2026):** stages renumbered as whole numbers before any build work started, at the owner's suggestion. Old to new: 0→0, 1a→1, 1b→2, 2→3, 3a→4, 3b→5, 4→6, 4b→7, 4c→8, 5→9, 6→10, 7→11, 8→12, 9→13, 10→14, 11+→15+. References in the spec (what-if extras now stage 10, mockups stage 8, planned change after stage 14) and the architecture note updated. Entries below this one use the old numbers.

**Architecture note v0.1 and build plan v0.5 (10 December 2026):** at the owner's request, added `UK-Retirement-Model-Architecture.md` (module map and layers, core data shapes, monthly phases, extension points, conventions, testing structure and performance budget). Spec section 6 now points to it, and the build plan makes it required reading for stages 1a to 4b.

**v0.17 (10 December 2026):** the owner's decisions on the independent review (`UK-Retirement-Model-Spec-Review.md`). (1) **Drawdown:** the default strategy now fills each person's personal allowance from their DC pot every tax year after DC access; spare cash is routed as a surplus (new 4.5a). The original order (savings first) stays available as an option. (2) **Unfunded shortfall:** unmet outgoings are treated as not spent and totalled; a **cash gap** marker shows a gap while money is still locked, separately from **funds exhausted** (4.1). (3) **Tax timing:** PAYE-style cumulative tax with pro-rated bands and a **March true-up** to the exact annual liability (4.2). **First year:** optional per-person inputs for taxable income and tax paid so far this tax year; otherwise a run-rate estimate that scales regular income only (4.2). (4) **NI:** worked out monthly per pay period, and stops at State Pension age (4.2). **Salary sacrifice:** from 6 April 2029 only the first £2,000 a year is free of NI (4.12). (5) **DB:** new scheme normal pension age (default 65); the DB start age defaults to it; early-retirement reduction of 4% a year; optional caps on revaluation and increases, defaulting to none (4.7). (6) **State Pension:** stays inflation-only (prudent). The Pension Tax Allowance announced in October 2026 is a verification task (4.9, 9). (7) **ISAs:** separate **cash ISA** and **stocks-and-shares ISA** pots per person (shares ISA default growth 5.0%); the £12,000 cash ISA limit under 65 from 6 April 2027 (to verify); money goes into the cash ISA first, and is drawn from the cash ISA first (4.8). (8) **One price index** and a stated uprating rule, so nothing is double counted (new 4.14). (9) **Equity release:** the lifetime mortgage is a **drawdown facility** used only to meet shortfalls; no release of any kind before the younger person is 55; residential costs default £60,000; moving costs are £5,000 + 1.5% of the sale price + Stamp Duty on a downsize purchase (4.10). (10) **Annuity rates above 75** are held at the age-75 rate (5.3). (11) **Dated spending items** (new 3.1c). (12) **What-if extras** built with the chart in stage 6: scenario band, market-fall test, goal-seek for sustainable spending and earliest retirement, and survival odds (new 4.15). (13) **Couple notes:** a caveat under the headline and a prompt to review outgoings when a spouse is added (7.2a). (14) **Build choices:** rates as monthly series, tax rules by tax year, an integer month clock, a posting ledger with a summary mode, one input schema, and a bisection solver (section 6). (15) The change history moved to this file. (16) Corrections: the equity release acceptance test, the outgoings column relevance wording (model start date), and 4.3 now lists State Pension and annuity income while working.

**v0.16 (9 December 2026):** the build proceeds one stage at a time, and Claude stops after each stage and asks the owner to confirm before starting the next (section 0 item 6; build plan v0.3 principle 9 and section 4).

**v0.15 (9 December 2026):** a spouse can now be added, giving a household of one or two people modelled as a single model. (1) New 3.0 and 3.1b: inputs split into per-person and household; an Include spouse switch, off by default. (2) New 4.13 sets the two-person rules: separate tax; pooled household cash; shortfall drawn in the existing order, pro rata to balances within each tier; surplus, lump sums and sale proceeds fill both ISA allowances (in proportion to remaining allowance) and then split 50/50 into taxable savings. (3) Both people alive to a common end: the projection ends when the younger person reaches the end age. (4) Outgoings column, equity release trigger age and lifetime mortgage loan-to-value use the younger person's age. (5) On-screen results show household totals only; per-person detail in the monthly CSV. (6) Survivor benefits and inheritance are a planned change after the first build (11a). (7) New acceptance tests; build plan v0.2 gains stages 4b and 4c. Marriage allowance, transfers between spouses, joint-account interest splits and inheritance tax are not modelled in v1. Consequences noted: lump sums can land in the other person's ISA (an implied transfer between spouses), and the older person is older than the end age at the end date.

**v0.14:** added the reviewed screen design (7.2a), based on the owner-approved mockups at https://claude.ai/artifact/DuSnvV9aULV2Yj1wmvzS5M. Outgoings table hides irrelevant columns (Option A); the left input panel stays, collapsible to a narrow rail; chart markers and year-by-year table approved as drawn.

**v0.13:** from the 80s onward the Care costs default is £15,000 (not £10,000), so the 80s, 90s and 100+ columns total £40,000, the same as every other decade.

**v0.12:** O5(b) confirmed: a person under 20 uses the 20s column. Default outgoings differ by decade: from the 80s onward Holidays and Car & Travel default to £0 and Care costs to £10,000 (changed in v0.13).

**v0.11:** owner answered O1 to O4. The table replaces both the current outgoings input and the £30,000 retirement figure; the annual table shows total outgoings while the monthly CSV shows each category; default cells set (total £40,000); the table gains 20s, 30s and 40s columns, with irrelevant columns hidden or disabled.

**v0.10:** outgoings became a table of annual amounts by age decade and category, with a calculated total; "outgoings after a full sale" renamed "residential costs"; every figure in today's money.

**v0.9:** loading an older file keeps the saved assumption values; the app makes this clear and highlights assumptions with newer defaults (7.6).

**v0.8:** saving and loading of settings to a local file, designed for loading into later versions (7.6).

**v0.7:** yearly ISA top-up timing confirmed (final month of each tax year, March).

**v0.6:** part-year start reading confirmed; ISA allowance used this tax year is a required input; bonus has two choices, with the pension route treated as salary sacrifice; pension annual allowance gives a warning only; contributions in £ per year; moving costs apply to a downsize and a full sale, not a lifetime mortgage; all inputs in today's money.

**v0.5:** chart and table annual, with monthly detail in a CSV; monthly conventions accepted with no double counting of earlier months; bonus in today's money, growing with salary, all to pension or all to savings; yearly ISA top-up after outgoings; after a full sale a new outgoings figure applies and proceeds go to the most tax-efficient pot; moving costs input (default £10,000).

**v0.4:** date of birth, the monthly engine, separate employee and employer contributions, the April bonus, the lump sum rules, and the today's-money default.

**v0.3:** house equity and "funds exhausted" settled, flat £20,000 ISA allowance, user-set DB start age, employee NI, higher tax rates, fixed but editable lump sum allowance, today's-money outgoings, no debts, and the global display switch.

**v0.2:** shortfall marker defined as "funds exhausted", surplus rule set, DB revalues with inflation, judgement-based defaults accepted.

**v0.1 (8 December 2026):** first baseline specification.

---

## Build plan history (old stage numbers)

**Build plan v0.5 (10 December 2026, old stage numbers):** added the architecture note (`UK-Retirement-Model-Architecture.md`): module map and layers, core data shapes, the monthly step as named phases, extension points, conventions and a performance budget. **Stages 1a to 4b read it in full; stages 5 to 10 read its sections 2, 3 and 8.** Changes to it during a stage are recorded in `STATUS.md` and applied at the end of the stage.

**Build plan v0.4 (10 December 2026, old stage numbers):** updated for spec v0.17 (the owner's decisions on the independent review). (1) Stage 0 gains new verification items and tables (Pension Tax Allowance, cash ISA limit, salary sacrifice NI limit, monthly NI thresholds, SDLT bands, ONS life tables) and sets up rules **by tax year**. (2) Stage 1 gains the foundations the owner adopted (input schema, integer month clock, price and earnings indices, rates as series, posting ledger with summary mode, config loader by tax year), the three savings pots, dated spending items and the unfunded shortfall account with the cash gap and funds exhausted markers. Because it has grown, it is **split into 1a and 1b (proposed)**. (3) Stage 2 uses PAYE-style tax with a March true-up, the optional "so far this year" inputs, and monthly NI stopping at State Pension age. (4) Stage 3 adds the personal allowance fill strategy, the bisection solver, the DB changes, the uprating rule and the salary sacrifice NI limit; **split into 3a and 3b (proposed)**. (5) Stage 4 uses the lifetime mortgage drawdown facility, the new moving costs and no release before 55. (6) Stage 6 adds the what-if extras. (7) Stage 7 adds the dated items list and the couple prompts. Stage sizes are re-estimated.

**Build plan v0.3 (9 December 2026, old stage numbers):** every stage stops when it is finished and waits for the owner's confirmation before the next stage begins (principle 9 and section 4).

**Build plan v0.2 (9 December 2026, old stage numbers):** the spouse addition (spec v0.15): a people list from stage 1, new stages 4b (spouse in the engine) and 4c (updated mockups), and the planned change after stage 10 (spec 11a).

---

## Build plan version notes (moved from the plan, 26 December 2026)

**Changes in v0.19 (25 December 2026):** stage 20 built.

**Changes in v0.18 (25 December 2026):** stage 20 added (changes from the review of the build readings, spec 4.19); not yet built.

**Changes in v0.17 (24 December 2026):** stage 19 (income gap warning, validation pack, documentation) added and built; stage 17 marked done.

**Changes in v0.16 (22 December 2026):** stage 17 built.

**Changes in v0.15 (22 December 2026):** the death-of-one-party change is split: stage 16 (engine, done), stage 17 (screens and results), stage 18 (inheritance tax).

**Changes in v0.14 (20 December 2026):** a new **stage 15, pre-retirement scope and input screens**, inserted after the first build at the owner's request (spec 3.0a, 7.2, 7.2a). The planned change for the death of one party (spec 11a) is renumbered **stage 16**.

**Changes in v0.13 (20 December 2026):** stage 14 done: the CSV layouts, precision, accessibility standard (WCAG 2.2 AA) and the meaning of final publish (the rebuilt `dist/index.html` on main) are owner decisions recorded in spec 7.4 and 7.4a; the first build is complete.

**Changes in v0.12 (19 December 2026):** stage 13 notes: format 1 is the first settings format (no version 0 migration); every optional field with a default carries the override flag and default version id; the "newer default" badges show on every screen.

**Changes in v0.11 (19 December 2026):** the end-of-stage step rebuilds `dist/index.html` before the commit, and `dist/` is no longer git-ignored.

**Changes in v0.10 (19 December 2026):** stage 12 lists only the rates and the four statutory allowances (the other assumptions stay in the inputs panel and on the Outgoings screen), on a third screen; Default and Overridden badges only, "Newer default available" moves to stage 13.

**Changes in v0.9 (19 December 2026):** stage 11 also covers the bonus inputs, the State Pension amount and the drawdown strategy; the outgoings table and dated items are on a separate Outgoings screen. Rates and statutory allowances stay for stage 12.

**Changes in v0.8 (17 December 2026):** files live in the GitHub repo, not the Project docs (section 2 and section 4 step 4); the stage 2 to 6 decisions folded in (spec v0.21). Stage 6 now has no separate residential costs setting: Residential costs is a line in the outgoings table, a full sale changes no outgoings, and the SDLT treatment is settled. Stage 10's sustainable-spending goal-seek scales the whole outgoings table, including that line. Stage 11's outgoings table has five-year bands from 70 and the extra line, and the equity release inputs lose the residential costs field. Stage 11 also shows the tax-free cash already taken input beside the lump sum choice.

**Changes in v0.7 (12 December 2026):** stage 2 now also builds the optional cash reserve (spec 4.16); the header versions are brought up to date; stale references corrected (the 29 February rule is now the missing-day rule, the bonus has a percentage split, the Pension Tax Allowance is not modelled, and the age-65 cash limit no longer exists). Stages 9, 10 and 11 gain the reserve's headline note, chart marker and input.

**Changes in v0.6 (10 December 2026):** stages renumbered as whole numbers, with no lettered parts, before any build work started. Old to new: 0→0, 1a→1, 1b→2, 2→3, 3a→4, 3b→5, 4→6, 4b→7, 4c→8, 5→9, 6→10, 7→11, 8→12, 9→13, 10→14, 11+→15+. Any later insertion is handled by renumbering, not by letters. The earlier version notes moved to `CHANGELOG.md`.

---

## Stage notes (moved from STATUS.md, 26 December 2026)

Historical: written at the time of each stage, so later changes may have overtaken them.

### Current stage
**Stages 0 to 20 are built and published.** `node --test`: **318 tests, 318 pass**.

**Stopped: waiting for owner confirmation before any further stage.** No further stage is planned in the build plan. Only if the owner has confirmed: ask which item under "Waiting for review" to take up, and ask its design questions first.

Where an older reading below has since been overtaken (Run button, "tax-free cash already taken", view switch, death tiles, State Pension tile, spec 4.19), the later spec applies.

### Stage 20 (owner, 25 December 2026)
- Built all nine items of spec 4.19. Tests in `test/stage20.test.js`.
- Owner answers: any past one-off is a blocking error, as is an item ended before the start; the funds sentence also shows on "Funds last" tiles with a later run-out; range and market fall note a later run-out.
- Changes to existing results: the scenario range now moves house growth; the range and market-fall wording is judged at the last projected death.
- Checked in headless Chrome at 1280 and 390 px. Not checked: a screen reader or a real phone.

### Readings I chose in stage 20 (please confirm)
1. The funds sentence's figures follow the display switch, so it is left out of the screen-reader headline announcement (it is read with the tile).
2. When only one of the two range scenarios runs out by the last death, the sentence names each scenario separately.
3. "One-offs in the first 12 months" counts what the run actually pays, in the display basis.

### Stage 19 (owner, 24 December 2026)
- Early pension access was considered and **not** adopted: the DC pot stays locked until the later of retirement and the minimum pension age. Instead Results warns of spending that cannot be met before the first retirement (spec 4.1a).
- Validation pack: see `VALIDATION.md`.
- Choices I made: the warning sits above the scenario tiles, reads the both-alive run and ignores a year short by less than £1.

### Waiting for review
- Automatic equity release: extra savings can move the trigger and give a slightly worse result (owner to review later).
- Outgoings table defaults (owner to review their own expected figures first).
- Not tested: screen reader, real phone, 400% zoom.
- Seen, not changed: with no assets at all, the chart axis repeats "£1".

### Stage 18 review (owner, 23 December 2026)
All questions settled; see CHANGELOG. Not checked: a screen reader or a real phone.

### What stage 17 added
- Fields: `db.survivorPct` (Savings), `death.serviceMultiple` (Income), `survivorShare.<line>` (column on Outgoings), `dc.annuityLife` and `death.age` (Assumptions). All hidden with the spouse off. `AWAITING_SCREEN` is gone.
- Results: one tile per death run; a view switch (`store.viewRun`) for headline, notes, tiles, chart, table and CSV; chart death marker; reworded couple note.
- Checked in headless Chrome at 1280 and 390 px. Not checked: a screen reader or a real phone.

### Readings I chose in stage 17 (reviewed by the owner, 25 December 2026; changes in spec 4.19)
1. A dead person's age shows "–" in the table and is blank in the CSV.
2. The chart drops the deceased's later markers; a later DB start reads "DB survivor pension".
3. Reset table also resets the survivor shares.
4. The two death tiles stay visible while a death run is viewed.
5. In a death run, someone who dies before retiring does not set the "assets at retirement" date, and is left off the State Pension tile if they never draw it.
6. The Death of one party section sits after What-if settings.

### What stage 16 added
- `engine/death.js`, `analysis/death.js` (`deathRuns`, `lifeExpectancyAge`); death event, survivor income, inherited pot, survivor outgoings, single LTV table and survivor's age; `horizon(inputs, survivorId)`; posting types `death.transfer`, `death.inService`.
- New inputs: `dc.annuityLife`, `db.survivorPct`, `death.age`, `death.serviceMultiple`, `survivorShare.<line>`. **They have no screen fields yet** (`AWAITING_SCREEN` in `ui/placement.js`); stage 17 adds them.
- **Changes to existing results:** annuity rates refreshed, and an annuity for a couple is now joint life by default. It cannot be switched to single life on screen until stage 17 (a saved settings file can set it). Drawdown results are unchanged.
- Older settings files load with the new fields listed as defaulted (format stays 1). Test fixtures gained the new entries; annuity figures in `release` and `stage6` tests updated.

### Readings I chose in stage 16 (confirmed by the owner, 22 December 2026)
1. An inherited pot is drawn **only for shortfalls**: the fill-personal-allowance withdrawals come from the survivor's own pot only.
2. A joint-life annuity paid to the survivor is tax free if the death was before 75; a DB survivor pension is always taxable.
3. The deceased's tax is refunded month by month to March (full year's allowance).
4. Inherited ISAs use none of the survivor's ISA allowance.
5. Life expectancy is measured from the model start and rounded to the nearest year; under 30 there is no default.
6. Death-in-service is salary only (not bonus), grown with salary growth; no lump sum and death benefit allowance check.
7. Inherited withdrawals use none of the survivor's lump sum allowance.
8. Joint rates assume a partner three years younger whatever the real gap; joint RPI rates are estimated; the figures came through a third-party site.

### Next
Still due: revisit the outgoings table defaults (see Other open items).

### Publishing
**Publishing (owner, 21 December 2026):** the app is published to both `dist/index.html` on `main` and GitHub Pages (https://sgtbilko.github.io/UK-Pension-Modeller/). `.github/workflows/pages.yml` runs on every push to `main`: it runs the tests, builds from `src/` and deploys only if they pass.

### What stage 15 added
- **Step A, model and schema (spec 3.0a).** Removed `dc.lumpSumTaken` (schema, defaults, labels, settings file, UI, `events.js`, `rules/dc.js`); removed the DB "already in payment" factor (`rules/db.js` v0.3: `dbFactor` is always the early-retirement reduction) and the pre-start pension income in the first-year estimate (`run.js`, `engine/phases/tax.js` v0.5); the market fall now applies in each person's retirement month only (`growth.js`). Three new errors in `schema/validate.js`, each naming the person: retirement month, DB start month (only when the DB amount is above £0) and State Pension month must be strictly later than the model start month (the State Pension error sits on date of birth). A settings file holding `lumpSumTaken` loads with it ignored and listed; format stays 1.
- **Step B, screens (spec 7.2, 7.2a).** Six screens on a tab bar under the header (About you, Income, Outgoings, Savings, Assumptions, Results; the page opens on About you). New `ui/placement.js` (which field is on which screen, as data), `ui/render/fields.js` (shared field rows and the You/Spouse two-column grid; the old `panel.js` is gone), `render/about.js`, `income.js`, `savings.js`; `assumptions.js` v0.3 has the sections Pension realisation, State Pension, Cash reserve, Equity release, What-if settings, Rates, Allowances and ages, Model. Header: display switch, Load settings, Save settings, Load example, Reset (no Run button). A tab holding a missing required field shows a mark; Results lists what is missing with the tab name. Tab pattern with arrow keys, Home and End; `ui/main.js` v0.6, `store.js` v0.5.
- **Tests removed or rewritten.** Removed: the three "tax-free cash already taken" tests (`dc`, `stage6`, `stage11` assertions), the DB "already in payment" test, and the first-year cases for pensions that started before the model start. Rewritten, because the old scenarios had someone already retired or past State Pension age at the start: `dc`, `db`, `household`, `savings`, `stage6` (annuity now bought at 78 in 2040, downsize tests use a person born 1962), `tax`, `whatif` (market fall in the start month now tests that nothing falls), `acceptance`, `ui`, `stage11`, `stage14` (screen navigation, chart tab selectors). Fixtures `settings-v1*.json` lost their `lumpSumTaken` entries. Settings `specVersion` still reads 0.28 (not changed).

### Readings I chose in stage 15 (confirmed in the session)
1. The DB start error applies only when a DB amount above £0 is entered. 2. The State Pension error is shown beside date of birth.
3. Consequence to be aware of: since State Pension age must be after the start, nobody older than about 66 to 68 can be modelled, so the annuity rate held above age 75 only applies to someone who retires after 75.
4. The Spouse column heading and spouse cells are hidden while the spouse switch is off; the single-person layout is capped at 520 px wide.
5. Not tested here (no screen reader or phone): the tab bar on a real narrow window, the mark's wording to a screen reader. A headless Chrome screenshot of About you looked right.

### What stage 14 added
- **CSV files.** `src/output/csv.js` v0.1 (pure functions: `annualCsv`, `monthlyCsv`, `csvField`, `PERSON_MEASURES`), `src/ui/download.js` (browser download, also used by Save settings), `store.csvText` and `store.csvFileName`, live buttons in `render/results.js` v0.3. Layouts are in spec 7.4 (owner decisions 20 Dec: monthly wide, monthly to the penny, annual whole pounds).
- **Engine, additive only.** `ledger.js` v0.6 totals by posting ref and withdrawals by source account; `cashPool.js` v0.8 posts the outgoings table per category (ref = category id; the total is unchanged); `record.js` v0.5 and `state.js` v0.8 put `refs` and `withdrawnByAccount` on each monthly row. All 193 earlier tests passed unchanged.
- **Accessibility pass (WCAG 2.2 AA), spec 7.4a.** Fixed: input and select borders (1.83:1 to 3.57:1), focus ring inside the dark header (1.88:1; now white), newer-default outline (2.95:1 to 4.14:1), pale chart layers (taxable, cash ISA, house were 1.6 to 2.6:1 against white; every layer now has a dark outline, 15:1), small controls (24 px minimum), no skip link (added), chart tabs without panel, roving tab stop or arrow keys (added), keyboard focus lost when the chart or scenario tick box redrew (now restored by `data-fk`), and a results-wide live region that was recreated on every redraw and so announced nothing (replaced by one polite status line carrying the headline, announced once per change).
- **Acceptance list (spec section 10) run.** Checked by reading the test titles against each bullet: every item maps to a test. Six items no earlier test covered are in `test/acceptance.test.js`: real equals nominal at 0% inflation and growth (table), today's-money outgoings unchanged across an age band, the default outgoings step from £3,333 to £7,083 at the 80th birthday, a lifetime mortgage can only delay funds exhausted, nothing recorded before the start date (one month of growth in month one), and hidden outgoings columns surviving save and load. No acceptance test failed. Section by section: Tax and NI, First tax year and Invariants (`tax`, `config`, `core`, `dc`, `acceptance`); Dates, ISAs and savings, Shortfalls and markers, Cash reserve (`core`, `savings`, `tax`, `ui`, `acceptance`); Drawdown strategy and Pensions (`dc`, `db`, `stage6`); Equity release (`release`, `stage6`, `acceptance`); Outgoings and dated items (`savings`, `stage11`, `schema`, `acceptance`); What-if extras (`whatif`); Save, load and display (`stage13`, `stage12`, `ui`, `stage14`, `acceptance`); Two-person household (`household`, `stage14` for exports).

### Readings I chose in stage 14 (reviewed by the owner, 25 December 2026; changes in spec 4.19)
1. Annual CSV age column is text such as `56/52` (as on screen); negatives use a plain minus sign; headers are the on-screen labels.
2. File names `uk-retirement-model-{annual|monthly}-{todays-money|actual-values}-YYYY-MM-DD.csv`; a UTF-8 byte order mark is added to the download so spreadsheets read accented names correctly (the text from `csvText` has none).
3. The household column in the monthly CSV is the sum of the rounded You and Spouse figures, and the outgoings and dated item totals are the sums of the rounded columns beside them, so groups add up exactly; each figure is therefore within 1p per person of the engine's total (tested).
4. Monthly columns I added beyond the spec's list: DC tax-free lump sum, taxable, cash ISA and S&S ISA drawn, ISA top-up, savings interest, growth, surplus routed, sale proceeds and moving costs, lifetime mortgage drawn and interest, house value, and house and mortgage growth. Price index is shown as the actual index in both bases; every other money column follows the display switch month by month.
5. "Outgoings by category" is the seven lines of the outgoings table (Residential costs included); the CSV has one column per dated item, headed `Dated item: name`.
6. Accessibility: tables are not named individually because each sits in a named, keyboard-reachable scroll region (checked by test). Dark chart outlines were chosen over changing the five layer colours, so the look is the same apart from thin lines. No autocomplete attributes were added to the date of birth fields.
7. Not tested here (no browser or screen reader available): a real screen reader, 400% zoom and reflow, a phone's touch targets. The owner should try these.

### Observations not changed in stage 14
- The collapsed Year by year section closes again whenever results redraw (for example when an input in the panel changes). It is not a WCAG failure; remembering the open state is a small change if wanted.
- Adjacent dark layers (stocks-and-shares ISAs and DC pots) are told apart by the outline and by the table and key, not by colour contrast alone.

### What stage 13 added
- `src/schema/migrate.js` v0.1: format version 1, an empty migration table, `migrate()` upgrading one step at a time (a note for each change; an error if a step is missing; a newer format is returned for a best-effort load).
- `src/schema/settingsFile.js` v0.1 (pure functions): `buildSettingsFile` and `loadSettings`. File layout: `format`, `formatVersion`, `app`, `specVersion`, `savedAt`, `defaultsAsOf`, `display`, `household` (start month, dated items), `people` (required fields), `values` (every other field with a default, as `{ value, overridden, dv }` under its key). Loading keeps saved values; a field not overridden and saved with an older default version id is kept as saved and "pinned" (Newer default available).
- `ui/store.js` v0.4: pins, `settingsText`, `loadSettingsText`, `newerDefaults`, `previewUpdate`, `applyNewerDefaults`, notices. `ui/main.js` v0.4: Save settings (browser download) and Load settings (file picker) are live. `ui/render/notices.js`: load banner with counts and lists, load error, save note, applied-update note. `ui/labels.js`: names and value formats. `assumptions.js` v0.2: Newer defaults box (per-item button, Update all with preview and confirm). `panel.js` v0.3 badge beside a field; `outgoings.js` v0.2 amber outline and note.
- No engine change. Fixtures: `test/fixtures/settings-v1.json` and `settings-v1-older-defaults.json` (four fields saved at older default versions). Spec 7.6, 7.2a item 4 and section 10, the build plan and the architecture note were amended (CHANGELOG).
- Owner decisions (19 Dec): an "assumption" is every optional field with a default (badge wherever the field lives); format 1 is the first format, no version 0 migration (mechanism tested with a constructed older file); a start date is in the past when earlier than the current calendar month.

### Readings I chose in stage 13 (reviewed by the owner, 25 December 2026; changes in spec 4.19)
1. File name `uk-retirement-model-settings-YYYY-MM-DD.json`; the layout above. The personal-details note appears after saving (as a dismissible banner), not in a dialog before it.
2. Not tracked for default versions: the dated items' optional "inflation-linked" field (saved inside the item as the user's own entry), the display basis (saved as the display setting) and the page state (chart tab, scenario range tick box, open cards, current screen).
3. A non-overridden entry with the current default version id but a different value: the current default is used and the entry is listed under Ignored. A non-overridden entry with an older version id is badged even if its value equals the current default.
4. Rejected values (listed with the reason): the field takes its default, a required field is left blank. A fifth count, Rejected, is shown beside the four in the spec; required fields missing from the file are listed separately.
5. A missing start month takes the page's default (first of next month). A dated item with a missing or repeated id gets a new id, listed as defaulted. A file in a newer format loads with a warning.
6. Editing or resetting a pinned field takes it out of "Newer default available" (the Reset button on an Assumptions row then means "use the newer default"). Load example and Reset clear pins and notices. Loading replaces all inputs (nothing is merged) and clears the spouse prompt.
7. Update all's "headline after" is one extra run of the main model (no what-if runs); the preview shows the headline sentence only. Saving is never blocked by invalid inputs.
8. A saved file keeps the older version id of a pinned field, so the update stays available after saving again.

### What stage 12 added
- `src/ui/render/assumptions.js` v0.1: the Assumptions screen (header switch Results / Outgoings / Assumptions). Household table: inflation, salary growth, cash, stocks and shares ISA, pension, house, lifetime mortgage rates. Each person table: ISA allowance, cash ISA limit, lump sum allowance, annual allowance, with You and Spouse columns (Spouse only while the spouse switch is on). Each cell: value, Default / Overridden badge, Reset; each row: source or basis and as-of date read from the schema. Rows are the listed paths only; default, source, as-of and dv come from the schema fields.
- `ui/main.js` v0.3, `panel.js` note, `styles.css`. No engine, schema or store change.
- Owner decisions (19 Dec): third screen; only items with no field elsewhere; a user-set value is Overridden even if equal to the default until Reset (clearing the box also resets); DB start age below minimum pension age stays an error (spec 3.2 amended).

### Readings I chose in stage 12 (reviewed by the owner, 25 December 2026; changes in spec 4.19)
1. Rates and allowances are typed as in the inputs panel: rates as percentages, allowances in pounds. The input shows the value in use (default or override) rather than a blank placeholder.
2. Validation messages appear under the cell (rate must be above −100%, money 0 or more); an ISA allowance below the ISA used this year is reported on the ISA used field.
3. No "Reset all" button (spec asks for per-row reset only).
4. "Newer default available" and "Update all" were built in stage 13.

### What stage 11 added
- `src/ui/render/panel.js` v0.2: every remaining per-person and household input. Per person: bonus and share sent to pension, retirement choices (minimum pension age, State Pension amount, drawdown or annuity, tax-free cash already taken, lump sum, annuity type), a Defined benefit card (amount, normal pension age, start age, early reduction, revaluation and increase caps) and an optional This tax year so far card (taxable income and tax paid). Household: drawdown strategy, cash reserve (off, fixed amount, months of outgoings), equity release (switch, method, trigger, trigger age, downsize %, moving costs) and the what-if settings (four switches, band changes, market fall size). Fields that do not apply are hidden or locked, with a note.
- `src/ui/render/outgoings.js` and `output/bands.js`: the Outgoings screen (header switch Results / Outgoings). Age-band table with only the bands the younger person reaches, total row, monthly equivalent row, per-cell default shown as the placeholder, changed cells outlined, Reset table, and a Copy button on each column. The dated spending items list (add, edit, delete).
- `ui/store.js` v0.3: screen, spouse prompt, outgoings and dated item operations. `ui/main.js` v0.2: screen switch and the spouse prompt banner (shown each time the spouse switch goes on, until dismissed or reviewed).
- The couple caveat and the headline warnings (annual allowance naming the person, over 105) were already built in stage 9; the new warnings beside fields are the DB early start and the bonus salary sacrifice treatment.
- No engine change. Owner decisions (19 Dec) are in CHANGELOG and spec 3.1a, 7.2a.

### Readings I chose in stage 11 (reviewed by the owner, 25 December 2026; changes in spec 4.19)
1. Copy: each column header (except the last visible one) has a Copy → button that copies that column's values into every visible column to its right; hidden columns are untouched. Reset table clears every override, hidden columns included. Clearing one cell goes back to its default.
2. Add item creates a one-off of £0 starting in the model start month, so the results keep running. Changing it to annual shows "end month is required" and hides results until an end month is entered (I did not choose an end month for it).
3. Rates and statutory allowances are now on the Assumptions screen (stage 12).
4. Percent fields are typed as percentages (band changes as percentage points). A blank number field means the default; selects and yes/no fields store the chosen value once changed.
5. With an annuity the lump sum is shown as Yes and locked; with tax-free cash already taken it is shown as No and locked (the stored lump sum value is not changed). The annuity type is greyed out with drawdown.
6. State Pension left blank uses the full new State Pension (£12,547.60 in 2026/27); the field says to enter the gov.uk forecast.
7. Moving costs fields show only for a downsize or full sale; trigger age only when the trigger is "at an age"; downsize % only for a downsize.
8. With a date of birth or start month missing, the outgoings table shows every column.
9. Decided 19 Dec: stays an error; spec amended.

### What stage 10 added
- `src/analysis/whatif.js`: scenario band (series overlay), market fall (`overlays.marketFall`, applied in `growth.js` v0.3), `sustainableSpending` (integer steps of 0.5%, cap 300%), `earliestRetirement` (whole months, per person), `survivalAt`; `survival.js` (life tables, conditional on alive at start). About 0.5 to 1.3 s for the full set. The main results are untouched.
- `output/chart.js` and `ui/render/chart.js`: SVG stacked assets, Income and outgoings tab, per-person markers, cash gap, reserve breached (orange diamond), funds exhausted, shortfall shading, scenario range tick box (off by default), colour key. `headline.js` v0.2: scenario range, market-fall note, survival odds, sustainable spending and earliest retirement tiles.
- Owner decisions 19 Dec are in CHANGELOG and spec 4.15.

### Readings I chose in stage 10 (reviewed by the owner, 25 December 2026; changes in spec 4.19)
1. Salary growth is not moved by the band (it is a separate input); only inflation, DC and shares ISA growth move. My question wording said inflation also moves salary growth; that was wrong.
2. Market fall: applied to the balance at the start of the growth phase in the retirement month, with that month's growth on the reduced balance.
3. Survival odds appear only when funds are exhausted (none when they last); people under 30 at the start get no odds (table starts at 30).
4. Net income line = salary, bonus, DB, State Pension, annuity, DC and savings withdrawals less tax and NI; outgoings = outgoings table plus dated items.
5. Sustainable spending tile = first month's outgoings x 12 x multiplier; the equity release marker is the first month with a property release or lifetime mortgage draw.
6. "Earliest retirement now" is shown as "Now" when funds last even if retiring in the start month.
7. Scenario range wording uses the younger person's age; a scenario where funds last is shown as "the end date (funds last)".

### What stage 9 added
- `build.js` v0.1: bundles `src/ui/main.js` with esbuild into one `<script type="module">` inside `src/ui/page.html`, with `src/ui/styles.css` inlined.
- `src/ui/`: `dom.js` (element builder), `store.js` (raw inputs, basis, results; input change, validate, run, render), `main.js`, `render/panel.js` (Household, You, Spouse cards, edited in place), `render/results.js` (banner, tiles, notes, unfunded total, collapsed year-by-year table), `styles.css`, `page.html`.
- `src/output/`: `display.js` (basis, money and age formats), `table.js` (22 columns, household totals), `headline.js` (headline, tiles, notes, warnings).
- Engine, additive only: `ledger.js` v0.5 `monthWithdrawnByPot`, `record.js` v0.4 and `state.js` v0.7: monthly rows carry `withdrawnByPot` (the `fund.withdraw` flow split by taxable, cashIsa, sharesIsa, dc).
- Owner decisions (18 Dec): editable inputs are core fields only (household start, house, end age, spouse switch; per person date of birth, sex, balances, ISA used, salary, employee and employer contributions, retirement age); everything else on defaults until stage 11. Stage 10 items are left out of the headline until stage 10. The page opens as one person with required fields blank, with a Load example button (the mockup's couple). Table has all 22 approved columns.
- Not in stage 9 (by design): chart and colour key (stage 10), what-if tiles (stage 10), CSV downloads (stage 14), Load and Save settings (stage 13, now built); these appeared as disabled buttons where the mockup has them.

### Readings I chose in stage 9 (reviewed by the owner, 25 December 2026; changes in spec 4.19)
1. Example inputs: sex (You male, Spouse female), ISA used this year (£0) and the split of the mockup's contributions (employee 5%, employer 10% of salary) are not in the mockup; I chose them.
2. Table: DC withdrawal = planned withdrawals plus shortfall drawn from DC pots; Savings drawn = shortfall drawn from taxable, cash ISA and shares ISA; Outgoings includes Residential costs; Surplus / shortfall = surplus routed to savings minus shortfall met from pots, lifetime mortgage and unfunded (negative in a year that draws on savings); Lifetime mortgage shown as a positive balance owed. Flows are summed month by month in today's money (each month divided by its own price index); balances are year-end.
3. Headline wording and tiles: funds-exhausted sentence quotes guaranteed income (DB, State Pension, annuity) and outgoings in the month funds run out; Annual outgoings now is the first month's outgoings table times 12; Total assets at retirement is balances (including house, net of any lifetime mortgage) in the month before the last working person retires.
4. The page re-runs automatically when a valid input changes, as well as with the Run button.

### Stage 8 owner decisions (17 Dec)
Table gets NI, dated items, unfunded shortfall, lifetime mortgage balance and split ISAs; reserve breached is orange; couple assets tile uses the last working person's retirement date; goal-seek tiles in the main row; You/Spouse labels, ages at end date, over-105 warning and per-item dated items in the monthly CSV all confirmed. Folded into spec v0.24 (7.2a). Review changes (18 Dec, in the approved mockups): dark header banner with a clearer display switch; results order is headline, chart, colour key, tiles, notes (cash gap, reserve, both alive), then scenario range, survival odds and unfunded total; the year-by-year table is collapsible and collapsed by default; the inputs panel summary lists taxable, cash ISA and shares ISA separately. Not drawn in the mockups: the Income and outgoings chart tab.

### What stage 7 added
- `strategy/routing.js` v0.2: `routeHousehold` (spec 4.13 rule 4). Used for the monthly surplus (`phases/cashPool.js` v0.7) and the tax-free lump sum (`engine/events.js` v0.6). Sale proceeds reach it through the cash pool.
- `core/ledger.js` v0.4 `monthTotalsByOwner`; `phases/record.js` v0.3 and `model/state.js` v0.6: monthly rows carry `flowsByOwner` (`you`, `spouse`, `household`), adding up to `flows`. Balances were already per account, so per person.
- Already person-general from stages 2 to 6 and now tested for two: pro rata funding by tier, DC gross-up across both people, reserve over both people's cash, per-person tax, NI, allowance fill and March top-up, the younger person's outgoings column and equity release rules, common end.
- `test/fixtures/couple.json` (runs with `node src/cli/run.js test/fixtures/couple.json`).

### Owner decisions after stage 7 (17 Dec)
1. Spec 4.13 rule 11 and the regression test amended (spec v0.22): equality with a zero spouse holds within one person's ISA allowance a year and savings allowances.
2. Outgoings columns are always age bands of the younger person, never years (owner, spec v0.23); the test example is worded accordingly.

### Other open items
- Revisit the outgoings table defaults (owner, 14 Dec; deferred 24 Dec until the owner has reviewed their expected figures).
- Annuity rates were refreshed on 21 December 2026 (see stage 16).
- Rules-derived default version ids are bumped by hand in `defaults.js`.
- A minimum pension age set below 55 would use the age-55 annuity rate (not confirmed).
