# England Late-Career & Retirement Finance Model: Specification v1.36

Baseline specification, first written on 8 December 2026 and last updated on 29 December 2026. **Version 1.36 (30 December 2026): owner confirmed the mortgage limit reading and closed the automatic equity release item (4.20).** **Version 1.35 (30 December 2026): stage 25: cancelled downsize noted on Results; survivor's own ages after a younger person's death when moving together (4.20); dated item fields aligned.** **Version 1.34 (30 December 2026): stage 24 built: Income, Outgoings and Savings show one section at a time; no section list on Results (7.2).** **Version 1.33 (30 December 2026): stage 23 built: screens regrouped and section lists added (7.2). Where earlier text names "Pension realisation", "Home and care" on Assumptions, "What-if settings" or "Model", read the sections in 7.2.** **Version 1.32 (29 December 2026): owner confirmed the stage 22 readings; cash needed before the sale counts from when the house is empty; long shortfalls count everywhere (4.20).** **Version 1.31 (29 December 2026): stage 22 built (4.20: home and care screens, results, graph markers, what-ifs) and published with stage 21.** **Version 1.30 (29 December 2026): owner decisions for stage 22 recorded in 4.20 (long shortfalls, older files, scenario settings), not yet built.** **Version 1.29 (29 December 2026): the stage 21 engine for 4.20 is built on the `stage-21` branch, held from publication until stage 22.** **Version 1.28 (27 December 2026): home and care plan specified in 4.20 for stages 21 and 22, not yet built.** **Version 1.27 (27 December 2026): the April bonus is in the first-year estimate; planned DC draws use the salary and bonus estimate; the graph never counts interest twice.** **Version 1.26 (27 December 2026): an England calculator; first part year estimated from the entered salary; employee contribution above salary is an error; income tax by person and the table adds up; graph net income as the outgoings tile.** **Version 1.25 (27 December 2026): the outgoings tile counts all income; both ages on the scenario tiles; lump sum note; earlier readings confirmed.** **Version 1.24 (26 December 2026): consistency pass: superseded wording removed and the Results screen described in one place (7.2a).** **Version 1.23 (26 December 2026): outgoings tile compares regular spending with pay, amber for one-offs (7.2a).** **Version 1.22 (26 December 2026): green and red asset and outgoings tiles (7.2a).** **Version 1.21 (26 December 2026): dot and value on the graph's lines (7.2a).** **Version 1.20 (26 December 2026): scenario tile colours and the funds sentence (7.2a).** **Version 1.19 (26 December 2026): Results screen sections (7.2a).** **Version 1.18 (25 December 2026): stage 20 built (4.19).** **Version 1.17 (25 December 2026): changes from the review of the build readings, specified in 4.19 for stage 20 and not yet built.** **Version 1.16 (24 December 2026): income gap warning before retirement (4.1a); validation pack (10a).** **Version 1.15 (23 December 2026): amber scenario tiles; death markers on the graph; labelled markers left out of the colour key (7.2a).** **Version 1.14 (23 December 2026): sustainable spending, earliest retirement and the cash reserve tile are judged at the last projected death (4.15, 4.16, 7.2a).** **Version 1.13 (23 December 2026): the scenario tiles judge the funds at the last projected death (7.2a).** **Version 1.12 (23 December 2026): shorter, consistent wording in the scenario tiles (7.2a).** **Version 1.11 (23 December 2026): tiles under the graph reordered; total assets at last death replaces the inheritance tax tile; no State Pension tile (7.2a).** **Version 1.10 (23 December 2026): the cash reserve is its own tile under the graph; the explanation text is inside the scenario tiles (7.2a).** **Version 1.9 (23 December 2026): the display switch is in the tab bar, shown on Results only; each scenario tile carries its couple, cash gap and cash reserve notes (7.2a).** **Version 1.8 (23 December 2026): the overall position is shown as scenario tiles that also choose what the graph shows (7.2a).** **Version 1.7 (23 December 2026) moves the display switch to Results and labels salary and contributions as today's money.** **Version 1.6 (23 December 2026): the death views are named You die first and Spouse dies first, quote both ages and dates of death, and tiles are green when funds last (4.17).** **Version 1.5 (23 December 2026) records the owner's stage 18 review (4.18).** **Version 1.4 (22 December 2026) adds inheritance tax (4.18), built in stage 18.** **Version 1.0 marks the first build as complete: stages 0 to 14 are done and the acceptance list in section 10 passes (stage 14, 20 December 2026).** **Version 1.1 (20 December 2026) records the owner's stage 15 change, made after the first build: the app is a pre-retirement planner with nothing already in payment at the start (3.0a), and the inputs side panel is replaced by input screens (7.2, 7.2a). Stage 15 was built on 21 December 2026 and the code follows this version.** The planned change in 11a is not part of versions 1.0 or 1.1 and is now build plan stage 16. **Version 1.2 (22 December 2026) adds the death of one party (4.17), designed with the owner on 21 December 2026. Stage 16 (the engine, the inputs and new annuity rates) is built; its screens and results are stage 17; inheritance tax is stage 18.** **Version 1.3 (22 December 2026) records the stage 17 screens and results (4.17), now built.** It is meant to be handed to a fresh Claude session and evolved over time. **The history of changes is in `CHANGELOG.md`;** this document holds the current rules only. Version 0.17 folded in the owner's decisions on the independent review (`UK-Retirement-Model-Spec-Review.md`). Version 0.18 applies the stage 0 verification results and the owner's stage 0 decisions. Version 0.19 applies the owner's stage 1 decisions (the missing-day date rule, required inputs and choice defaults, the bonus split, and defaults held as data). Version 0.20 adds the optional cash reserve (4.16), decided on 12 December 2026. Version 0.21 folds in the owner's decisions from stages 2 to 6 of the build (13 to 17 December 2026): the months reserve leaves out one-off items, every threshold is indexed after 2030/31, the allowance fill mechanics, tax-free cash already taken, DB already in payment, pensions in the first-year estimate, England's Stamp Duty rates, and the outgoings table in five-year bands from 70 with a Residential costs line (the separate residential costs setting is gone).

Items marked **(proposed)** are the spec writer's reading of a decision, or mechanics needed to carry it out. They are not owner decisions. Raise any that the owner has not yet seen at the start of the stage that depends on them.

---

## 0. How to use this document (instructions for the next Claude session)

1. Read the sections listed for your build stage (the build plan says which). Read the whole document only when asked.
2. The owner's standing rule is **"Do not assume anything unless I have instructed you to."** Everything in sections 3 to 6 is an instruction from the owner, except where marked "proposed". Anything in section 9 ("Open items") is **not yet decided**. Ask the owner about those items (use AskUserQuestion, grouped, most impactful first) before building anything that depends on them.
3. Default values in section 5 were researched on 8 December 2026 and partly rechecked on 10 December 2026. Re-check any that are more than a few weeks old, because Bank Rate, CPI and annuity rates move. Complete the verification tasks at the end of section 9 in stage 0.
4. Build as described in section 7 and in the companion build plan. Test against section 10 before publishing.
5. Keep every rule, rate and table as **data with a source and an "as of" date**, never buried in logic, and **versioned by tax year** (section 6). This lets the model be refreshed each tax year.
6. **Stop after each build stage and ask the owner to confirm before proceeding.** Do one stage of the build plan, report briefly, then stop. Never begin the next stage without the owner's explicit confirmation, even if allowance remains. This applies to fix chats and to the planned change in 11a as well.

---

## 1. Purpose

A simple application that models the finances of a UK household of **one person, or one person and their spouse**, from about age 50 through to the end age, month by month, shown year by year. It covers the working years, retirement (possibly early), and the drawdown of savings, pensions and optionally housing wealth. Its main job is to show **when income stops covering outgoings (funds exhausted)**, any earlier **cash gap** while money is locked away, what the asset position looks like along the way, and how sensitive those answers are to the main assumptions.

Not financial advice. The app should carry a short disclaimer saying so, and say that the drawdown order and other strategies are modelling choices, not recommendations.

## 2. Scope

