# UK Retirement Model: Staged Build Plan v0.19

Companion to `UK-Retirement-Model-Spec.md` (v1.18) and `UK-Retirement-Model-Architecture.md` (v0.10). The change history of the spec and this plan is in `CHANGELOG.md`; build stages do not need to read it.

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

It describes how to build the app in small stages. Each stage ends with a **working, tested copy** and is sized to fit inside one session on the Claude free plan.

**Honest caveat on sizing.** The free-plan cap is not published as a fixed number and changes with demand, and I cannot see your remaining allowance. The stage sizes below are deliberately small, estimated by amount of code and tests, not by tokens. Measure the first stage (see "Calibration") and then merge or split stages as needed.

---

## 1. Principles that keep each stage small

1. **One stage per fresh chat.** A long chat re-reads everything on every turn, which uses the allowance fastest. Start each stage in a new chat inside the Pension Modeller project.
2. **Read as little as possible.** A stage reads `STATUS.md`, the architecture note (in full for stages 1 to 7; sections 2, 3 and 8 for stages 9 to 14) and only the spec sections it lists. It does not read `CHANGELOG.md`, the review, the whole spec, or code that is not being changed.
3. **Engine as small ES modules, tested in Node.** Plain JavaScript modules with no screen code, each with its own test file. Tests come from spec section 10. A stage is not finished until its tests pass.
4. **Write each file once, then edit.** Use targeted edits, never regenerate a whole file to change a few lines.
5. **No research outside stage 0.** All rates, tables and allowances live in `config.js`, with a source and "as of" date, keyed by tax year where they change over time.
6. **Every stage ends with something runnable.** Stages 1 to 7 end with a command-line copy that prints the annual table as CSV. From stage 9 each stage ends with the single-page app, published to GitHub Pages.
7. **Short replies.** Each stage reports what was built, the test result and the next step, in a few lines.
8. **People list from day one.** Every pot and income stream carries an owner id, and tax functions take one person's income.
9. **Stop and confirm after every stage (owner's rule).** When a stage is finished, Claude stops. It does not begin the next stage, even if allowance remains. It reports: what was built, the test result, anything that changed from the spec or plan, any open question, and the proposed next stage. It then **asks the owner to confirm before proceeding** (AskUserQuestion where available: "Proceed to stage N", "Make changes first", "Pause here"). If a stage has to stop part-way, `STATUS.md` records the exact point, and the next chat resumes only when asked.
10. **Proposed items first (new).** Where a stage builds something the spec marks **(proposed)**, Claude confirms it with the owner at the start of that stage, before writing code.

## 2. What carries between stages

| File | Purpose |
|---|---|
| `STATUS.md` | The only file every stage reads first. Current stage, what is done, test results, known gaps, decisions taken, and the exact prompt for the next stage. Kept under 60 lines. |
| `UK-Retirement-Model-Architecture.md` | Module map, data shapes, monthly phases and extension points. Code follows its layout. |
| `src/*.js`, `test/*.js` | The code and tests, laid out as in the architecture note (held in the GitHub repo https://github.com/sgtbilko/UK-Pension-Modeller, one file per module, each with a version and date header). |
| `build.js` | Joins the modules into one `index.html` (from stage 9). |
| GitHub Pages link | The latest published copy, public: https://sgtbilko.github.io/UK-Pension-Modeller/ |

Rule: if a decision is made in a stage that changes the spec or the architecture note, record it in `STATUS.md`, apply it to that document at the end of the stage, and add a line to `CHANGELOG.md`, so the documents stay the single source of truth.

## 3. The stages

Sizes are estimates: **code** is new lines of code, **tests** is the number of hand-checkable test cases.

| # | Stage | Delivers (working copy) | Spec sections | Code | Tests |
|---|---|---|---|---|---|
| 0 | Verify and configure | `config.js`: every rate, threshold and table, sourced, rules by tax year | 5, 6 (rules), 9 | data only | checks |
| 1 | Foundations | Input schema, integer month clock, price and earnings indices, rate series, posting ledger and summary mode, config loader by tax year | 3.0, 3.1, 4.1 (time), 4.14, 6 | ~350 | ~15 |
| 2 | Savings engine, no tax | CLI: three pots per person, routing and March top-up, outgoings table and dated items, shortfall tiers, unfunded shortfall, cash gap and funds exhausted (one person), **optional cash reserve (on by default at £50,000) with its breach marker and warning** | 3.1a, 3.1c, 4.1, 4.3, 4.8, **4.16** | ~400 | ~24 |
| 3 | Tax and NI | CLI with PAYE-style tax, March true-up, bands, taper, stub year with "so far" inputs, savings interest tax, monthly NI stopping at State Pension age | 4.2, 5.4, 10 (Tax, First tax year) | ~350 | ~22 |
| 4 | DC pensions | CLI with contributions, bonus (percentage split) and the salary sacrifice NI limit, DC access, lump sum rules, drawdown with the bisection gross-up, the personal allowance fill strategy | 4.4 to 4.6, 4.5a, 4.7 (drawdown), 4.12, 6 (solver, strategy) | ~350 | ~16 |
| 5 | DB and State Pension | CLI with DB normal pension age, early reduction, caps and uprating; State Pension age and amount | 4.7 (DB), 4.9, 4.14 | ~200 | ~10 |
| 6 | Annuity and equity release | CLI with annuity (age-75 hold), lifetime mortgage facility, downsize and full sale with moving costs and SDLT (a sale changes no outgoings), triggers and the age-55 rule | 4.6 (annuity), 4.10, 5.3 | ~350 | ~16 |
| 7 | Spouse in the engine | CLI for a household of two: pooling, pro rata shortfall across five tiers (and the reserve split), surplus across two allowances (cash ISA first), per-person top-up and allowance fill, common end, younger-person rules | 3.0, 3.1b, 4.13, 7.5, 10 (two-person) | ~300 | ~22 |
| 8 | Update mockups | Updated mockups for the household and v0.17 changes (and the cash reserve note and marker), for owner approval (design only) | 7.2, 7.2a | none | none |
| 9 | App shell and results | One HTML page: Household, You and Spouse inputs, spouse switch, run, headline (cash gap, reserve breached, unfunded total, couple caveat), annual table, display switch | 7.1, 7.2, 7.2a (main screen), 4.11 | ~550 | smoke |
| 10 | Chart and what-if extras | Stacked chart, per-person markers (including reserve breached), shortfall shading, income tab; scenario band, market-fall run, goal-seek, survival odds in the headline and tiles | 7.3, 7.2a, 4.15 | ~550 | ~8 |
| 11 | Remaining inputs | Outgoings table (relevant columns), dated items list, cash reserve setting, retirement and DB inputs, equity release inputs, what-if settings, warnings, couple outgoings prompt, collapsible panel | 3.1a, 3.1c, 3.2, 7.2a (screens 2 and 3), 4.12 warnings | ~550 | smoke |
| 12 | Assumptions panel | Editable defaults from the schema, overridden flags per person, reset | 3.2, 5.2, 7.2 | ~250 | few |
| 13 | Save and load | JSON save and load from the schema, migrations, newer-default banner (by default version id) and update-all | 7.6, 7.2a (screen 4) | ~450 | ~14 |
| 14 | Finish | CSV exports from the ledger (monthly with per-person columns), accessibility pass, full acceptance run, final publish | 7.4, 10 | ~170 | all |
| 15 | Pre-retirement scope and input screens | Remove "already in payment" and "tax-free cash already taken"; errors for a retirement, DB start or State Pension month not later than the model start month; replace the inputs panel with six screens (About you, Income, Outgoings, Savings, Assumptions, Results) on a tab bar, You and Spouse side by side, Load example and Reset in the header, no Run button | 3.0a, 4.2 to 4.7, 4.15, 7.2, 7.2a, 7.4a, 7.6, 10 | ~500 changed, engine net smaller | ~20 |
| 16 | **Death of one party: engine** | Survivor runs, joint-life annuity, rates | 4.17 | done | — |
| 17 | **Death of one party: screens and results** | Fields, tiles, view switch | 4.17, 7.2 | done | to be set |
| 18 | **Inheritance tax** | Report only; inputs, tile and breakdown | 4.18 | done | 11 |
| 19 | **Validation and tidy-up** | Income gap warning; hand-worked cases; random-household tests; rules check; documents and README | 4.1a, 10a | done | to be set |

Stages 1 and 2 (foundations and savings engine) and stages 4 and 5 (DC, then DB and State Pension) are **proposed** as separate stages to keep each within one session. If calibration shows room, merge them.

### Stage detail

**Stage 0: Verify and configure.** Do the verification tasks in spec section 9, including the new ones: the £12,000 cash ISA limit (conflicting reports), the Pension Tax Allowance, the salary sacrifice NI limit and its application to a bonus, monthly NI thresholds, the 2027/28 State Pension, SDLT bands, and ONS cohort life tables. Output: `config.js`, with tax and statutory rules **keyed by tax year** and a stated rule for later years, each value with a source URL and as-of date, plus a short list of anything that changed from the spec. This is the only stage that uses web searches. It may need two chats (tax, allowances and NI first; then State Pension ages, LTV, SDLT and life tables).
*Done when:* every verification item is confirmed or recorded as changed, and the spec's defaults are updated where they differ.

**Stage 1: Foundations.** The input schema (field, type, range, default, scope, source, as-of date, default version id) with validation; the integer month clock (month index, dates of birth as year, month and day, age in a month, tax year of a month, first-of-month events, the missing-day rule); the price and earnings indices and the uprating helper (base × I(r) / I(start), reference months as in spec 4.14); rates as series by month; the posting ledger (from, to, amount, type, owner) with balances derived from postings, the reconciliation check, and a summary mode; the config loader that picks the rules for a tax year. The household object holds a list of people (one entry for now).
*Tests:* month and age arithmetic (including the State Pension age examples as pure date tests), the monthly-rate check (2.5% gives about 0.2060%), index and uprating examples (the November DB start case), ledger reconciliation, schema validation rejecting bad values.

**Stage 2: Savings engine, no tax.** Three pots per person (taxable, cash ISA, stocks-and-shares ISA) with growth; surplus routing (cash ISA first within the cash limit, then shares ISA, then taxable); the March ISA top-up; the outgoings table lookup by the younger person's decade; dated spending items; the funding order (taxable, cash ISA, shares ISA; DC and the facility are stubs for now); the unfunded shortfall account; the cash gap and funds exhausted markers. **The cash reserve (spec 4.16):** the household setting (fixed amount by default at £50,000 in today's money, off, or months of outgoings), added to `schema/inputs.js` with its defaults in `config/defaults.js` (each with a default version id); the funding split in `strategy/funding.js` (cash above the reserve, then shares ISAs, then DC, then the reserve, then the facility; DC and the facility are stubs for now); the `reserveBreach` marker, the months in breach and the warning. Tax is a stub returning zero. Salary, pensions and equity release are not yet included. Confirm with the owner at the start of the stage anything in 4.16 still marked proposed.
*Tests:* the ISA routing and top-up cases (including the £20,000 cash limit at all ages), drawing order, decade switching, dated items, unfunded shortfall totals, markers not firing early, invariants, and the cash reserve cases in spec section 10 (off as regression, fixed, starts below, months, today's-money rise; the lifetime mortgage and two-person cases wait for stages 6 and 7). **Because the reserve is on by default, tests that do not concern it run with it off.**
*Copy you can run:* a command that takes a small JSON of inputs and prints the annual table.

**Stage 3: Tax and NI.** Replace the tax stub: income tax by tax year with the freeze then indexation, the taper, the 40% and 45% bands; PAYE-style cumulative settlement with pro-rated bands and the March true-up; the first-year rule with the optional "so far" inputs and the regular-income estimate; tax on taxable savings interest with the savings allowances and 2027 rates; employee NI monthly per pay period, stopping at State Pension age. (The Pension Tax Allowance is not modelled.) All functions take **one person's** income.
*Tests:* spec 10 "Tax and NI" and "First tax year".

**Stage 4: DC pensions.** Salary, employee and employer contributions (net pay), the April bonus with its percentage split between savings and pension (the pension share is salary sacrifice) and the £2,000 salary sacrifice NI limit from April 2029, the DC access date, the 25% lump sum rules, drawdown with the bisection gross-up, the strategy hook with **Fill personal allowance** (default) and **Savings first**, and the annual allowance warning flag. Confirm the proposed allowance-fill mechanics (spec 4.5a) with the owner first. The DC tier of the funding order (including its place before the reserve) is switched on here.
*Tests:* spec 10 "Drawdown strategy", lump sum cases, contributions, bonus and salary sacrifice cap, cash gap between retirement and DC access.

**Stage 5: DB and State Pension.** DB stated at the normal pension age, revaluation to the start month, early reduction (4% a year), optional caps, April increases without double counting; State Pension age from date of birth and the amount with inflation-only uprating.
*Tests:* DB revaluation (£11,887), DB early start (80%), the November start case, State Pension age examples.

**Stage 6: Annuity and equity release.** Annuity pricing from the rate table with interpolation (ages above 75 at the 75 rate), level or inflation-linked; the lifetime mortgage **drawdown facility** as the last funding tier (after the reserve), limited by the max LTV for the younger person's age; downsize and full sale with moving costs (£5,000 + 1.5% + SDLT on a downsize purchase); a full sale changes no outgoings (Residential costs is an outgoings table line, spec 3.1a), and dated items continue; set-age or automatic triggers; no release of any kind before the younger person is 55. The SDLT treatment is settled (England's rates for all, bands indexed after 2030/31). No lump sum at annuity purchase if tax-free cash was already taken.
*Tests:* spec 10 "Equity release", the annuity age-78 case, and the reserve-before-facility case.
*End of the one-person engine:* the whole single-person model works from the command line and is fully tested.

**Stage 7: Spouse in the engine.** Spec 4.13: the household cash pool; surplus routing across two allowances in proportion to remaining allowance, each person's share to cash ISA first, then shares ISA, then taxable 50/50; shortfall funding pro rata within each of the five tiers (and the reserve split of 4.16, using both people's cash), with the DC gross-up solved across both people; per-person allowance fill and top-up; the common end; younger-person rules for outgoings and equity release; household markers; per-person columns in the monthly output.
*Tests:* spec 10 two-person tests, above all the regression (a zero spouse gives the single-person results), and the two-person reserve case.
*Done when:* the command line runs a household from a JSON file and every earlier single-person test still passes unchanged.

