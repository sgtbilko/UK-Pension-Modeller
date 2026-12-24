# UK Retirement Model: Architecture Note v0.10

Companion to `UK-Retirement-Model-Spec.md` (v1.16) and `UK-Retirement-Model-Build-Plan.md` (v0.17). v0.10 (24 December 2026) adds `output/incomeGap.js`, `validation/` and the validation and random-household tests. Drafted 10 December 2026 at the owner's request; v0.2 updated 11 December 2026 at the end of stage 1; v0.3 updated 12 December 2026 in the spec fix chat (defaults moved to `config/defaults.js`); v0.4 updated later the same day for the cash reserve (spec 4.16); v0.5 updated 17 December 2026 in the spec fix chat with the code and decisions of stages 2 to 6. v0.7 updated 20 December 2026 at the end of stage 14: the ledger also totals by posting ref and withdrawals by source account (`monthRefTotals`, `monthWithdrawnByAccount`), outgoings are posted per category (ref = category id) and dated items per item id, and monthly rows carry `refs` and `withdrawnByAccount`; `output/csv.js` makes both CSV files from the rows. v0.8 updated 20 December 2026 for the stage 15 specification (pre-retirement scope and input screens): the notes marked "stage 15" below describe the target; the code follows v0.7 until stage 15 is built. v0.9 (stage 16): a death run is `run(inputs, { overlays: { death: { person, age } } })`; `engine/death.js` says who is alive and who holds an inherited pot (the DC money stays in the deceased's account and the survivor draws and is taxed on it); `deathEvent` in `engine/events.js` runs before the other events; `horizon` takes the survivor's id; `analysis/death.js` makes both runs. Stage 17: the store holds `viewRun` (both, you or spouse); `view()` builds headline, table and chart from that run's result. Changes are recorded in `CHANGELOG.md`.

**Purpose.** This note fixes how the code is organised: the modules, the main data shapes, the monthly step and the planned extension points. Every stage then builds into a known structure. It turns spec section 6 into a concrete layout. **Required reading for stages 1 to 7**; stages 9 to 14 read sections 2, 3 and 8 only. If a stage needs to change anything here, it records the change in `STATUS.md` and updates this note at the end of the stage, as for the spec.

It deliberately does **not** decide the UI components or look (the mockups do that), the Monte Carlo design, or the 11a design. It only leaves room for them.

---

## 1. Principles

1. **Pure functions, one place that changes balances.** Rules, strategies and phases are pure functions that return postings. Only the ledger changes balances, and only the engine calls it.
2. **Data over code.** Tax rules (by tax year), tables, input defaults, pot types and funding tiers are data. Adding a pot type, a funding tier or next year's thresholds should not need new logic.
3. **Dependencies point down only** (section 2). A module never imports from a layer above it.
4. **Small modules.** Aim for under about 300 lines per file, each with its own test file and a version and date header.
5. **Stable names.** Account ids, posting types and CSV columns, once released, are never reused with a different meaning (the same rule as the save file).

## 2. Module map and layers

```
src/
  config/        L0  config.js (single entry point), rules.js (by tax year),
                     tables.js (State Pension age, SDLT, annuity, LTV), lifeTables.js,
                     defaults.js (every input default: value, source, as-of date, default version id)
  core/          L1  clock.js, series.js, indices.js, ledger.js, money.js,
                     ruleSets.js (the loader: rules for a tax year)
  schema/        L2  inputs.js (the input schema: field rules), validate.js, migrate.js
  model/         L2  accounts.js (pot registry, account ids), state.js (initial state from inputs)
  rules/         L3  incomeTax.js, ni.js, savingsTax.js, isa.js, statePension.js,
                     db.js, dc.js, annuity.js, equityRelease.js
  strategy/      L4  drawdown.js, funding.js, routing.js
  solver/        L4  bisect.js
  engine/        L5  phases/*.js, step.js, run.js, horizon.js, events.js, release.js
  analysis/      L6  whatif.js (band, stress, goal-seek), survival.js
  output/        L6  annual.js, monthly.js, csv.js, headline.js, display.js
  cli/           L7  run.js
  ui/            L7  store.js, main.js, render/*.js   (from stage 9; from stage 15 one module per screen plus a shared field builder, spec 7.2)
test/            one test file per module (or per layer for core), plus fixtures/ (JSON scenarios)
build.js         joins src/ (except cli/) into one index.html
```