**In scope for v1**
- One person, or one person plus a spouse, as a single household model. Both are assumed alive to a common end date (see 4.13).
- **A pre-retirement planner (owner, 20 December 2026).** It is not intended for anyone already receiving a pension: at the model start nobody has retired and no pension has started (3.0a).
- **An England calculator (owner, 27 December 2026).** It is not UK-wide: Scottish income tax rates are omitted. It is labelled "England" on screen. (Wales and Northern Ireland income tax rates match England's at this date.)
- England income tax, plus employee National Insurance during the working years, worked out separately for each person.
- DC pension, DB pension, State Pension, cash savings (taxable), cash ISA and stocks-and-shares ISA for each person, and one shared main home with optional equity release.
- Household outgoings by age band, plus dated spending items.
- A monthly engine, with an annual graph and table (household totals), a monthly CSV, and what-if extras (4.15).

**Out of scope for v1, but design so they can be added later (see section 11)**
- **Death of one party: survivor benefits and related inheritance considerations. Added after the first build and now in the model (4.17).**
- Marriage allowance, transfers of assets between spouses (other than the routing in 4.13), joint-account interest splits. (Inheritance tax is reported since v1.4, 4.18.)
- Scottish tax rates.
- Debts other than a lifetime mortgage (a mortgage payment can be entered as a dated spending item, 3.1c), Monte Carlo returns, and market volatility beyond the stress test in 4.15.

## 3. Inputs the owner specified

### 3.0 Household and person inputs
Inputs are of two kinds.
- **Per person (one set for "You", and a second set for "Spouse" when included):** date of birth, sex (required; used only for survival odds, 4.15), current savings (taxable, cash ISA and stocks-and-shares ISA), ISA allowance already used this tax year, taxable income and income tax paid so far this tax year (both optional, 4.2), DC pension pot, DB pension and its scheme normal pension age, gross salary, employee and employer contributions, annual bonus and the share of it sent to pension, assumed retirement age, minimum pension age, DB start age, State Pension amount, DC income method, lump sum choice, annuity type, and the statutory allowances (annual ISA allowance, cash ISA limit, lump sum allowance, pension annual allowance). Each person's copy defaults to the same values.
- **Household (one set):** model start date, the outgoings table, dated spending items, current house value, equity release and its related inputs (moving costs, downsize percentage, trigger), the growth, inflation, salary growth and lifetime mortgage rates, drawdown strategy, the what-if settings, modelling end age, and the display basis.

**Required inputs (no default):** for each included person, the date of birth, sex and ISA allowance already used this tax year; and the model start date (the app proposes the first day of the next month, 3.1). **Every other £ position input defaults to £0** (3.1). Defaults are held as data (see the end of 3.2).

The general rule that **all input values are in today's money** applies to both people.

### 3.0a Pre-retirement scope (owner, 20 December 2026; built in stage 15)
The app is a **pre-retirement planner**, not intended for anyone already in receipt of a pension. The concept of a pension or benefit being **already in payment at the model start is removed**. Specifically:
- **Everyone is still working at the start.** Each person's retirement date must be **later than the model start month**.
- **No pension has started at the start.** The month in which a person's **DB start age** is reached, and the month in which they reach **State Pension age**, must each be **later than the model start month**.
- **No tax-free cash has been taken.** The **tax-free cash already taken** input (`dc.lumpSumTaken`) is removed, with every rule that depended on it (4.5a, 4.6, 4.7, 10).
- The retirement month, DB start month and State Pension month rules are each an **error that stops the run**, shown beside the field and naming the person (the same treatment as a DB start age below the minimum pension age, 3.2). "Later than the model start month" is **strict** (owner, 20 December 2026): a retirement, DB start or State Pension month equal to the start month is also an error. Version 1.0 let a pension start in the start month itself; that is no longer allowed.
- What stays: a pension that **starts during the projection** pays from its start month and, once paying, rises each April as before (4.14). "In payment" in the rules below means this. The salary, bonus and **"so far this tax year" figures** (3.1, 4.2) stay: they describe income already received in the current tax year, not a pension.
- **Consequences:** the DB early-retirement reduction always applies when the start age is before the normal pension age; the first-year estimate (4.2) has no pension in the earlier months; the market-fall run (4.15) always falls in a retirement month after the start; the lump sum is always mandatory with an annuity (4.6).
- **Saved files (7.6):** a file that holds the removed field is loaded as any file with an unknown field is: the field is ignored and listed in the summary after loading. The settings format version stays 1 (owner, 20 December 2026), because fields are only added or ignored; a saved "yes" is dropped with a note in the load summary.

### 3.1 Key inputs (the person's current position)
The table applies **to each person** except the rows marked (household).

| Input | Notes |
|---|---|
| Date of birth | **Required.** Replaces age. Current age is derived from it. Used to calculate State Pension age to the month (see 4.9). Held as year, month and day (section 6). A date whose day does not exist in a month is taken as the 1st of the next month (29 February is 1 March in non-leap years, 31 September is 1 October; see 4.1). |
| Sex | **Required.** Male or female. Used only to look up survival odds in ONS life tables (4.15). |
| Model start date (household) | **Required.** The app proposes the **first day of the next month** (1 January 2027 at the time of writing). User editable. All "current" inputs are taken as at this date. Cash flows before this date are never modelled (see 4.2). |
| Current savings | **Three inputs**: (a) taxable savings (cash), (b) cash ISA, (c) stocks-and-shares ISA. |
| ISA allowance already used this tax year | £. **Required input** for each included person, because the start date falls part-way through a tax year. (The cash ISA limit equals the total allowance, so one total figure is enough.) |
| Taxable income so far this tax year | £, **optional**. Income from 6 April to the day before the model start date. Used only to place the first year's income in the right tax bands (4.2); never added to cash or assets. |
| Income tax paid so far this tax year | £, **optional**. Used with the row above. If either is blank, the first-year estimate in 4.2 is used. |
| Current DC pension pot | £ |
| Current DB pension | £ per annum, in today's money, as payable at the scheme's normal pension age. See 4.7 for revaluation, the start age and the early-retirement reduction. |
| DB scheme normal pension age | Age. **Default 65.** The DB start age defaults to this age (3.2). |
| Gross salary | £ per annum. |
| Employee pension contribution | £ per annum. Deducted from gross salary before income tax (net pay). Rises with salary growth. |
| Employer pension contribution | £ per annum. Not taxed and not subject to NI. Rises with salary growth. |
| Annual bonus | £ per year **in today's money**, **default 0**, paid in **April** each year, and **growing with salary growth**. The person chooses the **share sent to pension** (0% to 100%, **default 0%: all to savings**). The savings share is taxed as salary and subject to NI; the pension share is treated as salary sacrifice (see 4.12). |
| Annual outgoings (household) | **A table by age band and category** (see 3.1a). |
| Dated spending items (household) | **A list of one-off or time-limited costs** (see 3.1c). |
| Current house value (household) | £. The house is a single shared asset. |

**Defaults for £ inputs (v0.19):** every £ input in this table that is not marked required **defaults to £0** (savings pots, DC pot, DB pension, salary, contributions, bonus, house value). Taxable income so far and income tax paid so far are blank by default (4.2).

Employee plus employer contributions both go into that person's DC pot. Contributions are entered as £ per year.

**General rule: all input values are in today's money** (prices at the model start date) and are inflated by the model where relevant: outgoings, dated items (if inflation-linked), the bonus, the fixed part of moving costs, every cell of the outgoings table, and the DB pension. The exceptions are statutory limits that the owner specified as fixed in cash terms: the ISA allowance, the cash ISA limit, the lump sum allowance, the pension annual allowance and the £2,000 salary sacrifice NI limit.

### 3.1a Outgoings table
A table of inputs. **Columns** are age bands, never calendar years or calendar decades: "40s" means a person in their forties (aged 40 to 49), "70-74" means aged 70 to 74, and so on. They are decades to 69 (**20s, 30s, 40s, 50s, 60s**), then five-year bands (**70-74, 75-79, 80-84, 85-89, 90-94, 95-99**), then **100+** (owner, stage 6). **Rows** are categories: **Household Bills, Food & Drink, Holidays, Car & Travel, Extras, Care costs, Residential costs**. A **calculated Total row** (sum of each column) is shown and cannot be edited. Outgoings depend only on the age band and do not step at a retirement date. **There is one table for the household, whether or not a spouse is included.**
- **Every cell is an annual £ cost in today's money**, whatever the display switch says. The model inflates it with the price index (4.14).
- **Defaults (owner's figures):**

| Category | 20s to 60s, 70-74, 75-79 | 80-84 and every band above (to 100+) |
|---|---|---|
| Household Bills | £15,000 | £0 |
| Food & Drink | £5,000 | £5,000 |
| Holidays | £10,000 | £0 |
| Car & Travel | £5,000 | £0 |
| Extras | £5,000 | £5,000 |
| Care costs | £0 | £15,000 |
| Residential costs | £0 | £60,000 |
| **Total** | **£40,000** | **£85,000** |

  The owner's decisions of 14 December 2026: **no household bills, holidays or car and travel costs from age 80**, and **Residential costs of £60,000 a year from age 80** (the owner wrote "£60 from 80s", read as £60,000 a year and accepted). The 70s values carry over to 70-74 and 75-79, and the 80s values to every band from 80-84 up to 100+. The owner wants the table defaults **revisited at the end of the build**.

  These defaults are shown and edited on the Outgoings screen, with a per-cell reset. Overriding a cell is saved as an override (7.6).
- **Residential costs** is a line like any other. It counts by age band, so it applies whether or not the home is sold, and **a full sale changes no outgoings** (4.10). A care home is Residential costs plus Care costs. There is no separate residential costs setting.
- Each month's outgoings are the table total for the current age band divided by 12, then inflated from the model start date. **The band is taken from the age of the younger person in that month** (with no spouse, the one person). The column changes in the month containing the 30th, 40th, 50th, 60th, 70th, 75th, 80th, 85th, 90th, 95th and 100th birthdays of the younger person.
- **Relevant columns only:** the app **hides** columns that do not apply, using the **younger person's** date of birth and the **model start date**. A column is relevant if the younger person is in that age band in at least one modelled month. The model never reads a hidden column. **Values in hidden columns are kept in the saved file** and reappear if a date of birth, the start date or the end age changes. The Total is shown only for the visible columns.
- If the younger person is under 20, the 20s column is used. Ages from 100 use the 100+ column.
- When the Include spouse switch is turned on, the app shows a **prompt to review the outgoings table** (owner, 19 December 2026: **each time the switch goes on**, until dismissed or reviewed; loading an example or a file does not show it), because the defaults do not change with household size.
- **Editing (owner, stage 11).** A cell the owner changes is outlined; clearing it returns it to its default. **Reset table** restores every cell, hidden columns included. **Copy** on a column header copies that column's values into every visible column to its right (hidden columns are untouched). Each cell shows its default until it is changed.

### 3.1b Spouse
- An **Include spouse** switch, **off by default**. When off, the model is the single-person model and the spouse inputs are not used.
- When on, the spouse has the **same per-person inputs as the primary person** (3.0, 3.1 and 3.2). The two people are labelled **You** and **Spouse** throughout (owner-confirmed, 17 December 2026).
- Spouse defaults equal the primary person's defaults, which the owner can override per person.
- **Values entered for the spouse are kept in the saved file even when the switch is off,** and reappear when it is switched on.
- The house, outgoings, dated items and equity release are shared (3.0). Both people are assumed alive to a common end (4.13).

### 3.1c Dated spending items (added in v0.17)
A household list, empty by default. Each item has:
- **Name** (text).
- **Type:** annual (spread evenly as one twelfth a month) or one-off (paid in a single month).
- **Amount** in today's money.
- **Start month**, and for an annual item an **end month** (inclusive). A one-off uses the start month only.
- **Inflation-linked:** yes or no, **default yes**. If yes, the amount is inflated with the price index (4.14); if no, it is a fixed cash amount (for example a fixed mortgage payment).

Items are **added on top of the outgoings table** and are **not affected by a sale** (a full sale changes no outgoings, 4.10). They are part of the household's outgoings for every purpose: net cash, shortfalls, cash gap and funds exhausted. The monthly CSV shows the dated items total (and each item, owner-confirmed). Examples: a mortgage payment until March 2031; a new car in 2030; a care event of £60,000 a year for three years.

### 3.2 Variables the owner can tweak
**Scope** shows whether the variable is per person (each person has their own copy, defaulting to the same value) or household (one value).

| Variable | Scope | Default |
|---|---|---|
| Growth rates | Household | **Separate rates** for cash (taxable savings and cash ISA), stocks-and-shares ISA, pension investments and house prices (see 5.2). |
| Inflation rate | Household | Sourced default (see 5.2). |
| Salary growth rate | Household | Sourced default, overridable. Contributions and the bonus rise with it. |
| State Pension | Person | **£12,547.60 a year** (£241.30 a week, 2026/27), read from the 2026/27 rules. Rises with the **inflation assumption only** (owner's choice, prudent). The app prompts the user to enter their gov.uk State Pension forecast. The month State Pension age is reached must be later than the model start month: an error otherwise (3.0a). |
| Retirement age | Person | **55**. Converted to a date from that person's date of birth. The retirement month must be later than the model start month: an error otherwise (3.0a). |
| Minimum pension age | Person | **57** |
| DB scheme normal pension age | Person | **65** |
| DB start age | Person | **Defaults to the DB scheme normal pension age** (65). It cannot be set below the minimum pension age: this is an **error** that stops the run, shown beside the field (owner, 19 December 2026). The month the start age is reached must also be later than the model start month: an error otherwise (3.0a). |
| DB early-retirement reduction | Person | **4% for each year** the DB start age is before the normal pension age, pro rata for part years. |
| DB revaluation cap and increase cap | Person | **None** (full inflation). Optional % caps for revaluation before payment and for increases in payment. |
| Drawdown strategy | Household | **Fill personal allowance** (4.5a). The alternative is **Savings first** (no planned DC withdrawals). |
| Cash reserve | Household | **On, as a fixed amount of £50,000** in today's money, by default. Three choices: **off**; **fixed amount** (default £50,000); or **months of outgoings** (default **6 months**). The reserve is held in readily accessible cash, taxable savings and cash ISAs together (see 4.16). |
| Bonus: share sent to pension | Person | **0%** (all to savings). The user chooses any share from 0% to 100%; the rest goes to savings. The pension share is treated as **salary sacrifice** (see 4.12). |
| Equity release option | Household | **Off** by default (see 4.10). When switched on the defaults are: method **lifetime mortgage**, trigger **automatic**, trigger age **75** (the younger person's age, used when the trigger is set to an age), downsize to **60%** of the current house value (used for a downsize). |
| Moving costs | Household | **£5,000 fixed (today's money) + 1.5% of the sale price + Stamp Duty Land Tax on the new home** (downsize only; England's standard home-mover rates for all three nations). Applies to a downsize or a full sale, not to a lifetime mortgage (4.10). |
| DC income method | Person | **Drawdown** by default, or **annuity**. For annuity use market rates (5.3). |
| Take the 25% tax-free lump sum | Person | **Not taken** by default. **Optional** with drawdown. **Mandatory** with an annuity (4.6). |
| Annuity type | Person | **Level** by default, or inflation-linked. |
| Annuity: single or joint life | Person | **Joint life, 50% to the survivor**, by default. With the spouse off (or after the partner has died) an annuity bought is single life (4.17). |
| DB survivor pension | Person | **50%** of the deceased's DB pension (4.17). |
| Age at death (death runs only) | Person | Blank: **ONS life expectancy** (4.17). |
| Death-in-service lump sum | Person | **4** times salary (4.17). |
| Survivor share of outgoings | Household | **70%** on each outgoings line (4.17). |
| Modelling end age | Household | **100**. Applies to the younger person (4.13). |
| Annual ISA allowance | Person | **£20,000**, held **flat in cash terms** (frozen to April 2031). Read from the 2026/27 rules. |
| Cash ISA limit | Person | **£20,000 at all ages** (the same as the total allowance). Budget 2026 reversed the planned £12,000 limit for under-65s (verified in stage 0). Held as its own rule by tax year, so a future change is data only. Flat in cash terms. Read from the 2026/27 rules. |
| Lump sum allowance | Person | **£268,275**, fixed in cash terms. Read from the 2026/27 rules. |
| Contribution above salary | Person | An employee contribution larger than the salary is an **error** that stops the run (owner, 27 December 2026). |
| Pension annual allowance | Person | **£60,000**, fixed in cash terms (taper not modelled). Exceeding it gives a **warning only**. Read from the 2026/27 rules. |
| What-if settings | Household | See 4.15: scenario band, market fall, survival odds. |
| Display basis | Household | **One global setting**, today's money or actual values. **Default: today's money.** |

Every default in this table and in section 5.2 must appear on a screen of the app (7.2 says which screen holds which field; the **Assumptions screen** holds most of them, and items with a field elsewhere are not repeated, owner, 19 December 2026). Each one is editable, shows its source or basis, and has a reset-to-default control. **Per-person assumptions show one value for each person**, each with its own overridden flag.

**Defaults are data (v0.19).** Every default value is held in `src/config/defaults.js`, with its source, as-of date and **default version id**, so a default can be changed without changing code. The schema (`src/schema/inputs.js`) holds only the field rules. The statutory defaults (the ISA allowance, cash ISA limit, lump sum allowance, annual allowance and State Pension amount) are **not copied**: they are read from the 2026/27 values in `src/config/rules.js`. Changing a default means updating its default version id (7.6). The engine never reads defaults; it receives resolved inputs (section 6).

## 4. Modelling rules the owner confirmed

### 4.1 Time, output and shortfalls
- **Monthly engine** from the model start date to the date the **younger person** reaches the end age.
- Annual rates are converted to monthly equivalents: (1 + r)^(1/12) − 1. Every rate reaches the engine as a **series by month** (section 6), constant by default.
- **Display is annual:** the chart and table show year-end balances and annual totals, **as household totals**. **Monthly detail, including each person's figures, is in a CSV.**
- **Unfunded shortfall (v0.17).** When household outgoings (including tax and dated items) cannot be met from income and the funding tiers available that month (4.13 rule 5), the unmet amount is **treated as not spent**: it is recorded in an **unfunded shortfall account** (totalled in today's money and in actual values) and never creates a debt or a negative balance. Later surpluses are routed normally.
- **Markers (two always, and a third when the cash reserve is on, 4.16):**
  - **Cash gap:** the first month with an unfunded shortfall **while some money is still locked**: a DC pot before its owner's access date, or house equity when equity release is on but not yet allowed (before the younger person is 55, or before a set trigger age). Shown in amber.
  - **Funds exhausted:** the first month with an unfunded shortfall when the savings (taxable, cash ISA and stocks-and-shares ISA) and DC pots **of everyone in the household** are all used up, and, with equity release on, no further release is possible (the facility is at its limit, or the downsize or sale has happened). Shown in red. House equity counts only if equity release is on. With release off, the chart still shows the house value.
  - **Reserve breached (v0.20):** only when the cash reserve is on. The first month the household's readily accessible cash is below the reserve (4.16).
- The headline also reports the **total unfunded shortfall** to the end age (today's money). Funds can recover after either marker (for example when a DB or State Pension starts); the markers keep the first month, and the chart shows the months with a shortfall.
- Internally the model runs in nominal (actual) terms. The display setting divides actual values by the price index (4.14) to give today's money. Every rate entered therefore **includes inflation**. A month's flows are divided by that month's index; a balance is an end-of-month figure and is divided by the index at the month end (the next month's). The monthly CSV's price index column is the one for flows.
- Accepted conventions: salary, contributions, the bonus, a DB pension once it has started and State Pension step up each April; outgoings and the deflator move monthly. Retirement, DC access, DB start, State Pension start and NI stopping take effect from the first day of the month in which the relevant birthday or date falls, for each person from their own date of birth.
- **Missing day (v0.19).** A birthday or date whose day does not exist in the month it falls in is taken as **the 1st of the next month** (29 February is 1 March in non-leap years, 31 September is 1 October). This generalises the 29 February rule. For a few birth dates (the 31st, in the 1960 to 1961 State Pension age phase-in) it puts State Pension age one month later than the month containing the legal date (the last day of a month).

### 4.1a Income gap before retirement (owner, 24 December 2026)
Spending that cannot be met **before the first retirement** is usually an input error, because it would be a problem today. **Results** shows a warning above the scenario tiles when it happens.
- **Only when money runs out:** the months counted are those with an unfunded shortfall (4.1). Pay below spending is not reported while savings cover it.
- **Couples:** months before the earlier of the two retirements.
- **All spending counts,** one-off dated items included.
- **By tax year:** the warning names the tax years affected and the total short, in the chosen display basis, and points to the Income, Outgoings and Savings screens. A year short by less than £1 is ignored.
- It reads the both-alive run, changes no result, and is included in the screen reader announcement.
- **Pension access is unchanged** (owner, the same day): a DC pot stays locked until the later of retirement and the minimum pension age (4.5).

### 4.2 Tax and NI
- England regime only. **Each person is taxed separately** on their own income, with their own personal allowance, bands, savings allowances and NI.
- Tax years run 6 April to 5 April; in the engine the tax year runs from the April month to the March month. The personal allowance (£12,570) and basic-rate band (£37,700, higher-rate threshold £50,270) are frozen until 5 April 2031. **After 5 April 2031 every tax, savings and NI threshold rises with the price index** (owner, 13 December 2026): the personal allowance, basic-rate band, additional-rate threshold, taper threshold, starting rate band, personal savings allowances and the annual and monthly NI thresholds (4.14). The ISA, lump sum and annual allowances and the £2,000 salary sacrifice NI limit stay fixed in cash terms. Tax rules are held **by tax year** (section 6).
- Rates are 20%, 40% and 45%, with 45% above £125,140 and the personal allowance tapering away between £100,000 and £125,140. All bands apply to every income type.
- Taxable income includes salary, bonus, DB pension, State Pension, annuity income, the taxable part of DC withdrawals, and taxable savings interest. ISA interest, growth and withdrawals are tax free. Withdrawals from taxable savings are capital and not taxed, but the interest is.
- **Savings interest (verified in stage 0):** taxed at the savings rates, **20/40/45% in 2026/27 and 24/44/49% from 2027/28** (announced at Budget 2026, owner's choice; the enacted 22/42/47% is kept in the config as a note). The **personal savings allowance** (£1,000 basic rate, £500 higher rate, £0 additional rate) and the **£5,000 starting rate for savings** (0%, reduced £1 for £1 by non-savings income above the personal allowance; frozen to 5 April 2031, then indexed) are unchanged. **From 2027/28 the personal allowance is set against non-savings income first.**
- **Pension Tax Allowance:** not modelled (owner's decision, stage 0). State Pension is taxed like any other income.
- **In-year settlement (v0.17):** each month, tax is worked out PAYE-style on a cumulative basis: tax due on year-to-date income, using **pro-rated allowances and bands** (n/12 in month n of the tax year), less tax already charged. In the **March month** a **true-up** charges or refunds the difference between tax already charged and the exact liability on the year's actual income. Annual tax therefore always equals tax on annual income.
- **First (stub) tax year (v0.17).** Only the modelled months' income and tax are ever counted; earlier months are never added as income or assets.
  - If the person entered **taxable income so far (E)** and **tax paid so far (P)**: the first year's liability is tax on (E + modelled income), and the tax charged in the model is that liability minus P (a negative figure is a refund).
  - If either is blank (owner, 27 December 2026): earlier pay is estimated as the **entered salary less the employee contribution**, for the earlier months, plus the **April bonus** paid as cash (the entered bonus less its pension share) when the start is after April, and the tax already paid on it as PAYE would have charged by then (pro-rated allowances). Savings interest in the earlier months is estimated from the average of the modelled months. The first year's liability is tax on the estimate plus modelled income, less the estimated tax paid (a negative figure is a refund). Pension draws are never scaled back into the earlier months.
  - **Pensions in the estimate (owner, stage 15):** DB, State Pension and annuity income all start after the model start (3.0a), so they add **nothing** to the earlier months' income.
  - Done for each person.
- **Employee National Insurance (v0.17):** worked out **monthly, per pay period**, on gross pay in the month including any bonus paid as cash: 8% between the monthly primary threshold (£1,048) and the monthly upper earnings limit (£4,189), 2% above (2026/27 values, unchanged for 2027/28). **No employee NI is charged from the month containing the person's State Pension age.**

### 4.3 Working years
- Monthly net cash for each person is gross salary (one twelfth of the annual figure), plus any bonus in April, minus income tax, minus employee NI, minus the employee pension contribution, plus any DB pension, State Pension or annuity that has started. **The household's net cash is the sum for both people minus the shared outgoings and dated items** (4.13).
- Salary rises at the salary growth rate; contributions and the bonus rise with it.
- Each person's working years end at their own retirement date.
- **Surplus:** routed as in 4.8 (cash ISA, then stocks-and-shares ISA, up to the allowances, then taxable savings), using the household routing in 4.13.
- **Deficit:** funded from savings in the household order (4.13 rule 5).

### 4.4 Pension contributions and tax treatment
- Both employee and employer contributions go into that person's DC pot.
- Income tax on pay is worked out on **gross pay less the employee contribution** (net pay). NI is charged on full gross pay. Employer contributions are outside both.

### 4.5 DC pension access
- **Each person's** DC pot can be drawn only from the **later of that person's retirement date and minimum pension access date** (their DC access date).
- Between retirement (55) and access (57), outgoings are met from savings. If savings run out first, the unmet amount is an unfunded shortfall and the cash gap marker fires (4.1).

### 4.5a Drawdown strategy (added in v0.17)
- **Default: Fill personal allowance.** In each tax year from a person's DC access date, while their pot is in drawdown and not empty, the model makes **planned DC withdrawals** so that the person's taxable income for the tax year reaches (but does not exceed) their personal allowance. This applies even when savings could cover the household's spending, so the allowance is not wasted.
  - With the lump sum **not taken**, 25% of each withdrawal is tax free, so the gross planned withdrawal is (personal allowance − other taxable income) ÷ 0.75 (about £16,760 a year with no other income). With the lump sum **taken** (4.6), it is (personal allowance − other taxable income).
  - **Mechanics (owner-confirmed in stages 4 and 5):** the planned amount is **recalculated every month**. The taxable amount drawn this month is (personal allowance − income already counted this tax year − pension income still to come this tax year) ÷ the months left in the tax year, including this one, and never below zero. Each part is as follows.
    - **Income already counted:** the person's taxable non-savings income so far this tax year, including this month's. In the first tax year it also includes the months before the model start: the person's "taxable income so far" if both "so far" figures were entered, and otherwise **the salary and April bonus estimate of 4.2** (owner, 27 December 2026). With no salary or bonus entered, **a pro-rata share of the allowance** for those months (allowance × earlier months ÷ 12), so that stub year draws only its own share.
    - **Pension income still to come:** DB and State Pension that start later in the tax year are allowed for in advance (a pension that has already started in the tax year is part of the income already counted). Salary is not projected: drawdown starts at or after retirement, when salary has stopped, and salary earlier in the tax year is already counted.
    - **Savings interest does not reduce the amount.**
    - The March true-up (4.2) settles any small difference.
  - Planned withdrawals are household income for the month. Any net cash left after outgoings is a **surplus** and is routed as in 4.8 and 4.13 (cash ISA, then stocks-and-shares ISA, then taxable savings).
  - Applies per person, so a couple uses both personal allowances.
- **Alternative: Savings first.** No planned withdrawals; DC is drawn only as the shortfall tier in 4.13 rule 5.
- After planned withdrawals, any remaining shortfall is funded in the household order (4.13 rule 5).
- The strategy sits behind the strategy hook in section 6, so other rules (for example filling the basic-rate band) can be added later.

### 4.6 Tax-free cash from the DC pot
- **Drawdown, lump sum taken:** 25% of the pot is paid at the DC access date, capped by the remaining lump sum allowance (default **£268,275**). It is routed as in 4.8 and 4.13. All later DC withdrawals are fully taxable.
- **Drawdown, lump sum not taken:** **25% of each withdrawal is tax free and 75% is taxable**, until the cumulative tax-free total reaches the lump sum allowance. After that, withdrawals are fully taxable.
- **Annuity:** the lump sum is **mandatory** (locked on in the app, with a short explanation). The annuity is bought with the pot **after** the lump sum, and its income is fully taxable.
- All of this is **per person**, each with their own lump sum allowance.
- The app notes beside the lump sum choice that cash taken out of the pension and not fitting in ISAs is held in taxable savings at the cash rate (built, owner, 27 December 2026).

### 4.7 DC income method and DB pension
- **Drawdown:** the DC pot is invested at the pension growth rate. Withdrawals are the planned withdrawals (4.5a) plus any shortfall withdrawals, grossed up for tax (section 6 solver), until the pot is exhausted.
- **Annuity:** at the DC access date the pot (after the lump sum: 4.6) is converted to an annuity using the rate table by age (5.3), paid monthly. **Level** or **inflation-linked**, **single** or **joint life** (4.17). Ages above 75 use the age-75 rate. The income is taxable and counts as pension income (not scaled up in the first-year estimate, 4.2).
- **DB pension (v0.17):**
  - The stated amount is the pension at the scheme normal pension age, in today's money. It **revalues with the price index** (4.14) from the model start date to the payment start month, subject to the optional revaluation cap.
  - The **DB start age** defaults to the normal pension age (65), cannot be set below the minimum pension age, and pays from that date **whether or not the person is still working**, taxed with any salary.
  - If the start age is before the normal pension age, the pension is reduced by **4% for each year early** (pro rata by months): factor = 1 − 0.04 × (years early). A later start gets inflation revaluation only (no late-retirement increase).
  - **No early-retirement exemption (owner, stage 15):** the start age must be reached after the model start (3.0a), so there is no "already in payment" case: the reduction above always applies to a start age before the normal pension age.
  - Once it has started it rises each April with the price index (4.14), subject to the optional increase cap. It is taxable.

### 4.8 Cash savings, ISAs and the ISA top-up (revised in v0.18)
- Each person has **three pots**: taxable savings (cash), **cash ISA** and **stocks-and-shares ISA**. Taxable savings and the cash ISA grow at the cash rate; the stocks-and-shares ISA grows at its own rate (default 5.0%).
- **Allowances:** a total ISA allowance of £20,000 per tax year (frozen to April 2031), and a **cash ISA limit of £20,000 at all ages** (Budget 2026 reversed the planned £12,000 limit for under-65s; verified in stage 0). The whole allowance can therefore go into the cash ISA. The cash limit stays a separate rule by tax year, so a future change needs no engine change.
- **Routing in:** surpluses, excess income, the lump sum, planned withdrawals not spent and any property proceeds go, for each person, to the **cash ISA first** up to the lower of the remaining total allowance and the remaining cash limit, **then the stocks-and-shares ISA** up to the remaining total allowance, **then taxable savings**. With two people, the household routing in 4.13 decides each person's share first. **With the current limits, routed money all goes to the cash ISA, and the stocks-and-shares ISA grows only from its opening balance** (the owner kept cash-ISA-first routing in stage 0).
- **ISA top-up (yearly):** in the March month, after the month's outgoings and withdrawals, the model moves money from a person's taxable savings into that person's ISAs (cash ISA first, then stocks-and-shares ISA, within the allowances) so the annual allowance is fully used, limited to the taxable balance. There is no top-up between people.
- **Drawing:** taxable savings first, then **cash ISA**, then **stocks-and-shares ISA** (household tiers, shared pro rata between people as in 4.13). With the cash reserve on, the order changes as set out in 4.16.
- Interest on a person's taxable pot is taxed on that person.

### 4.9 State Pension
- Amount: default £12,547.60 a year (the full new State Pension for 2026/27), overridable **per person**. The app prompts the user to use their gov.uk forecast. It rises each April with the **price index only** (4.14), the owner's prudent choice. (For reference, the full rate for 2027/28 is £250.70 a week, £13,036.40 a year, above inflation, under the triple lock.)
- Age: **calculated from each person's date of birth under current legislation** (verified in stage 0; table in `src/config/tables.js`):
  - Born before 6 April 1960: 66.
  - Born 6 April 1960 to 5 March 1961: between 66 and 67, rising a month at a time (for example, born 15 April 1960 gives 66 years 1 month).
  - Born 6 March 1961 to 5 April 1977: 67.
  - Born 6 April 1977 to 5 April 1978: a **fixed date** for each monthly birth band, from **6 May 2044** (born 6 April to 5 May 1977) to **6 March 2046** (born 6 March to 5 April 1978), not a monthly age.
  - Born after 5 April 1978: 68.
- The rise to 68 is current law but is under review; re-check it each year.
- It is taxable income. The Pension Tax Allowance is not modelled (4.2).

### 4.10 Equity release: off by default; when on, three modes (revised in v0.17)
Each mode can be triggered **at an age the owner sets, or automatically** when the savings (all three pots) and the accessible DC pots of everyone in the household are exhausted. **For a set age, the age is the younger person's age.** **No release of any kind happens before the younger person is 55**: a trigger that fires earlier waits until the month containing the younger person's 55th birthday, and any gap meanwhile is a cash gap (4.1). The house is one shared asset.

1. **Lifetime mortgage (drawdown facility).** From the trigger, a facility is open. It is the **last funding tier** (4.13 rule 5): it is drawn **only to meet shortfalls**, month by month. The total amount drawn (principal) may not exceed the **maximum loan-to-value for the younger person's current age** (5.3) × the current house value; the limit rises with age. **The single-life LTV table is used with the spouse switched off, and the joint table with the spouse switched on** (owner's decision, stage 0). Interest rolls up monthly on the outstanding balance at the fixed lifetime mortgage rate. The debt is deducted from house value, and net equity never goes below zero (no-negative-equity guarantee). No moving costs apply.
2. **Downsize.** Move to a home worth a **% of the current house value** (owner input). The difference, **less moving costs**, is released as cash and routed as in 4.8 and 4.13.
3. **Full sale.** The house is sold and the proceeds, **less moving costs**, are routed as in 4.8 and 4.13. **A full sale changes no outgoings** (owner, stage 6): the outgoings table carries on by age band, and the **Residential costs** line in it (3.1a, default £60,000 a year from age 80) stands for renting or residential care. Dated spending items continue (3.1c).

**Moving costs (v0.17):** fixed **£5,000** in today's money (inflated to the move date) **+ 1.5%** of the sale price of the home being sold **+ Stamp Duty Land Tax** on the new home for a downsize. **Stamp Duty (owner, stage 6):** England's standard residential home-mover rates (5.3), used for Wales and Northern Ireland too, with no surcharges or reliefs; the bands are flat to 2030/31 and then **rise with the price index**, like the tax and NI thresholds (4.14). A full sale has no Stamp Duty. A lifetime mortgage has no moving costs.

### 4.11 Display
- The single global display setting, as in 4.1.
- Tooltips on the graph, and a year-by-year table with CSV export, **showing household totals**. A monthly CSV, with per-person detail, is also provided.

### 4.12 Annual bonus (revised in v0.19)
- Input is £ per year in **today's money**, default **0**, **per person**. It grows with salary growth and is paid in **April**.
- **A user-chosen split (v0.19):** the person sets the **share of the bonus sent to pension**, any figure from 0% to 100%. The rest goes to savings. **Default 0%: all to savings.** This replaces the earlier two-choice route.
- **Savings share:** taxed as pay, NI charged (monthly, 4.2), and the net amount joins that month's net cash.
- **Pension share:** treated as **salary sacrifice**. The gross amount goes into the DC pot with **no income tax**. **NI:** none up to 5 April 2029. **From 6 April 2029, only the first £2,000 a year of salary sacrifice is free of NI**; the cap applies to the pension share (the only salary sacrifice modelled in v1), and employee NI is charged on the excess in the bonus month (monthly per-period rules). The app says clearly that this is the treatment and that it depends on the employer offering salary sacrifice. Employer NI savings are not modelled.
- **Pension annual allowance:** total contributions (employee, employer and the pension share of any bonus) in a tax year are compared with that person's annual allowance. Exceeding it shows a **warning only**, naming the person.

### 4.13 Two-person household rules
Applies when **Include spouse** is on. With it off, nothing in this section changes the single-person model.

1. **Common end.** In the main results both people are assumed alive for the whole projection, which ends when the **younger** person reaches the end age. The death of one of you is modelled separately, as two extra runs (4.17). Each scenario tile says what it assumes (7.2a).
2. **Rules per person.** Sections 4.2 to 4.9 and 4.12 apply to each person separately, including the drawdown strategy (4.5a).
3. **Household cash pool.** Each month, household net cash is the sum over both people of (pay and bonus paid in cash, planned DC withdrawals net of tax, DB, State Pension, annuity, minus income tax, NI and employee contributions) minus the shared outgoings and dated items.
4. **Surplus routing.** Surplus income, any tax-free lump sum, and any downsize or sale proceeds are routed as one household amount: **(a)** into ISAs, **shared between the people in proportion to each person's remaining total ISA allowance** (nobody receives more than their remaining allowance), each person's share going **cash ISA first** (within their cash limit), **then stocks-and-shares ISA**; **(b)** any excess goes to taxable savings, **split 50/50**. Gifts between spouses are exempt and the recipient can subscribe to their own ISA, so this routing is realistic.
5. **Shortfall funding.** The household order is: **taxable savings, then cash ISAs, then stocks-and-shares ISAs, then DC pensions** (each person only from their own DC access date), **then the lifetime mortgage facility** (if open). **Within each tier the amount is shared pro rata to each eligible person's balance in that tier.** For the DC tier, **gross withdrawals are shared in proportion to the eligible pot balances**, each person's tax is worked out on their own income, and the total gross amount is solved by bisection (section 6) so that the net proceeds meet the shortfall. Anything still unmet is an unfunded shortfall (4.1). **With the cash reserve on, the order is the one in 4.16.**
6. **ISA top-up.** Per person, as in 4.8, in March.
7. **Savings interest and tax.** Interest on each person's taxable savings is taxed on that person.
8. **Equity release.** One shared house. Trigger age, loan-to-value (joint table) and the minimum age of 55 use the **younger** person's age.
9. **Outgoings.** One shared table, column chosen by the younger person's age. A full sale changes no outgoings; dated items continue.
10. **Markers.** Cash gap and funds exhausted are household tests (4.1).
11. **Equivalence.** With the spouse switched off, results equal the single-person model. A spouse with zero salary, zero pensions, zero savings, a State Pension of £0 and the same date of birth as the primary person gives the same results, **within these limits**: the household's surplus routed into ISAs in a tax year does not exceed one person's ISA allowance, and taxable savings interest stays within one person's savings allowances (beyond that the spouse's own allowances lower the household's tax, rule 4 and 4.2). The exception is equity release on, where the joint LTV table applies (4.10).
12. **Not modelled in v1:** marriage allowance, transfers of assets between spouses other than the routing above, joint-account interest splits, any effect of inheritance tax on the cash flows (it is reported only, 4.18), and, in the main run, any event on the death of one party (the death runs are 4.17).

### 4.14 Price index and uprating (added in v0.17)
- The engine holds one monthly **price index** I(t), with I(start) = 1, built from the monthly inflation series, and one **earnings index** built from salary growth.
- Every inflation-linked amount is held as **base × I(r) / I(start)**, where the base is in today's money and r is its **reference month**. Each item's reference month moves as follows:
  - **Outgoings (including the Residential costs line), dated items (if linked) and the fixed part of moving costs:** r is the current month (monthly inflation).
  - **State Pension:** r is the most recent April month on or after the start date (the start month if no April has passed). The pension steps up each April.
  - **DB pension:** before payment, r is the payment start month (revaluation up to the start), subject to the revaluation cap. Once paying, r moves to each April, so the first April increase covers only the months since payment started; the increase cap applies.
  - **Inflation-linked annuity:** r is the purchase month, then each April.
  - **Thresholds after 5 April 2031 (owner, 13 December 2026):** the frozen values × I(April of the tax year) / I(April 2031), for **all** of: the personal allowance, basic-rate band, additional-rate threshold, taper threshold, starting rate band, the personal savings allowances (basic and higher), the annual and monthly NI primary thresholds and upper earnings limits, and the **Stamp Duty Land Tax bands**. The ISA allowance, cash ISA limit, lump sum allowance, pension annual allowance and the £2,000 salary sacrifice NI limit stay fixed in cash terms (3.1).
- **Salary, contributions and the bonus** use the earnings index, stepping each April.
- This is what keeps nothing counted twice.

### 4.15 What-if extras (added in v0.17; built in stage 10)
All of these are extra runs of the same engine (summary mode, section 6) or a table lookup. They do not change the main results.
- **Scenario band.** Two extra runs: **pessimistic** (pension and stocks-and-shares ISA growth −2 points, inflation +1 point) and **optimistic** (growth +1 point, inflation −0.5 points). House growth moves by the same points as pension growth (owner, 25 December 2026); cash growth is unchanged, and so are salary growth and the lifetime mortgage rate; inflation also moves the outgoings table, State Pension and DB uprating through the price index (owner, 19 December 2026). The headline shows the funds-exhausted age as a range, and the chart can show the band. The adjustments are editable.
- **Market fall at retirement.** One extra run (shown as a headline note) with a **−25%** fall applied to each person's DC pot and stocks-and-shares ISA in that person's retirement month. Cash pots and the house are not affected. Editable.
- **Goal-seek (owner-confirmed 19 December 2026):** both searches use the central run, and success means funds are never exhausted up to the last projected death, or the model end date if there is none (owner, 23 December 2026). Using the cash reserve, a cash gap or the lifetime mortgage is allowed. (From stage 22 a long shortfall also fails: 4.20.)
  - **Sustainable spending:** the largest uniform multiplier on the whole outgoings table (every line, including Residential costs; not dated items) for which funds are never exhausted up to that date, found by bisection in steps of 0.5% from 0% to a cap of 300% (beyond which the tile says "more than"; if even a zero table fails, "not possible"), shown as a total in today's money for the current age band.
  - **Earliest workable retirement age:** for a chosen person (the other held fixed), the earliest retirement age, in whole months, at which funds are never exhausted up to that date, found by search from the model start month to the month before the end date. A couple has one tile per person.
- **Survival odds.** From ONS cohort life tables (by sex and year of birth): the chance of each person being alive at the funds-exhausted age and, for a couple, the chance that at least one is alive. Conditional on being alive at the model start, each person at their own age on the funds-exhausted date (partial years interpolated by month, the age-99 rate held above 99, 2074 rates improved 1.1% a year after 2074); people are taken as independent. Shown in Scenario detail on Results (7.2a).
- Each extra runs automatically when results are recalculated, unless the owner turns it off in the What-if settings.

### 4.16 Cash reserve (added in v0.20; built in stage 2)
An optional household setting that keeps a minimum of readily accessible cash untouched for as long as other money is available, and warns when that minimum is breached.

- **Setting.** Three choices, one household setting. **Fixed amount (default): £50,000**, in today's money, so it rises with the price index like other amounts (4.14). **Off.** **Months of outgoings:** default **6 months**. In the months setting the reserve in a month is N × that month's household outgoings: the outgoings table plus **annual** dated items, in actual money for the month. **One-off dated items are left out** (owner, 13 December 2026). Tax, NI and contributions are not counted.
- **What counts as the reserve.** The household's **taxable savings and cash ISAs** together (both people when Include spouse is on). Stocks-and-shares ISAs, DC pots and house equity do not count.
- **Funding order with the reserve on.** A shortfall is met in this order: **(1)** taxable savings, then cash ISAs, **only up to the part of the household's cash above the reserve**; **(2)** stocks-and-shares ISAs; **(3)** DC pensions (each person from their own access date, gross-up solved as in 4.13 rule 5); **(4) the reserve itself** (taxable savings, then cash ISAs); **(5)** the lifetime mortgage facility, if open. Each tier is shared pro rata between people as in 4.13. Anything still unmet is an unfunded shortfall (4.1). With the reserve off the order is unchanged. The reserve is only a limit on drawing: no money is moved to build it up, and surpluses are routed as usual (4.8, 4.13 rule 4).
- **Breach.** The reserve is **breached** in any month in which, after that month's funding and routing, the household's taxable savings and cash ISAs together are **below the reserve** (owner confirmed the timing). It is tested **from the first month**, so a household that starts below its reserve is in breach from month one (owner).
- **Output.** The first breach month is a **reserve breached** marker. The result also records the number of months in breach, and a warning (code `reserveBreach`) is added to the warnings list. The headline gets an amber note, for example "Cash reserve of £50,000 breached from June 2041" (7.2a).
- **Other rules are unchanged.** Cash gap and funds exhausted keep their meaning (4.1): the reserve counts as savings, so funds exhausted fires only after the reserve is spent too. Because the reserve is spent before the lifetime mortgage facility, an automatic equity release trigger (4.10) waits until the reserve cash is also used. Tax rules are unaffected.

### 4.17 Death of one party (added in v1.2; engine built in stage 16, screens in stage 17)
Applies only with **Include spouse** on. The spouse is always treated as a husband, wife or civil partner. The **main results do not change**: both people are still alive to the common end (4.13). Two extra **death runs**, "You die" and "Spouse dies", follow this section.

**When.**
- Each person has an **age at death** (whole years). Blank means **ONS life expectancy** for someone alive at the model start, rounded to the nearest year. Below age 30 (before the life tables start) there is no default, so no run until an age is entered.
- The death happens at the start of the month in which that birthday falls, which must be after the model start month (an error otherwise).
- A death run ends when the **survivor** reaches the end age. If that is before the death, nothing happens.

**What passes to the survivor (everything).**
- Taxable savings pass to their taxable savings. ISAs stay ISAs (cash to cash, shares to shares) and use none of the survivor's own allowance.
- The DC pot is **inherited**. The survivor can draw it **from the death**, whatever their own age. Shortfalls are shared between it and the survivor's own pot in proportion to their size. It stays in drawdown even if the survivor uses an annuity. It grows at the pension rate and uses no lump sum allowance.
- Death **before 75**: inherited withdrawals are tax free. **75 or over**: wholly taxable on the survivor, with no tax-free share.
- **Death-in-service:** only if the death is before the person's retirement age. The multiple (default 4) times their salary at the time, tax free, goes to the survivor's ISA allowance first (cash first), then taxable savings.

**Income.**
- The deceased's salary, bonus, contributions and State Pension stop. The survivor works to their own retirement age as before.
- **DB:** the survivor percentage (default 50%) of what the deceased was receiving, or would have received from their **planned start date**, including any early reduction. Taxable.
- **Annuity:** single life stops. Joint life pays the survivor 50%, tax free if the death was before 75 and taxable otherwise.
- An annuity bought after the partner's death is single life.

**Spending and the house.**
- Each outgoings line is multiplied by its **survivor share** (default 70%), in the column for the **survivor's** age. Dated items continue unchanged. The cash reserve setting is unchanged.
- Equity release uses the survivor's age (trigger and minimum 55) and the **single** loan-to-value table. A loan already drawn continues.

**Tax in the year of death.** The deceased keeps the full year's allowance: any overpaid tax is refunded month by month to March and joins the household's money.

**Results of the death runs (stage 17 and later owner decisions).**
- There is one **scenario tile** for each death run, **You die first** and **Spouse dies first**, beside **Both alive**. A tile with no age to use reads "No run"; "No effect" when the model ends for the survivor before the death.
- Selecting a death tile drives the graph, the tiles under it, notes, year-by-year table and both CSV downloads (the file name adds `-you-die` or `-spouse-dies`). Scenario range, market fall, goal-seek and survival odds are not shown for a death run, which uses central assumptions only.
- The tiles quote the age and date of **both** deaths; the survivor's is their projected death (4.18), even when it is after the model end date.
- After the death the graph marks it, drops the deceased's later retirement, DC access and State Pension markers and calls a later DB start the survivor's DB pension. The table shows "–" for the deceased's age and the monthly CSV leaves it blank.

**Inputs (stage 17, owner, 22 December 2026).** Shown only with the spouse on: DB survivor % on **Savings**; death-in-service multiple on **Income**; the survivor share of each line as a column of the **Outgoings** table (Reset table also resets it); single or joint life annuity under **Pension realisation**. The projected age at death is in **Death and inheritance tax** on **Assumptions** (shown for a single person too), with the ONS age shown in the empty box.

**Inheritance tax** is reported as in 4.18.

### 4.18 Inheritance tax (added in v1.4; built in stage 18)
**Report only** (owner): it never changes a cash flow, a balance or any other result.

**When.** On the death of the last survivor. Each person has a **projected age at death** (the death.age field; blank means ONS life expectancy, none under 30), now shown for a single person too and required to be after the model start. A death after the model end date is taken at the end date. The estate is the balances at the end of the month before the death.

**Views.** **Both alive:** at the later of the two projected deaths, using both-alive balances (spending and pensions ignore the first death). **You die / Spouse dies:** at the survivor's projected death in that run. Without an entered age, the survivor's ONS life expectancy is **worked out again from the month of the first death** (owner, 23 December 2026). An entered age is never overridden: if it is not after the first death, no figure is shown. A single person has the one figure.

**Estate.** Taxable savings, ISAs, DC pots (own and inherited; only for deaths from April 2027), the house less any lifetime mortgage (never more than the house value), and **other assets** (one input in today's money, rising with inflation, used only here). Nothing passing to a spouse is taxed. Death-in-service is excluded; DB, annuity and State Pension add nothing.

**Allowances.**
- Nil-rate band £325,000 and residence nil-rate band £175,000; taper threshold £2m (£1 of residence allowance lost for every £2 above). Fixed to 2030/31, then rising with the price index from April 2031.
- **Residence allowance** only if **children or grandchildren inherit** (input, default yes). Limited to the net home value, or the value of a home earlier sold or downsized from, and to the estate.
- **Passed on by the first to die:** their unused share of each band. The home, and other assets, count half each when testing their estate against the £2m taper.
- **Earlier late spouse:** a tick box per person, **Widowed from an earlier marriage or civil partnership** (default off). When ticked, two percentages (default 0): their unused nil-rate band and their unused residence band. The extra from all predeceased spouses is capped at 100% of each band.
- **Gifts:** a list of giver, month and amount. A gift counts if it was made before the giver's death and less than 7 years before it; it uses the nil-rate band. A past gift is in the pounds given; a future one is in today's money (and must also be entered as a dated item, so it leaves the estate; the gifts list warns of this beside a future gift).

**Tax.** 40% on the estate above the allowances. Not calculated: tax on the gifts themselves, the charity rate, funeral costs, heirs' income tax on inherited pensions (a note says it applies when the last death is at 75 or over).

**Screen.** The **Total assets at last death** tile and a collapsible breakdown (estate lines, allowances, taxable, tax, left after tax) in the display basis. Inputs: other assets on **Savings**; projected age at death, previous-marriage box and percentages, descendants and gifts in **Death and inheritance tax** on **Assumptions** (shown for a single person too). Not in the CSV downloads or chart.

---

### 4.19 Changes from the review of the build readings (owner, 25 December 2026; built in stage 20)

These come from the owner's review of the readings chosen in stages 9 to 14 and 17. **Stage 20 built these on 25 December 2026.** Where this section differs from another section, this section is the newer decision.

1. **Funds-exhausted sentence, back on screen.** It is shown as **"When the money runs out"**, first in Scenario detail, for the run being viewed, in the display basis (owner, 26 December 2026). It quotes the guaranteed income (DB, State Pension, annuity) and the **actual spending** (outgoings table plus dated items, **one-offs included**) over the **same 12 months, starting with the month funds run out**. If fewer than 12 months remain before the model ends, **total only the remaining months and say how many there are**. This replaces the single month multiplied by 12, which also multiplied a one-off by 12.
2. **Annual outgoings now** stays the first month's outgoings table x 12. When there are one-off items in the **first 12 months from the model start**, its note says they are left out (for example "Leaves out £20,000 of one-off items in the first 12 months"). One-offs only; regular dated items are not mentioned.
3. **Past start month on loading.** A loaded file whose start month is **earlier than the current calendar month** has it changed to the **first of next month**, and the load notice says so, giving the old and new months and reminding the user to check the balances, which were entered as at the old date. This applies to every file, validation cases included (`VALIDATION.md` is to say: set the start month back to April 2027 after loading). It replaces the warning in 7.6.
4. **Load example** starts on the first of next month (not the fixed January 2027).
5. **Dated items wholly before the start month are input errors** (owner, stage 20): any one-off dated before the start month, however it got there, and any annual item whose end month is before it. The error shows beside the item and results are hidden until it is fixed.
6. **Dated items** keep their calculation (today's money, rising with inflation when inflation-linked, fixed cash when not). The input section must say this more clearly.
7. **Scenario range: house growth** moves too, by the same points and the same settings as pension and stocks-and-shares ISA growth (pessimistic -2, optimistic +1). Cash, salary growth and the lifetime mortgage rate stay unchanged.
8. **Scenario range and market fall are judged at the last projected death** (the model end date if there is none), like the scenario tiles, and **note a later run-out** ("would run out … if living longer"; owner, stage 20). **Survival odds** still appear whenever money runs out before the model end, even after the last projected death.
9. **Year by year** stays open (or closed) when results update, and looks more clearly expandable and collapsible.

All other stage 9 to 14 and 17 readings were confirmed as built.

### 4.20 Home and care plan (owner, 27 December 2026; built in stages 21 and 22)

The likely path is a downsize, then possibly a lifetime mortgage, then a move to a retirement home with the house sold afterwards. This section **replaces**: the single equity release method and the full sale (4.10); "a full sale changes no outgoings" (3.1a, 4.10, 4.13); the **Care costs** and **Residential costs** lines of the outgoings table and their survivor shares (3.1a, 4.17); and the lifetime mortgage limit that rises with age (4.10).

**Settings (all editable, in one new Assumptions section, "Home and care").** Money is in today's money.

| Setting | Default |
|---|---|
| Care and the move to a retirement home | On |
| Move separately or together (couple) | Separately |
| Age care at home starts | 75 |
| Age at move to the retirement home | 80 |
| Age nursing care starts | 90 |
| Care at home, one person, a year | £17,000 |
| Second person, care at home | +80% |
| Retirement home, one person, a year | £69,000 |
| Second person, retirement home | +100% |
| Nursing care, one person, a year | £82,000 |
| Second person, nursing care | +100% |
| Care cost growth above inflation, a year | 1% |
| Months from leaving home to the sale | 12 |
| Household bills while the empty house is unsold | 50% |
| Downsize | On, at age 65, to 80% of house value |
| Lifetime mortgage | Off; when on, at age 75 |

Sources (27 December 2026): residential self-funder average about £1,325 a week and nursing about £1,572 a week (carehome.co.uk/advice/care-home-fees-and-costs-how-much-do-you-pay); home care about £32 an hour (thecarepanel.co.uk/home-care-cost-worthing), with 10 hours a week assumed. The 1% growth is a cautious judgement, not a researched figure.

**Ages and people.** There is one of each age for the household. Moving **separately**, each person starts care, moves and starts nursing care at their own birthdays. Moving **together**, all three happen on the younger person's birthdays.

**Costs.**
- **Retirement home and nursing costs include care.** The screen and the results must say so. Care at home stops for a person who moves or dies.
- Nursing care replaces the retirement home cost for a person in the home from the nursing age.
- The second person increase applies only when both are in the same setting. One in the retirement home and one receiving care at home costs one full retirement home cost plus one full care at home cost.
- One person at the nursing rate and one at the retirement home rate: the nursing cost in full, plus the retirement home cost times its second person percentage.
- All care costs rise with prices plus the growth above inflation, from the model start.

**Outgoings table after a move.** The share of each line still spent, editable in the Home and care section:

| Line | One moved, one at home | Both moved (or the only survivor has) |
|---|---|---|
| Household bills | 100% | 0% |
| Food and drink | 60% | 0% |
| Car and travel | 100% | 0% |
| Holidays | 100% | 0% |
| Extras | 100% | 100% |

**Empty house:** from the move out until the sale, 50% of the household bills line is still spent (editable; owner). It then stops.

The survivor share (4.17) still applies after a death. Dated items continue unchanged. The table's defaults from age 80 become the same as for the 70s (£15,000, £5,000, £10,000, £5,000, £5,000), because they now end with the move and not with age. The Outgoings screen says that care, retirement home costs and the shares after a move are set in Assumptions, Home and care.

**Downsize.** Optional, at a set age or automatically when money is needed, as now (4.10), with the same moving costs.

**Lifetime mortgage.** Optional, open at a set age or automatically, as now. **The limit is fixed in cash when the mortgage is taken out:** the loan-to-value for the age then, times the house value then. It does not rise later. It is drawn only for shortfalls, and can be drawn while anyone still lives at home. With a downsize on, the mortgage cannot open before the downsize; a move that comes first cancels the downsize.

**Decisions for stage 22 (owner, 29 December 2026; built).**
- **Long shortfalls count as failure.** Any shortfall, whatever its cause, lasting more than a set number of consecutive months (default 3, set in Assumptions) counts as failure in sustainable spending, earliest retirement and the scenario tiles. This changes "a cash gap is allowed" in 4.15. The cash gap label stays.
- **Older settings files** with no downsize choice load with downsize **off** (stage 21 as built gives them the new default).

**Stage 21 decisions (owner, 28 December 2026).** Downsize and lifetime mortgage have separate triggers (at an age, or automatically). A shortfall before the planned move and sale is a cash gap. Care costs have their own table and CSV column. The months-of-outgoings cash reserve leaves care costs out.

**Stage 21 readings (owner, 30 December 2026).** Either person moving cancels a downsize that has not happened, and Results says so. Ages for downsize and mortgage are the younger living person's, and the joint loan-to-value table applies while two are living, even if one has moved. **Moving together:** if the younger person dies first, the survivor's own care, move and nursing ages apply to anything not yet started, at once if already reached (for example a younger person caring for an older one). The no-negative-equity guarantee applies to the net sale proceeds. **Mortgage limit (confirmed 30 December 2026):** it is fixed when the mortgage opens: at the set age even if nothing is borrowed, or at the first draw with the automatic trigger. **Accepted effect:** with the automatic trigger, extra savings can delay the first draw, which gives a higher limit, more borrowing and interest, and in a few cases a slightly worse result late in life. No change to the calculation.

**Sale.** The house is sold the set number of months after nobody lives in it, where at least one person has moved to the retirement home. The sale pays the selling costs, repays the mortgage with interest to the sale, and routes the rest as in 4.8 and 4.13. If both die at home there is no sale. A shortfall while waiting for the sale is a cash gap, not funds exhausted.

**Results.** A new collapsible section, "Home and care", closed by default: the timeline; care, retirement home and nursing costs; the mortgage balance; the sale breakdown (price, less costs, less mortgage, cash); and the most cash needed before the sale, with a warning if it cannot be met. Effects on existing items stay where they are.

**Graph.** New markers: downsize, first mortgage draw, care starts, each move, nursing care starts, house sale. A tick for **every year** on the x axis, labelled about every 5 years where it fits (more often on short spans).

**What-if (owner, 29 December 2026).** All what-if scenario assumptions are editable in one place, the existing **"What-if settings"** (4.15), which keeps its name. It moves to its own tab if stage 22 adds many settings (owner).
- **Move date:** one run with the plan 5 years earlier and one 5 years later. The shift applies to all the assumed dates: care at home, the move and nursing care (these three only, not the downsize, mortgage or retirement ages; owner).
- **Sale:** the base case sells 12 months after the house empties, at its projected value. The worst case sells after 36 months at 70% of that value (both figures are defaults). This is one run that applies both together, replacing the separate slower sale and lower price (owner). The empty-house bills continue until that sale.

**Stage 22 readings (confirmed by the owner, 29 December 2026).**
- The long-shortfall rule applies everywhere the run is judged: scenario tiles, sustainable spending, earliest retirement, the two new what-ifs, the scenario range, market fall, both asset tiles, survival odds and the headline sentence. The cash reserve tile still reports whether the reserve is breached, which a shortfall always does when a reserve is set.
- A run fails when a shortfall first exceeds the allowed months on or before the last projected death. The tile then reads "Short from" the month the shortfall began.
- **Most cash needed before the sale:** from the month nobody lives in the house to the month before the sale (or the model end if unsold), the highest running total of money taken from savings, pots and the mortgage, or left unpaid, less money saved back. The warning gives the amount left unpaid in that time.
- The allowed months and the on/off switches for the two new what-ifs are in "What-if settings", which stays on Assumptions (no new tab). The new what-ifs, like the others, are run for "Both alive" only.
- The downsize and lifetime mortgage settings are inside the "Home and care" section.
- On the graph the old "Equity release" marker is replaced by downsize, first mortgage draw and house sale.

**Also.**
- The sustainable spending search scales the outgoings table only, not care or retirement home costs.
- Loading an older settings file: a downsize or lifetime mortgage choice switches that option on; a full sale choice, the care and residential table lines and their survivor shares are ignored and listed.
- The age-triggered and automatic full sale are removed. With care and the move switched off, the house is not sold.

## 5. Default values and sources (researched 8 December 2026, partly rechecked 10 December 2026)

Every default is overridable. Items marked "judgement" are the researcher's synthesis, not a quoted figure. **The owner has accepted these defaults.** The app shows each on the screen that holds it (7.2). The values are held in `src/config/defaults.js` (statutory ones read from `src/config/rules.js`), see 3.2.

### 5.1 Market snapshot (for reference)
| Item | Value | Source |
|---|---|---|
| Bank Rate | **4.00%** (raised from 3.75% on 5 Nov 2026; next decision 17 Dec 2026) | Bank of England |
| CPI inflation | **3.6%** in the 12 months to Oct 2026 (CPIH 3.7%) | ONS |
| OBR central CPI forecast | about 3.1% in 2026, 3.4% to 3.5% in 2027, back to 2% around mid-2028 | OBR Economic and fiscal outlook, Oct 2026 |
| BoE view | CPI projected to reach about 5% in 2027 Q2 | BoE Monetary Policy Report, Nov 2026 |
| Average easy access savings rate | 2.54% (Nov 2026) | Moneyfacts |
| Average new savings rate | about 3.8% (Nov 2026) | Moneyfacts |
| Average one-year fixed | 4.28% (Sep 2026) | Moneyfacts |
| Nationwide house price growth | **0.0%** annual in Nov 2026 | Nationwide |
| Full new State Pension 2027/28 | £13,036.40 a year | GOV.UK Pension Tax Allowance explainer |

### 5.2 Model defaults (accepted by the owner)
| Variable | Default | Basis |
|---|---|---|
| Inflation (long-run) | **2.5%** | Judgement. The FRC and FCA projection frameworks use 2.5%. |
| Salary growth | **3.0%** | Judgement. Inflation plus 0.5 points. |
| Cash rate (taxable savings and cash ISA) | **3.5%** | Judgement. Between easy access (2.54%) and one-year fixed (4.28%). |
| Stocks-and-shares ISA growth | **5.0%** nominal, net of charges | Owner's choice (v0.17): same as pension investment growth. |
| Pension investment growth | **5.0%** nominal, net of charges | The FCA's maximum "intermediate" projection rate. |
| House price growth | **2.5%** | Judgement. Flat in real terms. |
| Lifetime mortgage rate | **7.0%** fixed | Equity Release Council average about 6.95% (2026); Which? about 7%. |
| Moving costs | **£5,000 + 1.5% of sale price + SDLT on a downsize purchase** | Owner's choice (v0.17). |
| Residential costs (an outgoings table line, 3.1a) | **£60,000 a year from age 80**, £0 before | Owner's choice (v0.17, made a table line in stage 6): a rough allowance for renting or residential care. |
| DB scheme normal pension age | **65** | Owner's choice (v0.17). |
| DB early-retirement reduction | **4% a year early** | Owner's choice (v0.17); typical schemes use 3% to 6%. |
| DB revaluation and increase caps | **None** | Owner's choice (v0.17). |
| Drawdown strategy | **Fill personal allowance** | Owner's choice (v0.17). |
| Cash reserve | **On at £50,000** (today's money); alternatives: off, or **6 months** of outgoings | Owner's choice (v0.20). |
| State Pension | £12,547.60 a year, rising with inflation | gov.uk, 2026/27 full new State Pension |
| Normal minimum pension age | 57 from 6 April 2028 | HMRC and gov.uk |
| Scenario band | Growth −2 / +1 points, inflation +1 / −0.5 points | Owner's choice (v0.17) |
| Market fall | −25% on DC pots and stocks-and-shares ISAs in each retirement month | Owner's choice (v0.17) |

### 5.3 Reference tables
**Annuity rates, per £100,000 of pot** (refreshed in stage 16 by owner decision: Hargreaves Lansdown published examples dated 10 December 2026, [read through a third-party site](https://www.pensionbible.co.uk/guides/annuity-rates-uk), so worth checking against a live quote). Interpolate linearly between ages (age in years and months). **Ages above 75 use the age-75 rate** (owner's choice, prudent). Ages below 55 do not arise (minimum pension age).

| Age | Single level | Single RPI | Joint 50% level | Joint 50% RPI (estimate) |
|---|---|---|---|---|
| 55 | £7,049 | £4,503 | £6,687 | £4,272 |
| 60 | £7,406 | £4,897 | £7,072 | £4,676 |
| 65 | £8,176 | £5,631 | £7,616 | £5,245 |
| 70 | £8,916 | £6,503 | £8,226 | £6,000 |
| 75 | £10,208 | £7,763 | £9,143 | £6,953 |

Single level has no guarantee; single RPI has a 5-year guarantee; joint has no guarantee and assumes a partner three years younger (used whatever the real age gap). **No joint RPI rate is published: it is estimated** as single RPI × joint level ÷ single level. The inflation-linked option escalates with the model's price index, although the quotes are RPI-based. This approximation is accepted.

**Lifetime mortgage maximum loan-to-value by age** (Legal & General interest roll-up product summary, issue 26/08/2026; verified in stage 0). Minimum age 55. **Single table with the spouse switched off; joint table with the spouse switched on** (owner's decision, stage 0). For a joint loan the **younger person's age** is used (L&G: "enter the age of the youngest applicant"). The single and joint labels are read from the layout of the sheet (the joint table is the lower one). Ages above the last row use the last row.

| Age | Single | Joint | Age | Single | Joint | Age | Single | Joint |
|---|---|---|---|---|---|---|---|---|
| 55 | 21% | 18% | 66 | 31% | 26% | 77 | 45% | 40% |
| 56 | 21% | 19% | 67 | 31% | 26% | 78 | 48% | 42% |
| 57 | 22% | 19% | 68 | 35% | 28% | 79 | 50% | 42% |
| 58 | 22% | 19% | 69 | 35% | 28% | 80 | 50% | 45% |
| 59 | 25% | 20% | 70 | 37% | 30% | 81 | 52% | 45% |
| 60 | 26% | 20% | 71 | 37% | 30% | 82 | 52% | 48% |
| 61 | 26% | 21% | 72 | 40% | 31% | 83 | 53% | 50% |
| 62 | 28% | 21% | 73 | 40% | 35% | 84 | 53% | 50% |
| 63 | 28% | 22% | 74 | 42% | 35% | 85 | 53% | 52% |
| 64 | 30% | 22% | 75 | 42% | 37% | 86+ | 53% | 53% |
| 65 | 30% | 25% | 76 | 45% | 37% | | | |

**Other tables (added in stage 0, in `src/config/`):**
- **Stamp Duty Land Tax** residential bands (England, from 1 April 2025, unchanged at Budget 2026): 0% to £125,000, 2% to £250,000, 5% to £925,000, 10% to £1.5 million, 12% above. England's bands are used for Wales and Northern Ireland in v1 (owner, stage 6). The bands are flat to 2030/31, then rise with the price index (4.14).
- **State Pension age** bands, including the fixed dates for those born 6 April 1977 to 5 April 1978 (4.9).
- **Monthly NI thresholds** (in the tax rules, 5.4).
- **ONS life tables:** the source is now the **ONS 2024-based past and projected cohort life tables (UK, 1981 to 2074)**, cohort qx by sex, year of birth and single year of age. **Loaded in `src/config/lifeTables.js`**; the owner will attach the workbook before stage 10.

### 5.4 Tax parameters (2026/27 and announced changes, England/Wales/NI; verified 10 December 2026)
These apply to **each person** and are held by tax year.

| Parameter | Value | Note |
|---|---|---|
| Personal allowance | £12,570 | Frozen to 5 April 2031, then indexed |
| Basic-rate limit | £37,700 | Higher-rate threshold £50,270, frozen to 5 April 2031 |
| Rates | 20% / 40% / 45% | 45% above £125,140; allowance tapers from £100,000 |
| Savings income rates | 20% / 40% / 45% in 2026/27; **24% / 44% / 49% from 2027/28** | Announced at Budget 2026 (owner's choice). Enacted 22/42/47% kept as a note |
| Personal savings allowance | £1,000 basic rate, £500 higher rate, £0 additional rate | Unchanged |
| Starting rate for savings | £5,000 at 0% | Reduced £1 for £1 by non-savings income above the personal allowance; frozen to 5 April 2031, then indexed |
| Order of the personal allowance | From 2027/28, set against non-savings income first | |
| Indexing after 2030/31 | Every tax, savings and NI threshold, and the SDLT bands, rise with the price index | Owner, 13 December 2026 (4.14). The ISA, lump sum and annual allowances and the £2,000 salary sacrifice limit stay fixed |
| Pension Tax Allowance | Not modelled | Owner's decision, stage 0 (2027/28 to 2029/30 only, worth at most about £94) |
| Employee NI | 8% between the primary threshold and upper earnings limit, 2% above; worked out monthly | Monthly primary threshold £1,048, upper earnings limit £4,189 (2026/27, unchanged 2027/28, indexed after 2030/31); none from State Pension age |
| Salary sacrifice NI | First £2,000 a year NI-free from 6 April 2029; NI on the excess | GOV.UK, salary sacrifice reform (fixed in cash terms). Applies to a sacrificed bonus |
| Lump sum allowance | £268,275 | Fixed in cash terms |
| Pension annual allowance | £60,000 | Taper not modelled; warning only |
| Annual ISA allowance | £20,000 | Flat; frozen to April 2031 |
| Cash ISA limit | £20,000 at all ages | Budget 2026 reversed the planned £12,000 limit for under-65s |
| Normal minimum pension age | 55, rising to 57 on 6 April 2028 | |
| Full new State Pension 2027/28 | £250.70 a week (£13,036.40 a year) | Reference only; the model uprates with the price index (4.9) |

---

## 6. Design intentions

The concrete layout (modules, data shapes, monthly phases and extension points) is in `UK-Retirement-Model-Architecture.md`. This section states the intentions it implements.

- **One or two people.** People are held as a list. v1 supports one or two, with the spouse switch (3.1b). Each pot and each income stream carries an **owner**.
- **Engine separate from interface.** Pure functions with no screen code, written as ES modules usable in Node tests and the browser. The tax functions take one person's income and return that person's tax.
- **Rules as data, versioned by tax year (v0.17).** Tax tables, allowances, the annuity, LTV, SDLT and life tables live in a config object, each with a source and "as of" date. Tax and statutory rules are keyed by tax year (for example `rules.byTaxYear["2027-28"]`), with a stated rule for later years (for example "frozen to 2030-31, then indexed with the price index"). Dated changes (savings rates from 2027, salary sacrifice NI from 2029, the freeze ending in 2031) are data, not `if` statements in the logic.
- **Defaults as data (v0.19).** Every input default value lives in `src/config/defaults.js` (value, source, as-of date and default version id for each), reached through `config/config.js`. The schema holds only the field rules and merges the defaults in. The statutory defaults (ISA allowance, cash ISA limit, lump sum allowance, annual allowance, State Pension) are read from the 2026/27 values in `rules.js`, not copied. Changing a default means updating its default version id. The engine never reads defaults: it receives resolved inputs.
- **Rates as series (v0.17).** Inflation, every growth rate, salary growth and the lifetime mortgage rate reach the engine as a series by month (constant by default). Scenarios, the market fall, a near-term inflation path and later Monte Carlo all use this, with no engine change.
- **Integer month clock (v0.17).** Inside the engine, time is a whole-number month index (year × 12 + month − 1). Dates of birth are held as year, month and day; ages, State Pension age, tax years and April and March events are integer arithmetic. No JavaScript `Date` objects in the engine (they cause time-zone and off-by-one-month errors).
- **Posting ledger (v0.17).** Each month's money movements are recorded as postings (from account, to account, amount, type, owner). Balances, the reconciliation invariant, the annual table, the monthly CSV and per-person views are all derived from postings. A **summary mode** keeps only running totals, for the what-if runs.
- **One input schema (v0.17).** Inputs are defined once (field, type, range, default, scope, source, "as of" date, default version id). The input forms, validation, the Assumptions panel, the save file and the migrations are all derived from it. "Newer default available" compares default version ids.
- **Gross-up solver (v0.17).** Net cash from a gross DC withdrawal always rises with the gross amount (marginal rates are below 100%), so the gross-up uses **bisection**: tolerance 1p, at most 40 iterations, for one person or the household total.
- **Pluggable strategy.** The drawdown strategy (4.5a), the funding order and the sharing rules in 4.13 sit behind strategy hooks.
- **Room for a death event.** The monthly step has a place for per-person events, every pot and income has an owner, and the horizon comes from a function that can later read per-person end ages, so 11a does not need a rewrite.

---

## 7. Technical specification

### 7.1 Format
A single self-contained HTML page (vanilla JavaScript, modules inlined by `build.js`), published to GitHub Pages (see Publishing below). Charts via hand-built SVG or a CDN library (cdnjs or jsdelivr). All calculation runs in the browser, and nothing is sent anywhere.

**Publishing (owner, 21 December 2026):** the app is published to both `dist/index.html` on `main` and GitHub Pages (https://sgtbilko.github.io/UK-Pension-Modeller/). `.github/workflows/pages.yml` runs on every push to `main`: it runs the tests, builds from `src/` and deploys only if they pass.

### 7.2 Layout
- **Screens (owner, 20 December 2026; built in stage 15):** the side inputs panel is replaced by **six full-width screens**, chosen from a **tab bar under the header**, in this order: **About you, Income, Outgoings, Savings, Assumptions, Results**. The page opens on **About you**. There is no side panel, no collapsed rail and no results strip on the input screens: to see the effect of a change the user opens Results (owner, 20 December 2026). **All fields are shown open** (no collapsible cards). **Every edit re-runs the model**, so there is no Run button.
- **Which screen holds which field (owner, 20 December 2026).** Each field is on exactly one screen:

| Screen | Fields |
|---|---|
| **About you** | The **Include spouse** switch (household). Per person: date of birth, sex. |
| **Income** | Three sections. **Work and contributions**, per person: salary, employee and employer pension contributions, annual bonus, share of the bonus sent to pension, death-in-service multiple (with a spouse). **Pensions** (those already held), per person: State Pension amount, the DB pension (amount, scheme normal pension age, start age, early-retirement reduction, revaluation cap, increase cap, survivor % with a spouse) and the DC pension pot. **This tax year so far** (optional), per person: taxable income and income tax paid. |
| **Outgoings** | The age-band table (with a survivor share column when there is a spouse) and the dated spending items, unchanged (3.1a, 3.1c). |
| **Savings** | Two sections. **Savings**, per person: taxable savings, cash ISA, stocks-and-shares ISA, ISA allowance used this tax year. **Other assets**, household: house value and other assets (inheritance tax only). |
| **Assumptions** | Seven sections in this order: **Retirement model** (per person: retirement age, DC income method, take the lump sum, annuity type, single or joint life, minimum pension age; household: drawdown strategy, model start month, end age); **Cash reserve**; **Care and moving** (4.20: care and move ages, together or separately, care costs, outgoings still spent after a move); **House** (downsize, lifetime mortgage, months to the sale, bills while the house is empty, moving costs); **Death and inheritance** (projected age at death, previous marriage, children inherit, gifts); **What-ifs**; **Rates and allowances** (the seven rates and the four statutory allowances per person). |
| **Results** | The headline, chart, tiles, notes, scenarios and year-by-year table, as in 7.2a. |

- **Section lists (owner, 29 and 30 December 2026; built in stages 23 and 24).** **Income**, **Outgoings**, **Savings** and **Assumptions** each have a list of their sections down the left and show **one section at a time**, starting on the first; a section holding an invalid or missing value is marked. On a narrow screen (860px or less) the list is a drop-down. About you and Results have none.
- **Spouse layout (owner, 20 December 2026):** on About you, Income, Savings and the per-person parts of Assumptions, You and Spouse are shown **side by side** in two columns (one row per field). The Spouse column is shown only while the switch is on, and its values are kept when it is off. Household fields have a single column.
- **Warnings:** shown beside the relevant input and on Results, never blocking, naming the person where relevant. Examples: contributions above the annual allowance, a DB start age before the normal pension age (reduction applies), the salary sacrifice treatment and the 2029 NI limit, the older person's age at the end date above 105 (owner-confirmed).
- **Display switch:** one control at the right of the **tab bar**, shown only on Results (default today's money) (owner, 23 December 2026). Input labels say **today's money** where an amount rises over time.
- **Results screen:** scenario tiles, chart, tiles and sections, then table, all as **household totals**.
- **Assumptions screen:** the sections in the table above. The rates and the allowances keep the stage 12 rows (value, source or basis, as-of date, a Default or Overridden badge and a reset control, one value for each person where per person). The other fields keep the field controls they had in the inputs panel (a box showing the default as its placeholder, the hint, warnings beside the field, and the "Newer default available" badge), grouped under their section heading.
- **Header controls:** **Load settings**, **Save settings**, **Load example** and **Reset** (the last two moved from the panel, owner, 20 December 2026). On a narrow window the tab bar sits on its own row and scrolls sideways if the tabs do not fit, and the header controls wrap onto further rows (owner, 20 December 2026). Do not rely on browser storage (7.6).

### 7.2a Screens (household mockups of stage 8, approved 18 December 2026; widened since)
The household mockups at https://claude.ai/artifact/JFRLXu4CkXkTujeMMPPqi7 (stage 8, 17 December 2026) are the visual reference, replacing the single-person mockups at https://claude.ai/artifact/DuSnvV9aULV2Yj1wmvzS5M, which stay as the earlier approved version. Numbers in them are illustrative. Look: calm neutral ground, teal accent, Inter type, red reserved for funds exhausted, amber for warnings and the cash gap, blue for notices. They predate many later changes; where they differ, the notes below are the current design. **Stage 15 (owner, 20 December 2026) replaces the side panel and cards shown in those mockups with the screens in 7.2;** the look (colours, type, tiles, banners) is unchanged, and no new mockup is made (owner, 20 December 2026).
1. **Results screen (main).**
   - Header: app name, **Load settings**, **Save settings**, **Load example** and **Reset**; the **tab bar** of 7.2 under it, with the display switch. A short disclaimer (section 1) closes every screen.
   - **No input panel.** The Results screen is full width.
   - **Income gap warning** (4.1a), when it applies, above the scenario tiles.
   - **Scenario tiles** above the graph: **Both alive**, **You die first**, **Spouse dies first** (a single person has one, which is not a button). Each always shows its own run; selecting one sets the run shown in the graph and everything below it. Each says what it assumes ("Results assume both alive", "Results assume you die first at age …", with both ages and dates of death in the death views), then each living person's age in years and months when the funds run out or at the model end (when funds last and the last projected death comes before the model end, at that death), and a cash gap warning when there is one.
   - **Tile colour:** the model runs to the end date, but a tile is **green** whenever funds last to the **last projected death** (the later of the two in Both alive, the survivor's in a death view: entered age, else ONS life expectancy, as in 4.18; the model end date if there is none), and **red** when they do not. A "Would run out … if living longer" line on a green tile is in **red** text.
   - **Graph:** as in 7.3. Stacked areas (taxable savings, cash ISAs, stocks-and-shares ISAs, DC pots, house equity, as household totals), vertical markers per person (retirement, DC access, DB start, State Pension start, projected death) labelled You or Spouse, downsize, first mortgage draw, care, moves, nursing care and house sale (4.20), cash gap (amber), reserve breached (**orange**, with a diamond marker) and funds exhausted (red), with shortfall months shaded. Optional scenario range. An Assets / Income and outgoings tab. Markers labelled on the graph are not repeated in the colour key, except on screens 720 px and narrower; their dates are also in the graph's text description and hover title.
   - **Tiles under the graph**, for the run being viewed: **Total assets at retirement** (with two people, when the last working person retires), **Annual outgoings now**, **Cash reserve**, **Total assets at last death** (naming You or Spouse, whoever dies last; the note gives the inheritance tax and the amount left).
     - The two asset tiles are red when the funds run out by the last projected death (the note then starts by saying when), otherwise green. Both say what the house is worth in the total, and the last-death tile names any lifetime mortgage taken off.
     - **Annual outgoings now** is the first month's outgoings table x 12 (one-offs, see 4.19 item 2). Its colour is checked over the first 12 months, stopping at the first retirement. Income after tax is all income (salary, bonus, DB, State Pension, annuity and taxable savings interest) less tax, NI and employee pension contributions (owner, 27 December 2026). Regular spending is the outgoings table and annual dated items. **Red** when pay and savings cannot cover spending (the note gives the amount short) or regular spending is more than income after tax; **amber** when regular spending is within income but one-offs take the total above it; otherwise **green**. The check compares totals over the period, not month by month.
     - **Cash reserve** is green "Not breached", red "Breached", or a plain "Off". It is judged at the last projected death; a later breach is noted on the green tile.
     - A tile with no figure is not coloured.
   - **Notes:** other warnings.
   - **Scenarios:** the **earliest retirement** (You, Spouse) and **sustainable spending** tiles, always shown (judged at the last projected death, 4.15), then a collapsible **Scenario detail**: "When the money runs out" (4.19 item 1), scenario range, market fall, the care-date and late-sale what-ifs (4.20), survival odds, total unfunded shortfall.
   - **Home and care** (4.20), collapsible.
   - **Inheritance tax** (4.18), collapsible.
   - **Year by year**, collapsible. **Table (owner, 27 December 2026):** age, tax year, salary, bonus, DB, State Pension, annuity, DC planned, home sale (net of moving costs), pension contributions (employee), income tax (one column per person), NI, outgoings, dated items, surplus / shortfall, DC for shortfall, savings drawn, ISA top-up, unfunded shortfall, the four pot balances, lifetime mortgage and house. Surplus / shortfall equals salary through home sale, less contributions through dated items. Household totals except income tax, scrolling sideways, shortfalls in red, buttons for the annual and monthly CSV. With two people the age column shows both ages (for example 56/52).
   - **All collapsible sections are closed by default** and keep their state when results update.
2. **About you, Income and Savings screens (stage 15):** the fields in the table in 7.2, all open, with You and Spouse side by side when the spouse switch is on, and warnings beside the relevant fields naming the person (contributions above the annual allowance, the salary sacrifice treatment and the 2029 NI limit, a DB start age before the normal pension age, and the errors of 3.0a). The DB group shows the reduction for an early start and the optional caps. The required fields (date of birth and sex on About you, ISA used this tax year on Savings, model start month on Assumptions) are marked required; Results lists what is missing, and each tab that holds a missing required field carries a mark (owner, 20 December 2026).
3. **Outgoings screen** (a tab; owner, stage 11): the age-band table (decades to 69, then five-year bands, then 100+; seven lines including Residential costs) showing **only relevant columns**, with a Total row, a monthly equivalent row, a Reset table button and a Copy button on each column, then the **dated spending items list** (add, edit, delete). A short explanation below: the column follows the younger person's age, a full sale changes nothing in the table, and dated items are added on top.
4. **Assumptions screen (stage 12, owner, 19 December 2026; widened in stage 15, owner, 20 December 2026):** the fifth tab, in the sections listed in 7.2. The **Rates** section is a table of the seven rates (inflation, salary growth, cash, stocks and shares ISA, pension, house, lifetime mortgage) and **Allowances and ages** a table of the four statutory allowances (the minimum pension age sits beneath it as a field, with You and Spouse columns), with You and Spouse columns, the Spouse column only while the spouse switch is on (spouse values are kept when it is off). Under each rate except inflation, the Rates table shows the figure **after inflation**, (1 + rate) / (1 + inflation) − 1, to one decimal place and before any tax (owner, 22 December 2026). Each cell has the value, a status badge (Default or Overridden) and a Reset button; each row has source or basis and as-of date from the schema. **A value the user has set counts as Overridden even when equal to the default, until Reset**; clearing the box also restores the default. The other sections hold the fields placed there in 7.2, each once (nothing is repeated on another screen). "Newer default available" and "Update all" were built with save and load (stage 13, 7.6). After a file is loaded, an amber banner says the saved values were kept and how many newer defaults exist, then summary counts (loaded, migrated, defaulted, ignored). The assumptions table has editable values, source or basis, a status badge (Default, Overridden, Newer default available) and a per-row button. "Update all to current defaults" opens a preview with a before and after headline and applies only on confirmation.
5. **Results screen:** last in the order, as described in item 1.


### 7.3 Chart
- Annual points (year-end balances), household totals. Stacked areas for assets as in 7.2a.
- A second view for net income against outgoings. Net income (owner, 27 December 2026) is all income including taxable savings interest, plus DC and savings draws, less income tax, NI and employee contributions. **Interest is never counted twice:** it is counted when earned, and draws from savings and ISAs are counted less any interest not yet drawn (interest is taken to be drawn first).
- Vertical markers as in 7.2a.
- **Values on the lines (owner, 26 December 2026, v1.21).** A mouse or pen near a line shows a dot at the nearest point and a box with the line's name, the tax year (as 2030/31) and the value in the current display basis. On the Assets graph each line is the top of a band and the value is that band's own; a band worth nothing that year has no line. The scenario range's optimistic and pessimistic lines give their totals when shown. With the graph focused, left and right move between tax years, up and down between lines, Home and End go to the first and last year, and Escape closes the box. Touch is not used.
- The shortfall must be impossible to miss: a colour change, a labelled marker, and a plain statement on the scenario tiles ("Exhausted Apr 2093", or "Funds last").
- The global display switch drives every value shown.

### 7.4 Table and exports
Year-by-year rows (rolled up from the ledger, household totals) with the columns in 7.2a. CSV export for the annual table, and a **monthly CSV** with full detail: outgoings by category, dated items, **each person's** income, planned and shortfall DC withdrawals, tax, NI, contributions and pot balances (taxable, cash ISA, stocks-and-shares ISA, DC), the lifetime mortgage balance and the unfunded shortfall, alongside the household totals. The on-screen table and annual CSV show household totals, with income tax split by person.

**CSV files (owner decisions, 20 December 2026; built in stage 14).** Both files are made in the browser when the button is pressed, in the display basis showing at that moment (so the display switch changes every number in them), and are named `uk-retirement-model-annual-todays-money-YYYY-MM-DD.csv` (or `-actual-values-`, and `monthly` for the monthly file). Each begins with a header row; fields containing commas or quotes are quoted; text starting with `=`, `+`, `-` or `@` is prefixed with an apostrophe so a spreadsheet cannot run it as a formula; the download carries a UTF-8 byte order mark so spreadsheets read names correctly.
- **Annual CSV:** the same columns and labels as the on-screen table (7.2a), one row per tax year, whole pounds, the age column showing both ages for a couple (for example 56/52).
- **Monthly CSV, wide:** one row per month. Columns in order: month (YYYY-MM), tax year, price index, each person's age in years and in months; household outgoings by category (the seven lines of the outgoings table) and their total; one column per dated item and their total; surplus routed to savings, property sale proceeds, moving costs, lifetime mortgage drawn and interest, unfunded shortfall, lifetime mortgage balance owed, house value, house and mortgage growth; then **household totals of the per-person measures**, then the same measures for **You** and for **Spouse** (only You for one person). The per-person measures are: salary, bonus, DB pension, State Pension, annuity, savings interest, DC planned withdrawal, DC shortfall withdrawal, DC tax-free lump sum, taxable savings drawn, cash ISA drawn, stocks-and-shares ISA drawn, ISA top-up, income tax (including the March true-up), NI, employee, employer and salary sacrifice contributions, growth, and the balances of taxable savings, cash ISA, stocks-and-shares ISA and DC pot.
- **Precision:** the monthly file is to the penny; the annual file is whole pounds. Each person's figure is rounded to the penny first, and the household column is the sum of those rounded figures, so per-person columns add up to the household column exactly (and to the engine's totals within 1p per person). Outgoings and dated item totals are likewise the sums of the rounded columns beside them.

### 7.4a Accessibility (built in stage 14, owner decision 20 December 2026)
The page is checked against **WCAG 2.2 level AA**, by automated tests in `test/stage14.test.js` (colour contrast computed from the style sheet's colours, structure checked in jsdom). What is built: a skip link to the results; one `main`, one header and a labelled screen tab bar (the tab pattern, one tab stop and arrow keys, is added and re-checked in stage 15); one `h1` and no skipped heading levels; every control has an accessible name; unique ids and no dangling references; scrollable tables sit in named, keyboard-reachable regions with column scopes; the chart tabs follow the ARIA tabs pattern (one tab stop, arrow keys, Home and End, a labelled tab panel) and keyboard focus is put back on the same control when the results redraw; the headline is announced once per change in a polite status region; every state shown in colour also has words or a sign (banner and notes text, the chart key, shortfall columns with their heading and a tinted row); text contrast is at least 4.5:1 and input borders, focus rings, switch and state outlines at least 3:1 (the focus ring is white inside the dark header); small controls are at least 24 by 24 px; the stacked chart layers are outlined in dark ink because the pale layers alone are under 3:1; motion is reduced when the user asks; the page language is set. **Not tested here:** a real screen reader, browser zoom and reflow at 400%, and touch targets on a phone; these are for the owner to try.

### 7.5 Monthly calculation order (revised in v0.17)
1. **Set the month:** tax year, each person's age, the outgoings column (younger person), the price and earnings index values, and which rules apply (tax year rules). In the April month: start the new tax year, reset each person's ISA allowances, and step up salary, contributions, the bonus, DB in payment, State Pension and inflation-linked annuities (4.14).
2. **Events due this month,** for each person: retirement, DC access (lump sum, annuity purchase), DB start, State Pension start, NI stopping; then any equity release trigger (open the facility, or downsize or sell with moving costs; a sale changes no outgoings). Route any cash as in 4.13 rule 4.
3. **Income** for each person: salary and bonus (April) while working, DB, State Pension, annuity, and taxable interest on taxable savings.
4. **Planned DC withdrawals** (4.5a) for each eligible person.
5. **Tax and NI** for each person: PAYE-style cumulative income tax (4.2, including the stub-year rule), monthly NI.
6. **Household net cash** = income − tax − NI − employee contributions − outgoings (the table) − dated items. **Surplus:** route as in 4.13 rule 4. **Shortfall:** fund in the order of 4.13 rule 5, solving the DC gross-up by bisection and recomputing tax; anything unmet goes to the unfunded shortfall account; set the cash gap and funds exhausted markers when first met. With the cash reserve on, fund in the order of 4.16 and test the reserve after the month's funding and routing.
7. **Growth:** grow each pot at its monthly rate (in the market-fall run, apply the fall to each person's DC pot and stocks-and-shares ISA in their retirement month), grow the house, roll up lifetime mortgage interest.
8. **March month:** true up each person's tax to the exact annual liability (a payment is funded like a shortfall; a refund is a surplus), then run each person's ISA top-up (4.8).
9. **Record** the month's postings (or running totals in summary mode).

### 7.6 Saving and loading settings
The app must let the user **save all settings to a locally held file and load them back later**, including into later versions of the modeller wherever possible.

**Saving**
- A **Save settings** button writes one JSON file that the user downloads and keeps. Nothing is sent anywhere.
- The file contains every input (3.0 to 3.1c, for each person and the household, including every outgoings table cell, every dated item and the Include spouse switch), every variable and assumption (3.2 and 5.2), the what-if settings, and the display setting. For each assumption it records the value, **whether the user overrode it**, and the default version id. **Spouse values are saved even when the switch is off.**
- **Which fields are "assumptions" (owner, 19 December 2026): every optional field that has a default**, that is every field except the required ones (start month, and each person's date of birth, sex and ISA used this year). That takes in the rates and allowances, the DB, State Pension and retirement choices, the reserve, equity release and what-if settings, the Include spouse switch and every outgoings table cell. Each is saved under its key (for example `household.rates.inflation`, `you.allowances.isa`, `household.outgoingsTable.70-74.bills`) as `{ value, overridden, dv }`. The required fields are saved as they are, and the dated spending items are saved in full as the user's own entries (their optional "inflation-linked" field has no default version tracking). The display basis is saved as the display setting.
- **File layout (format version 1):** `format` ("uk-retirement-model-settings"), `formatVersion`, `app`, `specVersion`, `savedAt` (ISO date and time), `defaultsAsOf`, `display`, `household`, `people` (You and Spouse), `values`. The file name is `uk-retirement-model-settings-YYYY-MM-DD.json`.
- It also records metadata: the file format version, the app and spec version, the date saved, and the "as of" date of the defaults in use.
- Pretty-printed JSON with stable, self-describing field names.
- The file holds personal financial details, including dates of birth. The app shows a short note saying so when saving. Results are not saved; they are recalculated on load.

**Loading, and compatibility with later versions**
- A **Load settings** button opens a file picker and reads the file in the browser.
- Every file carries a **format version**. Each app version includes migration functions that upgrade older formats step by step. **Format 1 is the first format (owner, 19 December 2026): no file was ever released before spouse support (v0.15), so there is no version 0 migration and the migration table is empty.** The mechanism (one step at a time, a note for each change, an error if a step is missing, a newer format loaded with a warning) is built and tested with a constructed older file. A later format that changes a field adds its migration to the table.
- Fields are only ever added. A renamed field is handled by a migration. A field name is never reused with a different meaning. Fields that no longer exist are ignored on load.
- **Missing fields** take the current default and are listed after loading.
- **Unknown fields** (from a newer version) are ignored and reported, not treated as an error.
- **Invalid values** are rejected one by one with a message, and the rest still loads. A corrupt or non-JSON file gives a clear error and changes nothing.
- After every load, the app shows a summary of what was loaded, migrated, defaulted and ignored. Loading never silently changes the user's numbers.
- A saved **model start date** in the past is **changed to the first of next month**, and the load notice gives the old and new months and asks the user to check the balances, which were entered as at the old date (owner, 25 December 2026, 4.19). **In the past means earlier than the current calendar month** by the browser's date; the current month or later is kept.
- **Saved values are kept.** Assumptions load exactly as saved. A saved value whose entry is not overridden and has the current default version id is not used if it differs from the current default: the current default applies, and the entry is listed as ignored. A value that is not overridden and has an older default version id is **kept as saved** and badged "Newer default available" until updated; saving again keeps its older version id, so the update stays available. Editing or resetting such a value takes it out of that state.
- **Rejected values** are listed with the reason, and the field takes its default (a required field is left blank). A missing start month takes the page's default start (the first of next month). A dated item with a missing or repeated id is given a new id and listed as defaulted.
- **The app makes this clear:** a banner states that the saved values were kept and how many newer defaults are available, linking to the Assumptions screen.
- **Highlight the affected inputs:** every assumption that was **not overridden** and whose saved default version differs from the current one is badged "Newer default available", with the saved value, the newer default, its source and "as of" date, and a per-item button. **Where it shows (owner, 19 December 2026, every optional field):** a badge beside the field on the screen where it sits (on its row of the Assumptions table for a rate or allowance); an amber outline on an outgoings cell, with a note under the table; and a box at the top of the Assumptions screen listing every such field from any screen, with a per-item button and Update all.
- **Update all:** shows a preview table of every change, applies only on confirmation, and never touches overridden assumptions.
- Applying a newer default shows the headline before and after (a note under the header, with Dismiss); the user can undo by reloading the file. Update all shows its preview (the table of changes and the headline now and after updating) first and applies only on confirmation; Cancel changes nothing.
- The summary after a load shows counts of loaded, migrated, defaulted, ignored and rejected fields (and any required fields missing from the file), with the lists behind them.
- Build rule: keep a sample settings file from every released format version as a test fixture.

---

## 8. Decision log (what the owner chose)

| Topic | Decision |
|---|---|
| Tax | Full UK modelling. England/Wales/NI. Announced freeze, then indexed. Employee NI and the higher rates, including the higher savings rates. |
| Thresholds after 2030/31 (stage 3, 13 Dec) | After 5 April 2031 every tax, savings and NI threshold (personal allowance, basic-rate band, additional-rate and taper thresholds, starting rate band, personal savings allowances, NI thresholds) rises with the price index. The ISA, lump sum and annual allowances and the £2,000 salary sacrifice limit stay fixed in cash terms. |
| Savings tax (stage 0) | The rates announced at Budget 2026: 24/44/49% from 2027/28 (enacted 22/42/47% kept as a note). Personal savings allowance and £5,000 starting rate unchanged; from 2027/28 the personal allowance is set against non-savings income first. |
| Pension Tax Allowance (stage 0) | Not modelled. |
| Working years | Salary inputs. |
| Format | Interactive single-page web app. |
| Age input | Date of birth. Modelling starts at the beginning of next month, user editable. |
| Missing day in a month (stage 1) | A birthday or date whose day does not exist in the month is the 1st of the next month (29 February is 1 March in non-leap years, 31 September is 1 October). For a few birth dates (the 31st, in the 1960 to 1961 State Pension age phase-in) this puts State Pension age one month later than the month containing the legal date. |
| Required inputs and choice defaults (stage 1) | Sex is in the schema, per person, required. Date of birth and ISA used this tax year are required; every other £ position input defaults to £0. Choice defaults: drawdown, lump sum not taken, level annuity, lifetime mortgage, automatic trigger, trigger age 75, downsize 60%. |
| Defaults as data (spec fix chat, 12 Dec) | All input default values in `src/config/defaults.js` (value, source, as-of date, default version id), editable without changing code. The ISA allowance, cash ISA limit, lump sum allowance, annual allowance and State Pension amount are read from the 2026/27 rules, not copied. The engine never reads defaults. Changing a default means updating its default version id. |
| Time step | Monthly engine. |
| Display granularity | Annual chart and table, monthly detail in a CSV. |
| Monthly conventions | April annual steps, events from the first of the month, today's money at the start date, no double counting of earlier months. |
| Display | One global setting: today's money or actual values. Default today's money. |
| Drawdown order and strategy (v0.17) | Default **Fill personal allowance** from DC each tax year after DC access, per person; spare cash routed as surplus. Shortfall order: taxable savings, cash ISA, stocks-and-shares ISA, DC, lifetime mortgage facility. |
| Allowance fill mechanics (stages 4 and 5) | Recalculated every month: (personal allowance − income already counted − pension income still to come) ÷ months left. Savings interest does not reduce it. A first part-year without "so far" figures uses a pro-rata share of the allowance. A DB or State Pension starting later in the tax year is allowed for in advance. |
| Tax-free cash already taken (stage 4; **removed in stage 15**) | Was a per-person yes or no input. Removed when the app became a pre-retirement planner (3.0a); the lump sum is always mandatory with an annuity and every drawdown withdrawal follows the 25% rule of 4.6. |
| Unfunded shortfall (v0.17) | Unmet spending treated as not spent and totalled. Two markers: cash gap (money still locked) and funds exhausted. |
| Cash reserve (v0.20) | Optional household setting with three choices: fixed amount (the default, £50,000 in today's money), off, or months of outgoings (default 6; the outgoings table plus annual dated items, **one-off dated items left out**, owner 13 Dec). Counts the household's taxable savings and cash ISAs. Used after stocks-and-shares ISAs and DC and before the lifetime mortgage facility. A breach is flagged from the first month cash is below the reserve, including at the start. Built in stage 2. |
| In-year tax (v0.17) | PAYE-style cumulative with pro-rated bands, March true-up to the exact annual liability. |
| First tax year (changed 27 December 2026) | Optional per-person taxable income and tax paid so far this tax year; otherwise earlier pay is estimated from the entered salary less the employee contribution (4.2). |
| NI (v0.17) | Monthly per pay period; none from State Pension age. |
| Salary sacrifice (v0.17) | From 6 April 2029 only the first £2,000 a year is NI-free. |
| DB pension (v0.17) | Stated at the scheme normal pension age (default 65), in today's money. Start age defaults to it, not below the minimum pension age. 4% a year early-retirement reduction. Full inflation revaluation and increases, with optional caps (default none). Pays whether or not working. **Already in payment (stage 5; removed in stage 15):** the start age must now be reached after the model start (3.0a). |
| State Pension | Default £12,547.60, inflation-only uprating (confirmed again in v0.17 as prudent). Age from date of birth. Prompt for the gov.uk forecast. |
| ISAs (v0.17, updated stage 0) | Separate cash ISA and stocks-and-shares ISA per person. Shares ISA growth 5.0%. Cash ISA limit £20,000 at all ages (Budget 2026 reversed the £12,000 cut). Money in: cash ISA first, then shares ISA, then taxable (kept in stage 0). Drawing: cash ISA before shares ISA. |
| ISA allowance | Total £20,000 flat in cash terms. |
| ISA top-up timing | Yearly, in March, after outgoings. |
| Annuity | Level or inflation-linked, bought with the pot after the mandatory lump sum. Joint life by default for a couple, single life otherwise (4.17). Rates above 75 held at the age-75 rate, and a minimum pension age set below 55 uses the age-55 rate (owner, 27 December 2026) (v0.17). |
| Equity release (v0.17) | Lifetime mortgage as a drawdown facility used only for shortfalls, up to the max LTV for the younger person's age. Downsize (%) or full sale. Age-set or automatic trigger. No release of any kind before the younger person is 55. |
| Lifetime mortgage LTV (stage 0) | L&G table of 26/08/2026: the single table with the spouse off, the joint table with the spouse on, by the younger person's age. |
| Full sale (v0.17, changed in stage 6) | A full sale changes no outgoings. The separate residential costs setting is scrapped: **Residential costs** is a line in the outgoings table, counted by age band like the others, default £60,000 a year from age 80 (care home = residential plus care costs). Dated items continue. |
| Moving costs (v0.17) | £5,000 fixed (today's money) + 1.5% of sale price + SDLT on a downsize purchase. None for a lifetime mortgage. |
| Stamp Duty (stage 6) | England's standard home-mover rates, also for Wales and Northern Ireland, with no surcharges or reliefs. Bands flat to 2030/31, then rise with the price index. |
| Growth rates | Separate: cash, stocks-and-shares ISA, pension investments, house prices. |
| Horizon | End age default 100; with a spouse, the younger person's. |
| Tax-free cash | Lump sum optional with drawdown; if not taken, 25% of each withdrawal is tax free. Lump sum allowance fixed but editable. |
| Contributions | Employee and employer £ per annum, rising with salary growth. Net pay treatment. |
| Bonus (stage 1) | Optional, today's money, April, grows with salary. A user-chosen percentage split between pension and savings; default all to savings. The pension share is salary sacrifice (the £2,000 NI limit from April 2029 applies to it). |
| Pension annual allowance | Warning only. |
| Outgoings table (changed in stage 6) | Annual £ in today's money by age band and category (seven lines, including Residential costs). Columns: decades 20s to 60s, then five-year bands 70-74 to 95-99, then 100+. Defaults £40k up to 79 and £85k from 80 (no bills, holidays or car and travel; Care £15k; Residential £60k). Relevant columns only. To be revisited at the end of the build. |
| Dated spending items (v0.17) | Name, annual or one-off, amount in today's money, start and end month, inflation-linked (default yes). Household, on top of the table, continuing after a full sale. |
| What-if extras (v0.17) | Scenario band (growth −2/+1, inflation +1/−0.5), −25% market fall at retirement on DC and shares ISAs, goal-seek for sustainable spending and earliest retirement, ONS survival odds. Built in stage 10. |
| Couple notes (v0.17, updated v1.12) | Each scenario tile says what it assumes; one-time prompt to review outgoings when the spouse is switched on. |
| Build choices (v0.17) | Rates as monthly series; rules by tax year; integer month clock; posting ledger with summary mode; one input schema; bisection solver; change history in CHANGELOG.md. |
| Not adopted in v1 (v0.17) | Contribution method choice (relief at source, salary sacrifice for regular contributions); annuity purchase age and % annuitised. Both in the roadmap. |
| Save and load | Local JSON file; older files load into later versions; saved values kept, newer defaults highlighted. |
| Screens | Mockups approved; to be updated for the household and v0.17 changes in stage 8. |
| Spouse | As in 4.13: separate tax; pooled cash; pro rata shortfall within tiers; ISA routing by remaining allowance; common end at the younger person's end age; younger person's age for outgoings and equity release; household totals on screen. |
| Spouse: death | Planned change after the first build; designed 21 December 2026 (rows below, 4.17). |
| Death runs (stage 16) | Extra what-if runs, main results unchanged; spouse always married or civil partner; everything passes to the survivor; age at death defaults to ONS life expectancy; results as tiles plus a view switch (stage 17); a run ends when the survivor reaches the end age; central assumptions only; none with the spouse off. |
| Survivor's money (stage 16) | Outgoings share per line, default 70%; DB survivor default 50% of the reduced pension, from the planned start date; death-in-service multiple of salary, default 4, before retirement only, tax free, to ISA then taxable; State Pension stops (no protected payment); salary and contributions stop. |
| Inherited pot (stage 16) | Drawn with the survivor's own pot, pro rata, from the death; stays in drawdown even if the survivor uses an annuity. |
| Other (stage 16) | Outgoings column follows the survivor's age; cash reserve unchanged; dated items unchanged; equity release on the survivor's age and single LTV table. |
| Annuity (stage 16) | Joint life 50% added and made the default (single life with the spouse off). All rates refreshed to Hargreaves Lansdown's; joint RPI estimated. |
| Death screens (stage 17, 22 December 2026) | One tile per run; a view switch that changes headline, chart, table and CSV; new fields placed by topic on their screens; survivor share as a table column; no mockup. |
| Staging (21 December 2026) | Stage 16 engine and rates; stage 17 screens and results; stage 18 inheritance tax. |
| Inheritance tax (stage 18, 22 December 2026) | Report only; on the last survivor's projected death; all views; tile and breakdown; other assets total; gifts and late-spouse inputs; descendants default yes; allowances indexed after 2031; heirs' income tax a note (4.18). |
| Pre-retirement planner (owner, 20 December 2026, stage 15) | Not for anyone already receiving a pension. Nothing is in payment at the start: everyone's retirement month, DB start month and State Pension month are strictly later than the model start month (an error otherwise, including the start month itself); the settings format stays 1; the tax-free cash already taken input is removed. Anything received so far this tax year (taxable income so far, tax paid so far) is on the Income screen (3.0a). |
| Input screens (owner, 20 December 2026, stage 15) | Six full-width screens on a tab bar: About you, Income, Outgoings, Savings, Assumptions, Results; opens on About you. No side panel and no results strip on the input screens. You and Spouse side by side. All fields open. Load example and Reset join Load and Save settings in the header; no Run button (every edit re-runs). Field placement in 7.2: retirement age on About you; DC pot, DB pension and house value on Savings; minimum pension age, State Pension (its own section), Pension realisation (DC choices and drawdown strategy), cash reserve, equity release and what-if settings on Assumptions; model start month and end age on Assumptions; the Include spouse switch on About you. Assumptions sections run Pension realisation, State Pension, Cash reserve, Equity release, What-if settings, Rates, Allowances and ages, Model (choices first); moved fields keep their existing controls; a missing required field is listed on Results and its tab is marked; no new mockup; the tab bar is on its own row on a narrow window and the header controls wrap. |
| Income gap and pension access (owner, 24 December 2026) | No early access: a DC pot stays locked until the later of retirement and the minimum pension age. Instead, warn when money runs out before the first retirement, counting all spending, by tax year (4.1a). |

---

## 9. Open items: questions still open for the owner

**Stage 21: no open items (owner, 27 December 2026).** Nursing care from age 90 at £82,000 and +100%; 50% of household bills until the sale; the full sale removed; the other readings in 4.20 accepted.

**Stage 22: built (29 December 2026).** Readings confirmed.

**Stage 20: no open items (owner, 25 December 2026).** The three questions were answered at the start of the stage and are recorded in 4.19 (items 5 and 8).

**None.** All questions from the review were answered on 10 December 2026, and the stage 0 decisions on the same day; the stage 1 decisions are from 11 December 2026, the cash reserve decisions from 12 December 2026, and the decisions of stages 2 to 6 from 13 to 17 December 2026; all are recorded in section 8. Items marked **(proposed)** in the text are mechanics or readings to confirm at the start of the stage that builds them. Open questions are listed in `STATUS.md`. The allowance fill mechanics (4.5a), the Stamp Duty treatment (4.10) and the rule after 2030/31 (4.14: every tax, savings and NI threshold rises with prices) are settled.

**Stage 15: no open items (owner, 20 December 2026).** The seven readings that were proposed are settled and recorded in 3.0a, 7.2, 7.2a and section 8: a strict boundary month; settings format stays 1; the moved fields keep their existing controls, with the section order choices first; a missing required field is listed on Results and its tab is marked; the example couple already satisfies the new rules (You retires in June 2031 and Spouse in 2040 against a January 2027 start, and neither has a DB pension), and a test keeps it so; no new mockup; the tab bar on its own row on a narrow window with the header controls wrapping.

**The death-of-one-party design questions were answered on 21 December 2026** (section 8). The eight readings chosen during stage 16 (listed in `STATUS.md`) were confirmed on 22 December 2026.

### Verification tasks for stage 0: done (10 December 2026)
The results are in sections 4, 5 and 8 and in `src/config/`; the record is in `CHANGELOG.md`. Remaining gaps:
- **Closed since:** the ONS 2024-based life tables are loaded (`src/config/lifeTables.js`, stage 10) and annuity rates were refreshed on 21 December 2026 (stage 16).

---

## 10. Acceptance tests (hand-checkable)

Run these against the engine before publishing. **The cash reserve is on by default (4.16), so every test below that does not mention the reserve is run with it switched off.** **Tests that mention one person are run with the spouse switched off; the two-person tests follow at the end.** Use tolerances: ±£1 on annual figures and ±1p on monthly figures, unless stated.

**Tax and NI**
- Income £12,570: tax £0.
- Income £50,270: tax £7,540 (37,700 × 20%).
- Income £60,000: tax £11,432 (7,540 plus 9,730 × 40%).
- State Pension alone (£12,547.60) in 2026/27: tax £0. **State Pension of £13,036.40 alone in 2027/28: tax £93.28** ((13,036.40 − 12,570) × 20%; no Pension Tax Allowance).
- Employee NI on a steady salary of £50,270: £3,016 for the year ((50,270 − 12,570) × 8%).
- A £10,000 bonus paid in April on a £45,000 salary: the part of the year's taxable income above £50,270 is taxed at 40% (annual liability after the March true-up). NI in April is charged per period, so the part of April's pay above the monthly upper earnings limit is at 2%.
- **True-up:** in every full tax year, the tax charged over the year equals the tax on that year's actual income, whatever the timing of withdrawals, the bonus or a lump sum.
- **NI at State Pension age:** a person working past their State Pension age pays no employee NI from the month containing that date.
- **Indexing after 2030/31:** with prices 10% higher in April 2032 than in April 2031, the 2032/33 personal allowance is £12,570 × 1.1 and the starting rate band, personal savings allowances, taper threshold, additional-rate threshold and NI thresholds are each 1.1 times their 2030/31 value; the ISA allowance, lump sum allowance and annual allowance are unchanged.
- **Salary sacrifice cap:** a £10,000 bonus with 100% sent to pension in 2029/30 has employee NI charged on £8,000; the same bonus in 2028/29 has none. **With a 40% pension share in 2029/30:** £4,000 reaches the pot with no income tax, employee NI is charged on £2,000 of it (the part above the £2,000 limit), and the other £6,000 is paid as cash and taxed as pay.

**First tax year**
- For a 1 January 2027 start with a steady salary and no "so far" inputs, the stub-year tax equals the full-year liability on the salary × 3/12.
- With a £40,000 salary, taxable income so far £30,000 and tax paid so far £4,114.50, the tax charged for January to March 2027 is £1,371.50 (tax on £40,000 = £5,486, less £4,114.50).
- **Retiring in the stub year, no "so far" figures:** earlier pay comes from the entered salary, so a £60,000 salary stopping in February 2027 gives a refund.
- **Pensions in the estimate:** DB, State Pension and annuity income all start after the model start, so they add nothing to the earlier months' income.

**Invariants**
- Each month, closing assets equal opening assets plus growth plus inflows minus outflows minus tax (from the ledger). Nothing appears or disappears.
- No balance goes negative. Net equity is never below zero. Unmet spending appears only in the unfunded shortfall account.
- With inflation 0% and growth 0%, the real and nominal views are identical.
- With growth equal to inflation and nothing paid in or out, a balance does not change in today's money, in the table, chart, tiles and monthly CSV (`test/inflation.test.js`).
- 12 months of growth at the monthly equivalent rate equals the annual rate (2.5% gives a monthly rate of about 0.2060%).
- The tax-free lump sum never exceeds the lump sum allowance cumulatively.
- **No double counting:** a DB pension starting in November gets, at the next April, only the inflation from November to April.

**Dates, start and double counting**
- Model start date defaults to the first day of the next month and can be edited.
- Opening balances equal the inputs. No income, tax or growth is recorded before the start date.
- State Pension age from date of birth: born 15 April 1960 gives 66 years 1 month (15 May 2026); born 10 September 1960 gives 66 years 6 months (10 March 2027); born in 1966 gives 67; **born 15 April 1977 reaches it on 6 May 2044; born 20 March 1978 on 6 March 2046**; born in 1980 gives 68.

**ISAs and savings**
- Surplus routing from 2027/28: a £20,000 surplus with nothing used goes all to the cash ISA; a £25,000 surplus also puts £5,000 in taxable savings; nothing reaches the stocks-and-shares ISA. In the 2026/27 stub year only the remaining total allowance applies.
- ISA top-up: with £30,000 in taxable savings and nothing used (2027/28), £20,000 moves to the cash ISA in March. With £8,000 in taxable savings, £8,000 moves to the cash ISA.
- Drawing order: taxable savings, then cash ISA, then stocks-and-shares ISA, then DC.

**Drawdown strategy**
- **Fill personal allowance:** one person with no other taxable income, in drawdown with the lump sum not taken, draws about £16,760 gross from DC in a full tax year after access (£12,570 taxable), pays £0 income tax, and any net cash beyond outgoings is routed to ISAs, then taxable savings.
- With the lump sum taken, the planned withdrawal is about £12,570 a year (every later withdrawal is fully taxable).
- **Stub year, no "so far" figures:** with a 1 January 2027 start, the planned draws over January to March total about £4,190 gross (a quarter of £16,760; £3,142.50 taxable, which is 3/12 of the personal allowance) and pay no income tax.
- **Savings interest** does not reduce the planned withdrawal.
- **Pensions still to come:** a pension that has started earlier in the tax year counts as income already received and reduces the planned draw, and a State Pension or DB starting later in the tax year is allowed for from the start of that tax year.
- When other taxable income (for example a State Pension above the allowance) already uses the allowance, no planned withdrawal is made.
- With **Savings first**, no planned withdrawals are made; DC is drawn only once savings and ISAs are used up.

**Shortfalls and markers**
- **Cash gap:** retiring at 55 with savings that run out at 56 and DC access at 57: the cash gap marker fires at 56, the unmet amount is recorded, funds exhausted does not fire, and from 57 DC funds spending.
- **Funds exhausted:** fires in the first month that all savings and DC pots are zero (and, with equity release on, no further release is possible) and a shortfall remains, never earlier.
- **Recovery:** after funds exhausted, a later State Pension or DB start that exceeds outgoings produces surpluses that are routed normally, and the marker stays at the first month.
- The total unfunded shortfall equals the sum of the monthly unmet amounts.
- **Cash reserve, off:** results are identical to a run before the setting existed (regression).
- **Cash reserve, fixed (v0.20):** one person, taxable £20,000, cash ISA £80,000, stocks-and-shares ISA £30,000, no income, outgoings £40,000 a year, growth and inflation 0%, reserve £50,000. Months 1 to 15 are met from taxable savings and the cash ISA (£50,000), leaving cash at exactly £50,000, not a breach. Months 16 to 24 are met from the stocks-and-shares ISA (£30,000). Month 25 draws on the reserve: **reserve breached** fires in month 25 and cash falls to about £46,667. Funds exhausted fires in month 40 (total savings £130,000 ÷ £3,333.33 a month = 39 months).
- **Starts below the reserve:** taxable savings £10,000 only, reserve £50,000: **reserve breached** fires in month 1, and in a shortfall month the other tiers are used before this cash.
- **Cash reserve, months:** six months with outgoings of £40,000 a year gives a reserve of £20,000; adding an annual dated item of £12,000 a year gives 6 × £52,000 ÷ 12 = £26,000. **A one-off dated item is left out** of the calculation. A full sale changes nothing in it.
- **Order before the lifetime mortgage:** with the facility open, the reserve is drawn to zero before any facility draw.
- **Fixed amount in today's money:** a £50,000 reserve is £50,000 × the price index in a later month.
- **Two people:** the reserve and the breach test use both people's taxable savings and cash ISAs together.

**Pensions**
- DB revaluation: with inflation at 2.5%, a stated DB of £10,000 with a start age equal to its normal pension age, starting exactly 84 months after the model start, pays about £11,887 a year in its first year (10,000 × 1.025^7).
- DB early start: normal pension age 65, start age 60: the first payment is 80% of the revalued amount.
- DB start age defaults to the normal pension age, is rejected below the minimum pension age, and DB income appears while salary is still being earned.
- **DB start after the model start:** a DB start age reached in or before the model start month is an error naming the person and the field (strictly later, 3.0a); a start age reached later is reduced by 4% a year when it is before the normal pension age, with no exception.
- Bonus: appears only in April, defaults to zero, is in today's money, grows with salary, and the savings share changes tax and NI as salary would. The pension share (default 0%, so by default all of the bonus goes to savings) reaches the pot gross with no income tax, and NI follows the salary sacrifice rule; the app states the treatment. **Split case:** a £10,000 bonus (today's money, April) with a 40% pension share sends £4,000 to the pot with no income tax, and £6,000 is paid as cash, taxed as pay and charged NI; a 0% share sends nothing to the pot, and a 100% share sends all £10,000 and pays no cash.
- Pension annual allowance: exceeding it shows a warning and does not change the results.
- Contributions: employee and employer amounts both reach the pot, only the employee amount reduces taxable pay, and neither stops before the retirement date.
- Lump sum, drawdown, taken: 25% of the pot (capped) is routed to the cash ISA, then the stocks-and-shares ISA within the allowances, then taxable savings; later withdrawals are fully taxable.
- Lump sum, drawdown, not taken: exactly 25% of each withdrawal is tax free until the allowance is reached.
- Annuity: the lump sum cannot be switched off, the annuity is based on the pot after the lump sum, and a purchase at 78 uses the age-75 rate.

**Equity release**
- No release of any kind happens before the younger person is 55; an earlier trigger waits, and the gap meanwhile is a cash gap.
- Lifetime mortgage facility: draws only the amount needed each month; total principal never exceeds the max LTV for the current age × current house value; interest rolls up monthly; net equity is never below zero.
- LTV table: with the spouse off, age 60 gives 26% (single table); with the spouse on and the younger person 60, 20% (joint table); ages above the last row use the last row (53%).
- Downsize: a £400,000 house moving to 60% of its value releases £160,000 less moving costs of £5,000 + £6,000 (1.5%) + Stamp Duty on £240,000 (£2,300; bands verified unchanged in stage 0), so about £146,700 (before price growth effects), routed as for a surplus.
- Full sale: a full sale changes no outgoings (they follow the age band of the outgoings table, including its Residential costs line), dated items continue, and the proceeds less moving costs (no Stamp Duty) are routed as for a surplus.
- **Stamp Duty after 2030/31:** a downsize after 2030/31 uses the bands multiplied by the price index factor (I(April of the tax year) ÷ I(April 2031)).
- **Corrected in v0.17:** turning on a **lifetime mortgage** can only delay, never bring forward, funds exhausted. (A downsize or full sale can bring it forward if moving costs exceed the cash released; inspect those cases instead.)

**Outgoings and dated items**
- With a 60s total of £36,000, a 70-74 total of £30,000 and a 75-79 total of £24,000 (today's money), monthly outgoings are £3,000 from the month containing the 60th birthday, £2,500 from the month containing the 70th and £2,000 from the month containing the 75th. The Total row equals the sum of the seven rows in every column.
- Relevance: for a person born 15 June 1976 with a 1 January 2027 start and end age 100, the 20s to 40s columns are hidden, the 50s, 60s and the five-year bands from 70-74 to 95-99 shown, and 100+ is not used. For a person aged 38, the 30s, 40s, 50s, 60s and 70-74 to 95-99 columns are shown. Hidden values survive a save and load.
- Defaults: a fresh page shows £15,000, £5,000, £10,000, £5,000, £5,000, £0 and £0 (Bills, Food, Holidays, Car, Extras, Care, Residential) in the 20s to 60s, 70-74 and 75-79 columns (£40,000) and £0, £5,000, £0, £0, £5,000, £15,000 and £60,000 from 80-84 up to 100+ (£85,000). Monthly outgoings rise from about £3,333 to about £7,083 (today's money) at the 80th birthday.
- **Residential costs line:** a full sale changes no outgoings; with the line set to £60,000 from age 80, outgoings step up at the 80th birthday whether or not the home has been sold.
- Editing a cell changes the Total; an empty cell counts as 0; negative values are rejected.
- **Dated items:** an annual item of £12,000 from January 2028 to December 2030 adds £1,000 a month (today's money) in those months only; a one-off of £20,000 in June 2030 adds £20,000 in that month only; a non-linked item stays fixed in actual values; items continue after a full sale.

**What-if extras**
- The central run equals the main results; the pessimistic and optimistic runs use the stated adjustments only.
- The market-fall run reduces each person's DC pot and stocks-and-shares ISA by 25% in their retirement month and changes nothing else.
- Sustainable spending: at the found multiplier funds last to the last projected death (the model end date if none); at 0.5% more they do not.
- Survival odds match the ONS 2024-based cohort table values for the person's sex and year of birth at the stated age.

**Save, load and display**
- Today's money rule: moving costs (fixed part), the bonus, every outgoings cell (including Residential costs), and dated items (if linked) are entered in today's money and rise with inflation in actual values.
- Save and load round trip: every input, every dated item, every assumption with its overridden flag, the what-if settings and the display setting are restored, and results are identical.
- Older file fixtures load, migrate and list defaulted fields (format 1 fixtures, and a constructed format 0 file for the mechanism); unknown fields are ignored with a warning; invalid values are rejected one by one; a corrupt file changes nothing.
- Newer defaults: loading a file with older defaults keeps saved values, shows the banner, and highlights exactly the non-overridden assumptions whose default version changed. "Update all" previews and applies only after confirmation.
- A saved start date in the past is moved to the first of next month, and the load notice says so.
- Display switch: defaults to today's money; in today's money a table total shows unchanged across its age band; the switch changes every number on the page and in the CSV files.
- Editing a default changes the results, and reset restores it.

**Pre-retirement scope and screens (stage 15)**
- **Retirement month:** a retirement age whose month is in or before the model start month is an error naming the person and the field; a later one runs. The same for each of two people.
- **State Pension month:** a person who reaches State Pension age in or before the model start month gets an error naming them; one who reaches it later runs.
- **Removed input:** there is no tax-free cash already taken field on any screen or in the schema; a settings file that holds it loads with the field ignored and listed in the summary, and the format version of a new file is still 1.
- **Market fall:** the run falls in each person's retirement month, which is always after the start month; nothing falls in the start month.
- **Regression:** for any inputs that satisfy the new rules, the results equal the version 1.0 results (the engine's arithmetic is unchanged).
- **Screens:** the page opens on About you; the tab bar shows About you, Income, Outgoings, Savings, Assumptions and Results in that order, as one tab stop with arrow keys; there is no side panel and no Run button; Load example and Reset are in the header and work on every screen.
- **Missing required fields:** with date of birth, sex, ISA used this tax year or the start month blank, Results lists what is missing and the tab holding each one (About you, Savings or Assumptions) carries a mark that goes when the field is filled.
- **Example:** Load example satisfies the new rules (each person's retirement month and State Pension month are later than the example's start month, and neither has a DB pension).
- **Placement:** every field in the table in 7.2 is on its screen and on no other (a test walks the schema and the page); each field keeps its id, label, hint and warning.
- **Spouse columns:** with the switch on, You and Spouse are side by side on About you, Income, Savings and the per-person parts of Assumptions; with it off the Spouse column is hidden and its values are kept.
- **Live re-run:** an edit on any input screen changes the Results screen without any other action, and typing is never interrupted (focus kept in the box).
- **Accessibility:** the stage 14 checks pass for the new structure (labelled tab bar, skip link, one `h1`, no skipped heading levels, contrast, focus not lost).
- **Newer defaults:** the badge shows beside a field on its own screen, and the box on Assumptions still lists every such field from any screen.

**Two-person household (spouse switched on)**
- **Regression:** with the switch off, results equal the single-person results exactly. With the switch on and a spouse with the same date of birth and zero everything (State Pension £0), household totals equal the single-person results **within the limits of 4.13 rule 11** (surplus into ISAs within one person's allowance a year, taxable interest within one person's savings allowances), with equity release off; with a lifetime mortgage on, the joint LTV table applies.
- **Separate tax:** You earn £12,570 and Spouse £60,000: tax £0 and £11,432, total £11,432. NI per person.
- **Identical people:** two identical people with outgoings doubled in every cell give twice the single-person tax and pots, and the same funds-exhausted date.
- **Personal allowance fill per person:** two people with no other income after DC access each draw about £16,760 gross a year and pay no income tax.
- **Surplus routing:** remaining allowances £20,000 and £20,000, surplus £30,000: £15,000 to each person's ISAs (all to each person's cash ISA, from 2027/28). Allowances £20,000 and £10,000, surplus £15,000: £10,000 and £5,000. Allowances £20,000 and £0, surplus £10,000: all to the first person. Allowances £20,000 and £10,000, surplus £50,000: £20,000 and £10,000 to ISAs and £10,000 each to taxable savings.
- **Lump sum routing:** a lump sum from Spouse is routed by the household rule, so part can enter You's ISAs, and no ISA receives more than its remaining allowance.
- **Shortfall, taxable tier:** taxable savings £30,000 (You) and £10,000 (Spouse), net shortfall £4,000: £3,000 and £1,000. If Spouse's is £0, You supply £4,000. Cash ISAs are touched only when both taxable balances are zero, and stocks-and-shares ISAs only when both cash ISAs are zero.
- **Shortfall, DC tier:** a person before their DC access date supplies nothing from DC. When both are eligible, gross withdrawals are in proportion to pot balances, tax is per person, and net proceeds equal the shortfall (to 1p).
- **ISA top-up:** You £30,000 and Spouse £5,000 in taxable savings, nothing used, in 2027/28: in March You move £20,000 to the cash ISA and Spouse moves £5,000 to the cash ISA; never between people.
- **Outgoings column:** the column is the younger person's age band, not a year. You born 15 June 1976 and Spouse born 1 March 1980, start 1 January 2027: Spouse is the younger, so the 40s column applies until Spouse's 50th birthday on 1 March 2030 (February 2030 is the last month in the 40s column), and the 50s column from March 2030 (the month containing that birthday). Born 15 June 1980 instead, the 50s column would start in June 2030.
- **Horizon:** with end age 100, the projection ends when Spouse reaches 100, and the older person's age is shown.
- **Equity release:** trigger age, loan-to-value (joint table) and the minimum age of 55 use the younger person's age.
- **Markers:** funds exhausted fires only when all pots of both people are zero (and no release remains); never while either still has savings or an eligible DC pot.
- **Couple notes:** with the spouse on, each scenario tile says what it assumes; turning the spouse on shows the outgoings prompt once.
- **Warnings:** the pension annual allowance warning names the person; the ISA-used-this-year field is required for each included person.
- **Pre-start:** each person's own ISA used figure and "so far" inputs apply in the stub year.
- **Save and load:** a single-person file (spouse off, spouse fields on their defaults) loads as one person. A file saved with the switch off keeps the spouse values. A two-person file round trip gives identical results.
- **Exports:** the monthly CSV per-person figures add up to the household totals.
- **Reconciliation:** per month, household closing assets equal opening assets plus growth plus inflows minus outflows minus both people's tax, and each person's own pots reconcile.

- **Death of one party (4.17, stage 16):** main results ignore the death inputs; savings and ISAs pass at the death month and salary stops; death-in-service only before retirement; each outgoings line takes its share in the survivor's column; the run ends at the survivor's end age; an inherited pot is tax free before 75 and taxable from 75, available from the death, shared pro rata with the survivor's own; DB survivor pension from the planned start; State Pension stops; joint-life annuity halves (tax free before 75), single life stops; no pot goes below zero; an age at death on or before the model start is an error.

---

## 10a. Validation pack (owner, 24 December 2026)
`validation/cases/` holds settings files with answers worked by hand, `test/validation.test.js` asserts them, and `test/properties.test.js` checks random households. The working, known exceptions and source checks are in `VALIDATION.md`.

---

## 11. Roadmap ideas (not v1)

- An option to **refresh all default assumptions** from their sources, showing what changed.
- Other drawdown strategies: fill the basic-rate band; tax-aware sharing between spouses beyond the personal allowance fill.
- **Contribution method** per person: net pay, relief at source, or salary sacrifice for regular contributions (not adopted in v0.17).
- **Annuity purchase age and % of pot annuitised**, and an annuity rate adjustment (not adopted in v0.17); mortality-based annuity pricing.
- Marriage allowance, transfers of assets between spouses, joint-account interest split.
- Scottish tax rates; Welsh Land Transaction Tax for a downsize in Wales.
- Scenario comparison side by side.
- Monte Carlo returns giving a probability of success (the engine already takes rates as series), and separate growth in retirement (de-risking).
- A separate near-term inflation path (CPI is 3.6% now) alongside the long-run rate.
- Charges and platform fees as explicit inputs; lifetime mortgage arrangement and advice fees.
- An inheritance-tax-aware drawing order (not adopted in stage 18); charity gifts and the reduced rate; money purchase annual allowance; annual allowance taper.
- Enhanced annuities and annuity guarantees.
- Partial retirement.
- DB late retirement increases; DB tax-free cash (commutation); active DB accrual.
- An option to index the ISA, lump sum and annual allowances after a set year.
- Per-person views on screen (Both / You / Spouse), if household totals prove too coarse.

### 11a. Death of one party
**Status:** complete. Designed on 21 December 2026 and now **4.17** (stages 16 and 17) and **4.18**, inheritance tax (stage 18).

---

## 12. Sources

Stage 0 sources for every statutory rule and table are held with the data in `src/config/rules.js` and `src/config/tables.js`.

- Bank of England, Monetary Policy Report, Nov 2026: https://www.bankofengland.co.uk/monetary-policy-report/2026/November-2026
- ONS Consumer price inflation, Oct 2026: https://ons.gov.uk/economy/inflationandpriceindices/bulletins/consumerpriceinflation/latest
- OBR Economic and fiscal outlook, Oct 2026: https://www.gov.uk/government/publications/october-2026-economic-and-fiscal-outlook/economic-and-fiscal-outlook-october-2026
- Which?, full new State Pension 2026/27: https://www.which.co.uk/money/pensions-and-retirement/state-pension/guides/your-state-pension-and-benefits/how-much-state-pension-will-i-get
- GOV.UK, Pension Tax Allowance explainer (State Pension 2027/28): https://www.gov.uk/government/publications/pension-tax-allowance-explainer/pension-tax-allowance-explainer
- GOV.UK, income tax thresholds maintained to April 2031: https://www.gov.uk/government/publications/maintaining-income-tax-and-equivalent-national-insurance-contributions-thresholds-until-5-april-2031/income-tax-maintaining-the-personal-allowance-and-the-basic-rate-limit-for-income-tax-and-equivalent-national-insurance-contributions-thresholds-unt
- GOV.UK, income tax rates and allowances: https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past
- GOV.UK, salary sacrifice reform from 6 April 2029: https://www.gov.uk/government/publications/salary-sacrifice-reform-for-pension-contributions-effective-from-6-april-2029/salary-sacrifice-reform-for-pension-contributions
- GOV.UK, cash ISA limit reduction from 6 April 2027 (superseded: reversed at Budget 2026): https://www.gov.uk/government/publications/reduction-in-the-cash-individual-savings-account-isa-limit/cash-individual-savings-account-isa-limit-reduction
- Deloitte, Budget 2026: retaining the cash ISA limit at £20,000: https://taxscape.deloitte.com/uk-budget/budget-2026/measures-budget-2026/retaining-the-cash-isa-limit-at-20000.aspx
- Deloitte, Budget 2026: savings and property income tax rate increases: https://taxscape.deloitte.com/measures-budget-2026/savings-and-property-income-tax-rate-increases.aspx
- ICAEW, how the Pension Tax Allowance will work (Nov 2026): https://www.icaew.com/insights/tax-news/2026/nov-2026/how-will-the-pension-tax-allowance-work
- GOV.UK, ISA reform 2027 factsheet: https://www.gov.uk/government/publications/fiscal-events-2026-factsheets/isa-reform-2027-anti-circumvention-rules-factsheet
- HMRC Pensions Tax Manual, normal minimum pension age: https://gov.uk/hmrc-internal-manuals/pensions-tax-manual/ptm062205
- Fidelity, the £268,275 lump sum allowance: https://www.fidelity.co.uk/markets-insights/personal-finance/saving-for-retirement/which-50-somethings-must-wait-longer-for-their-pension
- Which?, State Pension age timetable: https://www.which.co.uk/news/article/the-state-pension-age-is-about-to-rise-when-will-you-qualify-acvYJ8U38PLJ
- Pensions Act 2007, Schedule 3 (State Pension age dates): https://www.legislation.gov.uk/ukpga/2007/22/schedule/3/paragraph/4/data.html
- Annuity rates (Hargreaves Lansdown examples, 10 Dec 2026, via a third-party site): https://www.pensionbible.co.uk/guides/annuity-rates-uk
- Standard Life, annuity rate tracker: https://www.standardlife.co.uk/adviser/business-support/insight-opinion/article-page/annuity-rates-reach-18-year-high
- Which?, equity release rates: https://www.which.co.uk/later-life-care/financing-care/home-care-finance/equity-release-for-care-at-home-azmqw5z1tvdd
- Legal & General, lifetime mortgage LTV table (issue 26/08/2026): https://www.legalandgeneral.com/asset/4a4854/globalassets/adviser/over-50s-mortgages/document-library/product-summary/da631.pdf/
- ONS, past and projected period and cohort life tables, 2024-based: https://www.ons.gov.uk/peoplepopulationandcommunity/birthsdeathsandmarriages/lifeexpectancies/bulletins/pastandprojecteddatafromtheperiodandcohortlifetables/latest
- Moneyfacts savings trends (Nov 2026): https://moneyfactscompare.co.uk/news/savings/variable-rates-rise-but-inflation-poses-risk/
- Nationwide House Price Index, Nov 2026: https://www.nationwide.co.uk/media/hpi/reports/annual-house-price-growth-stalls-in-november
- FCA COBS 13 Annex 2: https://handbook.fca.org.uk/handbook/COBS/13/Annex2.html
- FRC AS TM1: https://www.frc.org.uk/docs/9001/html/

Source quality note: the equity release rate, the annuity cross-checks and the LTV benchmarks partly come from provider and secondary summaries. Treat them as indicative and refresh as needed.