**Stage 8: Update mockups.** Design only. Update the approved mockups (7.2a) for the household and v0.17: You and Spouse cards, the spouse switch, the headline with both ages, scenario range, survival odds, unfunded total, cash gap note, reserve breached note and couple caveat; the goal-seek tiles; chart with per-person markers, cash gap, reserve breached and the split ISA areas; the table's proposed extra columns; the dated items list on the outgoings screen; the cash reserve setting; DB, first-year and what-if inputs; the assumptions table with one value per person. Publish them for approval.
*Done when:* you have approved the updated mockups, and the approval is recorded in `STATUS.md`.

**Stage 9: App shell and results.** `build.js` joins the engine modules and the page into one `index.html` (modules inlined as one `<script type="module">`). Page: header with the display switch, the input panel (Household, You, and Spouse when on), a Run button, the headline (including the reserve breached note) and tiles, and the annual table in household totals. Match the approved updated mockup. The panel collapses to a rail.
*Tests:* the engine tests still pass after bundling; the page loads and shows the default results, with and without a spouse.

**Stage 10: Chart and what-if extras.** Hand-built SVG chart as in the mockup: stacked areas, legend, per-person markers, cash gap, reserve breached and funds exhausted markers, shortfall shading, and the Income and outgoings tab. Then the what-if extras from spec 4.15, run in summary mode: scenario band (headline range and optional chart band), market-fall run, goal-seek for sustainable spending (a multiplier on the whole outgoings table, including Residential costs) and earliest retirement, and survival odds from the life tables. Confirm the proposed scenario-band scope and goal-seek mechanics with the owner first.
*Tests:* spec 10 "What-if extras"; the extras do not change the main results.