**Layer rule:** L0 → L1 → L2 → L3 → L4 → L5 → L6 → L7. A module may import from its own layer or below, never above. Other modules import configuration only through `config/config.js`. In particular:
- **Rules (L3)** are functions of one person's figures and a rule set for a tax year. They know nothing about the ledger, the household or strategies. Example: `incomeTax(incomeParts, ruleSet, monthOfYear) → { due, byBand }`.
- **Strategies (L4)** decide amounts and return postings. They may call rules and the solver.
- **The engine (L5)** sequences phases and applies postings. It holds no tax or pension logic of its own. **It never reads defaults:** resolved inputs are passed in.
- **Output (L6)** reads results. Today's money is applied here (`display.js`), never in the engine.
- **The UI (L7)** never imports from `engine/phases`, `rules` or `strategy`. It calls only `engine/run.js`, `analysis/*`, `output/*` and `schema/*`.

**Which stage builds what:** stage 0 builds `config/`; stage 1 builds `core/`, `schema/inputs.js` and `validate.js`, `model/`, the engine skeleton (`step.js`, `run.js`, `horizon.js`, `events.js`, phases `startOfMonth` and `record`), and a minimal `output/annual.js` and `cli/run.js` so every stage has a command-line copy; the spec fix chat of 12 December added `config/defaults.js`; stage 2 the savings phases and `strategy/routing` and `funding`, including the cash reserve (spec 4.16, with its household fields in `schema/inputs.js` and defaults in `config/defaults.js`); stage 3 `rules/incomeTax`, `ni` and `savingsTax`; stage 4 `rules/dc`, `solver/` and `strategy/drawdown`; stage 5 `rules/db` and `statePension`; stage 6 `rules/annuity` and `equityRelease` and `engine/release.js` (facility room, sale triggers, downsize and sale postings); stage 7 the household parts of `strategy/`; stages 9 to 14 the rest of `output/`, `analysis/`, `schema/migrate.js` and `settingsFile.js` (stage 13: the format version, the migration table, the settings file builder and loader, as pure functions) and `ui/` (stage 13 adds `ui/labels.js` and `ui/render/notices.js`).

## 3. Core data shapes

These shapes are the contracts between modules. Change them only by adding fields.

### 3.1 Inputs (from the schema)
The schema (`schema/inputs.js`) defines every field once: path, type, range, scope (person or household), and the rules (required, nullable, allowed values). **Default values are not in the schema.** Each default (value, source, as-of date and **default version id**) is held in `config/defaults.js` and merged into the field when the schema loads, so a field carries `default`, `source`, `asOf` and `dv` as before. Forms, validation, the Assumptions panel, the save file and migrations are all derived from the schema.

**Defaults file (`config/defaults.js`).** Data only, no logic; entries keyed by input path in `PERSON_DEFAULTS`, `HOUSEHOLD_DEFAULTS` and `DATED_ITEM_DEFAULTS`, reached through `config.defaults`. Each entry is `{ value, source, asOf, dv }`. The statutory defaults (`allowances.isa`, `allowances.cashIsa`, `allowances.lumpSum`, `allowances.annual`, `statePension.amount`) are not copied: their entry is `{ fromRules: { year: '2026-27', path }, dv }` and the schema reads the value from that year's rules (source and as-of date come from the rules' own sources). A required field has no entry. Rule: **changing a default value means updating its `dv`** (it drives "Newer default available", spec 7.6), including when a rules value that a default reads changes. Tests check that every optional field has an entry and no entry is left over.

Only logical limits are enforced (money ≥ 0, rates above −100%, fractions 0 to 1, real dates, cross-field rules), with no arbitrary caps.

**Raw inputs** (the save-file shape) hold `people` as a list with `you` and, if ever entered, `spouse`; spouse values are kept even when the switch is off. Dates of birth are `{ y, m, d }`; the start month and dated item months are `{ y, m }`. **Rates and percentages are fractions** (0.025 = 2.5%).

The engine receives **resolved inputs** (`schema/validate.resolve`): defaults filled, months converted to month indices, only the included people, the display setting removed, and the save file's override flags and default versions removed.

```
Inputs {
  household: {
    startMonth /* month index */, endAge, includeSpouse,
    outgoingsTable: { [band]: { bills, food, holidays, car, extras, care, residential } },   // bands '20s' … '60s', '70-74' … '95-99', '100+'
    datedItems: [ { id, name, type: 'annual'|'oneoff', amount, startMonth, endMonth, inflationLinked } ],
    house: { value },
    equityRelease: { enabled, mode: 'ltm'|'downsize'|'sale', trigger: 'age'|'auto', triggerAge,
                     downsizePct, movingCosts: { fixed, pct } },   // no residential costs field: it is an outgoings table line (spec 3.1a)
    rates: { inflation, salaryGrowth, cash, sharesIsa, pension, house, ltm },
    strategy: { drawdown: 'fillPersonalAllowance'|'savingsFirst' },
    reserve: { mode: 'off'|'amount'|'months', amount /* today's money */, months },   // cash reserve, spec 4.16; added in stage 2
    whatIf: { band: { pessimistic: { growth, inflation }, optimistic: { growth, inflation } },
              marketFall: { fall }, enabled: { band, marketFall, goalSeek, survival } }
  },
  people: [ {
    id: 'you'|'spouse', dob: { y, m, d }, sex: 'male'|'female',
    savings: { taxable, cashIsa, sharesIsa }, isaUsedThisYear, soFar: { income, taxPaid } /* each may be null */,
    work: { salary, eeContrib, erContrib, bonus, bonusToPension /* share sent to pension, 0 = all to savings */, retireAge },
    dc: { pot, method: 'drawdown'|'annuity', takeLumpSum, lumpSumTaken /* tax-free cash taken before the start */, annuityType: 'level'|'linked' },
    db: { amount, npa, startAge, earlyReductionPct, revalCap, increaseCap },
    statePension: { amount }, minPensionAge,
    allowances: { isa, cashIsa, lumpSum, annual }
  } ]
}
```
Required with no default: the start month, and for each included person the date of birth, sex and ISA allowance used this tax year. Every other £ position field defaults to £0. A blank DB start age resolves to the normal pension age. Display basis is a UI and output setting (`household.display.basis` in raw inputs) and is not passed to the engine.

### 3.2 Context (fixed for one run)
```
Context {
  inputs, horizon: { startMonth, endMonth, months },
  rules(taxYear) → RuleSet,                 // core/ruleSets.js over config/config.js
  tables,                                   // config.tables: State Pension age, SDLT, annuity rates, LTV
  pensions: { [id]: { dbStart, spStart, dbFactor, earlier, revaluation, increase } },   // see below
  series: { inflation[], salaryGrowth[], cash[], sharesIsa[], pension[], house[], ltm[] },  // monthly, by offset
  index: { price, earnings },               // { start, end, at(month) }, I(start) = 1
  accounts: AccountRegistry,
  strategies: { drawdown, funding, routing },
  eventHandlers: [ ... ],                   // engine/events.js
  overlays: { series?: [ (series, n) → series ] },   // what-if runs only
  mode: 'detail' | 'summary'
}
```
**`ctx.pensions[id]`** (built by `engine/run.js`, one entry per person) holds the DB start month (the month the start age is reached; from stage 15 always later than the model start, spec 3.0a), the State Pension start month (from the date of birth and the State Pension age table; also later than the start from stage 15), the DB factor (the early-retirement factor; stage 15 removes the factor of 1 for a DB already in payment before the start), the DB revaluation and increase indices (the price index, or capped), and `earlier`: the annual-equivalent pension income received in the months of the first tax year before the model start (stage 15 removes it, because no pension starts before the model start, spec 4.2). The tax phase and the allowance fill read it (spec 4.2, 4.5a, 4.7).

Series are arrays indexed by months since the start. v1 fills them with constants. Scenarios and stresses are **overlays** applied when the context is built, so the engine never knows which run it is in.

**Rules by tax year.** `ruleSets.makeRules(config, priceIndex)` returns the explicit years from config, and for later years copies the last explicit year and multiplies the indexed fields by I(April of the tax year) / I(April 2031) (no rounding). Index months before the start (only needed for a start after April 2031) extrapolate back at the first month's rate (owner, stage 1).