**Stage 11: Remaining inputs.** The outgoings table (seven lines; decades to 69, five-year bands from 70, then 100+; relevant columns by the younger person, total row, monthly equivalent, reset table, a Copy button on each column) and the **dated items list**; the **cash reserve setting** (fixed amount, off, or months of outgoings); retirement choices (with tax-free cash already taken beside the lump sum choice), DB inputs and the optional first-year inputs for each person; the equity release inputs (moving costs, downsize percentage, trigger; no residential costs field); the what-if settings; warnings naming the person; the **couple caveat and the one-time outgoings prompt**.

**Stage 12: Assumptions panel.** A third screen, generated from the schema: the seven rates (household) and the four statutory allowances (per person, You and Spouse columns) with value, source or basis, Default / Overridden badge and reset; edits change the results. Items with a field elsewhere are not repeated.

**Stage 13: Save and load.** Save and load from the schema, with format version and migrations (format 1 is the first format, so no version 0 migration; the mechanism is tested with a constructed older file), missing, unknown and invalid fields handled as in the spec, the saved-values-kept banner, "Newer default available" badges by default version id, per-item and update-all with preview. Keep a sample file as a fixture for later format versions.

**Stage 14: Finish (done 20 December 2026).** Annual and monthly CSV from the ledger (the monthly CSV with per-person columns that add up to the household totals), accessibility pass (labels, focus, contrast), the whole acceptance list in spec section 10, final publish, and mark the spec as built.