### 3.3 Accounts and the pot registry
Every balance is an **account** with a stable id `owner:type`, for example `you:taxable`, `you:cashIsa`, `you:sharesIsa`, `you:dc`, `spouse:dc`, `household:house`, `household:ltm`. **`household:cash`** (`CASH_ACCOUNT` in `model/accounts.js`) is the household cash pool (spec 4.13 rule 3): not a pot and not in the registry. Income, tax and spending post through it, and it ends every month at zero. The funds exhausted test ignores `household:` accounts. Flows to and from the outside world use **external accounts**: `ext:income`, `ext:tax`, `ext:ni`, `ext:spend`, `ext:growth`, `ext:costs` and `ext:unfunded`.

The registry (`model/accounts.js`) describes each pot type as data:
```
{ scope: 'person', wrapper: 'isa', growthSeries: 'cash', fundingTier: 2, routingOrder: 1, taxableInterest: false }
```
Funding tiers in v1: 1 taxable, 2 cash ISA, 3 shares ISA, 4 DC (from access date), 5 lifetime mortgage facility (`engine/release.js` gives the room left under the loan-to-value limit). **With the cash reserve on (spec 4.16)**, `strategy/funding.js` splits tiers 1 and 2 at the reserve: the part of the household's cash above the reserve is drawn first, and the reserve part is drawn after tier 4 and before tier 5. The registry's tier numbers do not change. Routing order: cash ISA, shares ISA, taxable. Eligibility rules (for example DC only from the access date) are added by the stage that needs them. **The lifetime mortgage is a liability account** (`liability: true`): its balance is held as a negative number (drawing posts from `household:ltm` to a pot; interest posts from `household:ltm` to `ext:costs`). **Adding a pot type (for example a general investment account or a Lifetime ISA) means adding a registry entry and, if needed, a rule**, not changing the engine.

### 3.4 Postings
```
Posting { month, from, to, amount /* > 0 */, type, owner, ref? }
```
**Posting types** (stable names, extended only by adding; held in `core/ledger.js`): `income.salary`, `income.bonus`, `income.db`, `income.sp`, `income.annuity`, `income.interest`, `contrib.employee`, `contrib.employer`, `contrib.sacrifice`, `tax.income`, `tax.ni`, `tax.trueup`, `spend.outgoings` (the whole table, including its Residential costs line), `spend.dated`, `spend.residential` (kept so names stay stable; no longer posted since stage 6), `route.surplus`, `fund.withdraw`, `dc.planned`, `dc.lumpSum`, `dc.annuityPurchase`, `isa.topup`, `growth`, `ltm.draw`, `ltm.interest`, `property.release`, `property.costs`, `unfunded`.

The **ledger** (`core/ledger.js`) opens with the input balances (not postings), applies postings, keeps balances, and checks every month: the change in internal balances equals external inflows minus outflows, and no internal account goes below zero except a liability. It rejects malformed postings (amount not above zero, unknown type, no owner). **Totals are net** (stage 3): a `growth` posting into an external account (a loss) and a `tax.*` posting out of an external account (a refund) subtract from that type's total, so growth and tax totals are net of losses and refunds. The lifetime mortgage no-negative-equity write-off is posted as `growth` into `household:ltm`. In **detail mode** it keeps every posting; in **summary mode** it keeps only running totals; the `record` phase keeps only year-end (March) and final rows.

### 3.5 State (changes month by month)
```
State {
  month, taxYear, ledger, rows,
  persons: { [id]: {
    ytd: { nonSavingsIncome, savingsIncome, taxableTotal, taxCharged, isaUsed, cashIsaUsed,
           contributions, sacrificed,
           regularNonSavings, regularSavings,   // income not from one-off items (first-year estimate, spec 4.2)
           pensionIncome },                     // DB, State Pension and annuity paid: not scaled in that estimate
           // isaUsed and cashIsaUsed start at the ISA used before the start
    lifetime: { lumpSumUsed },
    status: { retired, dcAccessed, dbStarted, spStarted, niStopped, annuity: { amount, refMonth } | null },
    refs: { db, sp }                         // reference months for uprating (spec 4.14)
  } },
  household: {
    facility: { open, principal, balance } | null, downsized, sold,
    markers: { cashGap: month|null, fundsExhausted: month|null, reserveBreach: month|null },   // reserveBreach only with the cash reserve on
    reserveBreachMonths: number,
    unfunded: { nominal, real }
  }
}
```