**Stage 15: Pre-retirement scope and input screens (owner, 20 December 2026).** All design points are settled (spec 3.0a, 7.2, 7.2a and section 8; none open), so build in two steps with the tests green between them, and one commit at the end.
*Step A, model and schema (spec 3.0a):* remove `dc.lumpSumTaken` from the schema, defaults, labels, settings file, UI and engine (DC access, annuity purchase, allowance fill, first-year estimate); remove the DB "already in payment" factor and the pre-start pension income (`earlier`) in the first-year estimate; add the three errors (retirement month, DB start month and State Pension month later than the model start month, each naming the person and field); the market-fall run falls only in a retirement month. Find every use with a search, delete or rewrite the tests that assert the removed behaviour (list them in `STATUS.md`), and add the stage 15 tests of spec 10. *Regression:* for inputs that satisfy the new rules every earlier result is unchanged. Add a test that the example couple satisfies the new rules (it does today).
*Step B, screens (spec 7.2, 7.2a):* one module per screen under `src/ui/render/` (About you, Income, Savings, and Assumptions widened to the sections in 7.2); take the field and two-column builders out of `panel.js` into a shared module (ids, labels, hints and warnings unchanged), then delete `panel.js` and the collapse state; `main.js`: the tab bar (one tab stop, arrow keys), the header controls (Load example and Reset join Load and Save settings), the page opens on About you, no Run button; styles; update the UI tests that use the panel, `data-screen` or the card Edit and Close buttons; a mark on each tab that holds a missing required field; repeat the stage 14 accessibility checks for the new structure.
*Done when:* the spec 10 stage 15 tests pass with every earlier test (rewritten where they asserted removed behaviour), `dist/index.html` is rebuilt, the spec is marked v1.1 built, and `STATUS.md` and `CHANGELOG.md` are updated.

**Stage 16: Death of one party, engine (spec 4.17; done 22 December 2026).** Inputs, death runs in the engine (`analysis/death.js`), joint-life annuities, refreshed annuity rates, tests.

**Stage 17: Death of one party, screens and results (spec 4.17, 7.2). Built 22 December 2026.** Input fields on their screens, one headline tile per death run, a view switch for headline, chart, table and CSV, a chart death marker and the reworded couple note. Tests in `test/stage17.test.js`.

**Stage 18: Inheritance tax.** Built 22 December 2026 (spec 4.18).

### Stage 20: review changes (built 25 December 2026)

Scope: spec 4.19, items 1 to 9. The open questions were answered at the start (spec 4.19). Build, test, rebuild `dist/`, update `VALIDATION.md`, `STATUS.md`, `CHANGELOG.md` and the spec, commit to `main`, push, check the Pages deploy and stop.

Done when tests show:
- the sentence appears in each scenario tile where money runs out; a one-off in the first month is counted once; fewer than 12 months left is totalled and says how many months;
- the outgoings tile mentions one-offs in the first 12 months, and says nothing when there are none;
- a past start month moves to next month with a notice; the current month and later do not move;
- Load example starts next month;
- the one-off flag behaves as answered;
- house growth moves in both band runs; range and market fall are judged at the last projected death;
- Year by year keeps its open state across a redraw.

Existing tests that expect the old behaviour (saved start date warning, scenario band values, headline text) will need updating.

## 4. Each stage, step by step