### 3.6 Result
```
Result {
  horizon, markers, unfundedTotal, warnings: [ { code, person?, month, detail } ], opening,
  monthly: [ row ]      // { month, taxYear, ages, priceIndex, balances, flows }, built in 'record'
  postings?: [ ... ]    // detail mode only
}
```
`output/annual.js` rolls `monthly` up to tax years; `output/csv.js` writes both CSVs; `output/headline.js` builds the headline text.

## 4. The monthly step

`engine/step.js` runs **named phases in a fixed order**. Each phase has the signature `(state, ctx) → Posting[]`. The step applies each phase's postings before the next phase runs, so later phases see updated balances. Phases not yet built are skipped. The order follows spec 7.5:

| # | Phase | Does | Spec |
|---|---|---|---|
| 1 | `startOfMonth` | Tax year rollover in April (reset ytd and ISA use, set uprating reference months) | 4.14, 4.8 |
| 2 | `events` | Runs each handler in `engine/events.js` for each person: `retirement`, `dcAccess` (lump sum, annuity purchase; until stage 15 neither if tax-free cash was already taken, a case stage 15 removes), `dbStart`, `statePensionStart` (status only: the income phase pays), and `equitySale` (an age-triggered downsize or full sale, once, on the younger person's age, never before 55) | 4.5–4.10 |
| 3 | `income` | Salary, bonus, DB, State Pension (from the start months in `ctx.pensions`), annuity (taxed, counted in `ytd.pensionIncome`), interest; employee and employer contributions. Exports `pensionsToCome` for the allowance fill | 4.3, 4.4, 4.7, 4.9, 4.12 |
| 4 | `plannedDrawdown` | Calls the drawdown strategy (allowance fill) each month, passing the income so far, the first-year "so far" figures and the pension income still to come | 4.5a |
| 5 | `tax` | PAYE-style provisional income tax (with the first-year estimate, which leaves pensions unscaled) and monthly NI per person. NI stops from the month containing the person's State Pension age (`rules/statePension`) | 4.2 |
| 6 | `cashPool` | Household net cash; surplus to the routing strategy, shortfall to the funding strategy (with the solver); the facility draw (`ltm.draw`); an automatic downsize or sale when a dry run still has an unmet amount, so the reserve is spent first; anything unmet to `ext:unfunded`; set markers (the facility limit counts as release still possible) (and, with the cash reserve on, order the tiers as in spec 4.16 and test the reserve after funding and routing; warning code `reserveBreach`) | 4.1, 4.13 |
| 7 | `growth` | Growth on every pot except taxable savings (its interest is income, phase 3), house growth, facility interest (`ltm.interest`) and the no-negative-equity write-off; stress overlay if present | 4.8, 4.10 |
| 8 | `yearEnd` | In March: tax true-up per person (a payment is funded through the funding strategy), then the ISA top-up | 4.2, 4.8 |
| 9 | `record` | Builds the month's row (and per-person figures) | 7.4 |

**Tax inside the solver.** The funding strategy needs the tax on a trial DC withdrawal. Rules are pure and take ytd figures as arguments, so the solver works on copies of the ytd figures and changes nothing until the final postings are applied.

**Inheritance tax** (stage 18) is read-only: `analysis/iht.js` works from a finished run and posts nothing.

**Events are handlers.** `engine/events.js` holds a list of `{ name, due(person, state, ctx), apply(person, state, ctx) → Posting[] }`. 11a adds a `death` handler (and transfer posting types) without touching the other phases.

**Horizon.** `engine/horizon.js` returns the start month, the end month and the number of months (v1: the end month is the month in which the younger person reaches the end age; it is not modelled, because the age is reached on the first of that month). 11a replaces it with per-person end months.

## 5. Extension points

| Point | Where | v1 implementations | Planned later |
|---|---|---|---|
| Drawdown strategy | `strategy/drawdown.js` | fillPersonalAllowance, savingsFirst | Fill basic-rate band; inheritance-tax-aware order |
| Funding order and sharing | `strategy/funding.js` + registry tiers | Five tiers, pro rata within a tier | Tax-aware sharing between spouses |
| Surplus routing | `strategy/routing.js` + registry order | Household rule (4.13) | Route to the lower-taxed spouse |
| Event handlers | `engine/events.js` | Retirement, DC access, DB, State Pension, NI stop, equity release | Death of one party (11a), partial retirement |
| Horizon | `engine/horizon.js` | Younger person's end age | Per-person end ages (11a) |
| Rules by tax year | `config/rules.js` + `core/ruleSets.js` | 2026/27 onward, freeze then index | Future Budgets; a Scottish rule set |
| Input defaults | `config/defaults.js` | One entry per optional input; statutory ones read from `rules.js` | Refresh-from-source option (spec 11) |
| Pot registry | `model/accounts.js` | Taxable, cash ISA, shares ISA, DC, house, LTM | General investment account, Lifetime ISA |
| Series and overlays | `core/series.js` | Constant, scenario band, market fall | Near-term inflation path, Monte Carlo paths |
| Analysis runners | `analysis/` | Band, stress, goal-seek, survival | Monte Carlo in a Web Worker |

A future need that does not fit one of these points should be raised with the owner before code is written, rather than solved with a one-off hook.

## 6. Conventions

- **Money:** JavaScript numbers in pounds at full precision. Round only in `output/`. Tests use tolerances (±£1 annual, ±1p monthly).
- **Time:** integer month index (`year × 12 + month − 1`) everywhere in `src/` except `ui/`. No `Date` objects in the engine. The default start date (first of next month) is worked out in the UI layer. An age is reached in the month containing the birthday; a day that does not exist in the month is the 1st of the next month (owner), so 29 February is 1 March in non-leap years and 31 September is 1 October.
- **Rates:** held as fractions. Annual inputs are converted once to monthly series in `core/series.js`; nothing else converts rates.
- **Modules:** ES modules, named exports only, no global state. JSDoc types on every exported function.
- **Errors:** invalid inputs are caught by `schema/validate.js` before a run. The engine throws only on broken invariants (a bug), with the month and account named.
- **Person ids:** `you` and `spouse`; the household is `household`.

## 7. Testing structure

- **Unit tests** per module (rules first: tax, NI, State Pension age, DB, annuity, moving costs).
- **Scenario fixtures:** JSON input files in `test/fixtures/` (single, couple, annuity, lifetime mortgage, full sale, cash gap), used by both the CLI and the engine tests. They use the raw (save-file) shape, so they double as save-file fixtures.
- **Invariant check** after every engine test run: ledger reconciliation, no negative asset balances, markers never earlier than their definition allows.
- **Regression:** zero-spouse equals single person; summary mode gives the same markers and year-end balances as detail mode.
- **Defaults:** every optional schema field has an entry in `config/defaults.js` and no entry is left over; statutory defaults equal the 2026-27 rules values.

## 8. Interface structure (from stage 9)

- One **store** holds the current inputs (schema-shaped, with override flags), the display basis and the last results.
- Flow: input change → `schema/validate` → `runModel(inputs)` → `analysis/*` → render. Render functions read only the store.
- **Screens (stage 15, spec 7.2):** the store holds the current `screen` (one of About you, Income, Outgoings, Savings, Assumptions, Results; the page opens on About you). Each input screen is built once by its own module under `ui/render/`, using one shared field builder (so ids, labels, hints, warnings, the "Newer default available" badge and the keep-focus-while-typing rule are written once) and a two-column You and Spouse layout. Every edit calls the same run as before; there is no Run button. The field placement table in spec 7.2 is the single source for which field is on which screen (**proposed:** held as data beside the schema so a test can check each field appears on exactly one screen).
- `runModel` (in `engine/run.js`) is an async call, so it can move to a Web Worker later with no change to the UI.
- Today's money and actual values are applied by `output/display.js` for every number shown or exported.

## 9. Performance budget

To be measured in stages 2 and 4, then checked in stage 10 (stage 1 skeleton, about 590 months: 2.5 ms detail, 0.6 ms summary):
- One detail run (one person, about 600 months): under 50 ms.
- One summary run: under 20 ms.
- The full what-if set (band, stress, two goal-seeks of about 25 runs each, survival lookup): under 1 second.

If a budget is missed, optimise inside a phase (for example a faster tax function); do not change the structure.