1. New chat in the project. Say: "Do stage N from the build plan."
2. Claude reads `STATUS.md` and the listed spec sections only. If anything the stage depends on is unclear, undecided or marked (proposed), it asks before building.
3. Claude writes the code and tests, runs them, and fixes failures.
4. Claude works in a clone of the GitHub repo (https://github.com/sgtbilko/UK-Pension-Modeller, branch `main`), not the Project docs. At the end of the stage, once the tests pass, it updates `STATUS.md` and `CHANGELOG.md` (including the prompt for stage N+1), **rebuilds the app with `node build.js` so `dist/index.html` matches the code (from stage 9; `dist/` is tracked in git)**, commits straight to `main` with a message naming the stage, and pushes. The push also publishes the app to GitHub Pages (https://sgtbilko.github.io/UK-Pension-Modeller/) through `.github/workflows/pages.yml`: publishing is to both `dist/index.html` on `main` and Pages (owner, 21 December 2026), so check that the workflow run succeeds.
5. Claude gives you the GitHub Pages link (https://sgtbilko.github.io/UK-Pension-Modeller/). No private artifact of the app is published: Pages replaces it (owner, 21 December 2026).
6. **Claude stops and asks you to confirm before going on (principle 9).**
7. You review. Changes go into the next stage's notes, or into a small "fix" chat that names the file and the change. A fix chat also stops and waits for your confirmation.

`STATUS.md` must end with "Stopped: waiting for owner confirmation to start stage N+1" once a stage is complete, and the prompt it gives for the next stage must begin with "Only if the owner has confirmed".

## 5. Calibration and fallbacks

- **Measure stage 1.** Note how far into your allowance it took you. If it used more than about a third of a session's allowance, split later stages further. If much less, merge stages 1 and 2, stages 4 and 5, or stages 10 and 11.
- **If you hit the cap mid-stage.** Files are saved as they are written and `STATUS.md` records progress, so ask the next chat to "resume stage N from STATUS.md". Update `STATUS.md` early in each stage (after the first passing tests).
- **If the cap is tight for the UI stages.** Do stages 9 to 14 one screen at a time. Stage 10 can split into the chart, then the what-if extras (renumbering the stages after it).
- **If stage 7 is too large.** First pooling and surplus routing, then shortfall funding with the DC gross-up across two people.
- **If stage 2 is too large with the cash reserve.** Build the stage as before, then the reserve in a follow-up chat (renumbering the stages after it).
- **Things that waste allowance:** re-reading large files, regenerating whole files, long option discussions, and repeated web research.
- **Paid plan or higher limits:** stages 1 to 7 can be one session, and 9 to 11 another.

## 6. Risks and how the plan handles them

| Risk | Handling |
|---|---|
| Tax, true-up and drawdown gross-up are the hardest logic | Isolated in stages 3 and 4 with hand-checkable tests, before any screen exists. The bisection solver always converges. The two-person gross-up is isolated again in stage 7. |
| Adding a spouse late means a rewrite | People list, owners and per-person tax functions from stage 1; stage 7 has a zero-spouse regression test. |
| Date and time-zone bugs | Integer month clock from stage 1; no JavaScript `Date` in the engine. |
| Money appears or disappears | Posting ledger with a reconciliation check on every month, from stage 1. |
| Spec values or rules change | Stage 0 refreshes them; rules are versioned by tax year in `config.js`. |
| Inputs, save file and panel drift apart | One input schema from stage 1 drives all of them. |
| The single HTML page grows large | Source stays in modules; `build.js` joins them. |
| A stage overruns the allowance | Each stage has a working copy to fall back on; `STATUS.md` lets the next chat resume. |
| Spec and code drift apart | Spec changes recorded in `STATUS.md`, applied to the spec and `CHANGELOG.md` at the end of the stage. |
| Mockups do not match the household and v0.17 layout | Stage 8 updates and gets them approved before any screen is built. |
| The reserve changes the funding order that later stages extend | The reserve split lives in `strategy/funding.js` from stage 2; stages 4, 6 and 7 add their tiers around it and keep the reserve tests. |

## 7. Suggested first prompt

> Do stage 0 from the build plan: verify the items in section 9 of the spec, create `config.js` with sources, as-of dates and rules by tax year, and create `STATUS.md`. Keep replies short. When the stage is finished, stop and ask me to confirm before proceeding to stage 1.
