# UK Retirement Model: Independent Review of Spec v0.16 and Build Plan v0.3

**Closed. This is a historical record.** The owner accepted its main points on 10 December 2026 and they were folded into specification v0.17. The specification is the current authority.

Review date: 10 December 2026. Reviewed against `UK-Retirement-Model-Spec.md` (v0.16) and `UK-Retirement-Model-Build-Plan.md` (v0.3).

The review uses three lenses: (1) an independent financial adviser specialising in late-career and retirement planning, (2) a mathematician and actuary looking at the modelling and economics, and (3) a senior developer or architect looking at efficiency and room for future change. Each recommendation is rated for **value** (how much it changes the conclusions a user would draw) and **cost** (build effort and run time), and given a priority:

- **A: decide before stage 0 or 1.** These are cheap now, expensive later, or they change what the engine must do.
- **B: add in v1 if cheap.** A small addition with clear value.
- **C: roadmap.** Real value, but cost or complexity puts it after the first build.
- **D: not recommended.** The cost is out of proportion to the gain.

Nothing here is decided. Under the owner's standing rule, every item is a proposal for the owner to accept or reject.

---

## 1. Executive summary

The spec is unusually thorough for a personal model. Tax, ISA and date conventions are well thought through, it has hand-checkable acceptance tests, and the engine and interface are kept apart. The main risks are not arithmetic. They are about **strategy, definitions and hidden precision**:

1. **The drawdown order wastes the personal allowance in the "gap years"** (between DC access at 57 and State Pension at 67). Spending savings and ISAs first while leaving the DC pot untouched leaves £12,570 a year of tax-free allowance unused, and the same pension money is later taxed at 20% or more on top of the State Pension. This biases the headline pessimistically, by an amount that matters (roughly £20k to £25k of tax for one person in a typical case, about double for a couple). A simple "fill the personal allowance from DC each year" rule fixes most of it at almost no cost. **(R1, priority A)**
2. **"Funds exhausted" has no rule for what happens after it, or for a cash gap while assets are still locked** (for example, savings running out at 56 while the DC pot is not accessible until 57, or before equity release is allowed at 55). The engine needs a defined "unfunded shortfall" state; otherwise balances go negative or the marker fires in a misleading way. **(R11, A)**
3. **The cumulative monthly tax method and the stub-year rule are under-specified.** Different reasonable readings give different monthly cash flows and could move the funds-exhausted month. A year-end true-up makes annual tax exact whichever in-year method is used. **(R12, R13, A)**
4. **Several defaults are optimistic or out of date:** DB starting at 57 with no reduction and full inflation linking; State Pension rising only with CPI (the 2027/28 rate is already above CPI, through the triple lock); a £20k ISA treated entirely as cash (the cash ISA limit is £12k for under-65s from April 2027); and salary sacrifice of the bonus free of NI (capped at £2k from April 2029). **(R5 to R8, mostly A)**
5. **A deterministic single path to a month-precise "age 83 and 4 months" overstates certainty.** A few cheap extras (best/central/worst scenarios, the chance of being alive at the exhaustion age, and a goal-seek for sustainable spending) add far more insight per millisecond than any refinement of the central path. Full Monte Carlo can wait, but the engine should take **rates as a path (a series by month), not constants**, from stage 1. **(R15 to R18, R22)**
6. **Architecture:** an integer month clock (to avoid JavaScript date and time-zone bugs), versioned rules by tax year, a posting ledger for reconciliation, a single input schema shared by the screens, the save file and the engine, and a lean spec (move the long change history out). All are cheap now and costly to retrofit. **(R22 to R28)**

The table in section 5 lists every recommendation with its value, cost and priority.

---

## 2. Lens 1: independent financial adviser (late-career and retirement planning)

### 2.1 Drawdown strategy and tax efficiency

**R1. Use the personal allowance every year (priority A, high value, low cost).**
The fixed order (taxable savings, then ISAs, then DC) is reasonable for liquidity but is not how an adviser would draw money. In the default case (retire at 55, DC access at 57, State Pension at 67), the person has no taxable income from 55 to 67 apart from savings interest. Each of those years wastes a personal allowance. Illustration: drawing about £16,760 a year from the DC pot without taking the lump sum up front (25% tax free, so £12,570 is taxable, which equals the personal allowance) takes roughly £168k out of the pension tax free over 57 to 67. Drawn later on top of a State Pension that already uses the whole allowance, that money bears at least 15% effective tax (20% on the 75% taxable part): roughly £25k for one person, about £50k for a couple, and more if later withdrawals reach 40%. These are illustrative figures and should be checked against the engine once it is built.
*Recommendation:* add a strategy option (the spec already plans strategy hooks) that **draws DC up to a target taxable income each tax year** (default: the personal allowance; optionally the top of the basic-rate band), even when savings could cover the spending, with any excess routed through the normal surplus rules into ISAs. For a couple, apply it per person, which also largely answers the "tax-aware sharing" item in the roadmap. Keep the current order as the default only if the owner prefers. This is a heuristic, not an optimiser (see D1).

**R2. The April 2027 inheritance tax change reverses the usual "spend the pension last" logic (priority C, with a note in v1).**
From April 2027 unused pension funds fall into the estate for inheritance tax. That strengthens the case for drawing DC earlier and keeping ISAs. Full inheritance tax modelling is rightly part of 11a, but the v1 app should say in its notes that the drawdown order is a modelling choice and not a recommendation.

**R3. Pro rata sharing between spouses ignores tax (priority B, through R1).**
Sharing a shortfall pro rata to balances is simple and transparent, but tax-blind. With R1 in place, most of the tax inefficiency goes away without changing the confirmed rule. Note that routing one person's lump sum into the other's ISA is **not** a fudge: gifts between spouses are exempt and the recipient can then subscribe to their own ISA. The spec could say that it is realistic.

**R4. Taking the 25% lump sum in one go moves money from a tax-free wrapper into taxed cash (priority B, note only).**
With the lump sum taken at access, anything above the remaining ISA allowance goes to taxable savings earning 3.5% (taxed), instead of staying in the pension at 5% (untaxed). The model will correctly show this as a cost. That is useful, but the app should point out the trade-off near the lump sum choice, because users tend to assume that taking the lump sum is always better. Phased crystallisation (taking the lump sum in stages) is the common middle ground. The "lump sum not taken" route (25% of each withdrawal tax free) approximates it well enough for v1.

### 2.2 Defaults and rules that look optimistic or out of date

**R5. DB pension: start age, reductions and indexation (priority A for the default, B for the inputs).**
- A DB start age that defaults to 57 with **no early-retirement reduction** materially overstates most DB pensions. Scheme normal pension ages are usually 60 to 67, and early retirement typically costs 3% to 6% for each year early. *Recommend:* add an input for the scheme's normal pension age (default 65), default the DB start age to it, and add an early-retirement reduction (% per year early, default about 4%, editable). Late retirement could use the same input later.
- **Revaluation and increases are not full CPI.** Statutory revaluation for deferred members is CPI capped at 5% (2.5% for service after 2009), and increases in payment are often limited price indexation (capped at 5% or 2.5%, with none on pre-1997 service). At 2.5% long-run inflation the cap rarely bites, but it matters in the near term (CPI is 3.6% now) and in any high-inflation scenario. *Recommend:* add a cap input for revaluation and for increases in payment (default "none", so current behaviour is kept until the owner decides).
- **Active DB members** keep building up benefits while working. The spec treats the DB amount as fixed and revalued, which fits a deferred member. *Recommend:* a note in the app, or a simple "accrual per year of further service" input (B).
- DB tax-free cash (commutation) is not modelled. That is acceptable for v1, but say so.

**R6. State Pension uprating (priority A, high value, trivial cost).**
The spec raises the State Pension with CPI. Under the triple lock it rises by the highest of earnings growth, CPI and 2.5%. The full new State Pension for 2027/28 has been announced at **£13,036.40**, about 3.9% above £12,547.60, which is well above CPI. Over 30 years, 0.5 points a year is a difference of about 16%. *Recommend:* a separate **State Pension uprating rate** input, defaulting to the salary growth assumption (3.0%), with "CPI only" available as a prudent alternative. Also:
- The default "full State Pension for everyone" should prompt the user to enter their gov.uk forecast. Many people, especially spouses with gaps in their National Insurance record, will not get the full amount.
- **New rule to verify in stage 0:** a "Pension Tax Allowance" was announced in October 2026 to stop people whose income is no more than the full new State Pension (£13,036.40 in 2027/28) paying tax on it. It mainly affects a spouse whose only income is the State Pension. The acceptance test "State Pension alone: tax £0" holds for 2026/27; from 2027/28 its expected value depends on this rule.

**R7. ISAs are treated as cash, but the cash ISA limit falls (priority A).**
From 6 April 2027 the **cash ISA limit for under-65s is £12,000** within the £20,000 total (the full £20,000 remains for those aged 65 and over, from the tax year in which they turn 65). One retailer article says the cut has been scrapped, but GOV.UK pages say otherwise, so confirm in stage 0. The model routes £20k a year into ISAs growing at the **cash** rate. Spec 4.8 says "each pot grows at its own rate input, with the cash rate as the default for both", but 3.2 and 5.2 list only one cash rate. That is an inconsistency to resolve. *Recommend:* either (a) an **ISA growth rate** input separate from the taxable cash rate (cheapest), or (b) cash ISA and stocks-and-shares ISA as two pots, with the £12k cash sub-limit below 65. Option (a) is enough for v1; option (b) is roadmap.

**R8. The salary sacrifice NI change from April 2029 (priority A, low cost).**
From 6 April 2029 only the first £2,000 a year of salary-sacrificed pension contributions is free of NI. Above that, employee NI is charged at 8% or 2%. The "bonus to pension" route currently assumes no NI. *Recommend:* put the £2,000 cap in the dated rules (`config.js`), charge employee NI on sacrificed amounts above it from 2029/30, and update the in-app explanation.

**R9. How contributions are made (priority B, low cost).**
The spec assumes "net pay" for all employee contributions. Many people are in **relief at source** schemes, where the amount shown on a payslip is 80% of what reaches the pot, or in **salary sacrifice** for regular contributions as well (saving 8% NI, subject to R8). A user who enters their payslip figure from a relief-at-source scheme understates their pot growth by 25%. *Recommend:* a per-person "contribution method" choice (net pay, relief at source, salary sacrifice), or at minimum clear help text saying "enter the gross amount reaching the pot".

**R10. Employee NI over State Pension age (priority A, trivial).**
Employee NI is not payable after State Pension age. If anyone's retirement age is after their State Pension age, NI must stop at that age. Also, NI is assessed per pay period (monthly) for employees, not annually, so an April bonus attracts NI at 2% on the part above the monthly upper earnings limit (£4,189) rather than at an annualised 8%. It is a small difference, but the spec should choose one method explicitly. Monthly per-period NI is more realistic and just as easy.

### 2.3 Outgoings, care and life events

- **Care costs** are spread evenly at £15k a year from 80 to 100. In reality care is lumpy: residential care often costs £50k to £80k or more a year, for an average of about 2 to 3 years. Spreading the cost over decades understates the risk of an early shock and overstates spending if no care is ever needed. *Recommend (C, with the roadmap's one-off expenses):* a **care-event scenario** (£X a year for N years from age Y), offered as a stress test alongside the smoothed default.
- **Couple outgoings:** the defaults are identical whether or not a spouse is included. Turning on the spouse switch should at least prompt the user to review the outgoings table (B, trivial).
- **Mortgages, one-off spends (cars, roof, gifts to children) and term-limited costs** are common at 50 to 60. The decade table cannot express "£800 a month until March 2031". *Recommend (B or C):* a simple list of dated items (amount, start, end, inflation-linked or not). It is a small engine change with high practical value, and the same structure later covers care events and debts.
- **Reference points:** consider showing the PLSA Retirement Living Standards (minimum, moderate and comfortable, for single people and couples) next to the outgoings table as a sanity check (B, data only).

### 2.4 Couples and the common end date

- Assuming both people are alive to the date the younger reaches 100 is **jointly very unlikely**. It overstates household spending in the late years, but also keeps two State Pensions and any single-life annuities running. The real-world couple risk is the **first death**: income falls (one State Pension, DB survivor pension often 50%, single-life annuity stops) while costs fall only about 25% to 35%. Deferring this to 11a is reasonable, but **the headline should carry a visible caveat** (B, trivial). Per-person end ages are the cheapest first step of 11a and the engine already allows for them.
- The older person may be modelled to an implausible age (for example 110 if 10 years older). The spec accepts this. A warning when the older person's end age exceeds about 105 is cheap.

### 2.5 Annuity choices

- The annuity is bought **in full at the DC access date**. At 57 that is usually poor value. Advisers more often recommend drawdown first and a partial annuity later (for example at 70 to 75, to cover essential spending). *Recommend (B, low cost):* an **annuity purchase age** input (default the access date) and a **% of the pot to annuitise** (default 100%). The rest stays in drawdown.
- **Annuity rates are fixed at today's rates for purchases years ahead.** Rates follow gilt yields and are near 18-year highs now. *Recommend (B):* a rate adjustment input (±%) shown in the Assumptions panel, and a note in the results.
- The rate table stops at 75. The spec needs a rule for ages above 75 (extrapolate or hold at 75) (A, trivial).

### 2.6 Equity release

- **The lifetime mortgage is one lump at a set loan-to-value.** Most products now are **drawdown lifetime mortgages**: interest is charged only on what has been drawn, and a reserve can be drawn later. Borrowing the maximum at once and holding it in taxable cash at 3.5% while the debt rolls up at 7% is a guaranteed loss and will make equity release look worse than it is. *Recommend (B, moderate value, low to moderate cost):* model the lifetime mortgage as a **facility drawn only to meet shortfalls**, up to the age-based maximum loan-to-value (which rises with age). It fits naturally as a fourth tier of the shortfall order.
- **Missing inputs:** the lifetime mortgage borrowing % is not listed in 3.0 or 3.2 (only the downsize % is), and **residential costs have no default**. Both need deciding (A).
- **Moving costs as a flat £10k** understate costs for a downsize in most of England: Stamp Duty Land Tax on the new home, plus agent fees of about 1% to 1.5% plus VAT, scale with price. *Recommend (B):* moving costs = fixed amount + % of sale price + SDLT on the purchase (the SDLT bands as dated rules).
- **The automatic trigger before 55:** if funds run out before the younger person is 55, a lifetime mortgage is not available. The spec needs a rule (wait until 55, or allow downsize and sale only) (A).

---

## 3. Lens 2: mathematical, modelling, economic and actuarial

### 3.1 Definitions the engine cannot do without

**R11. The unfunded shortfall state (priority A).**
The spec defines when "funds exhausted" first fires, but not:
1. **What happens to unmet outgoings.** Are they dropped (spending is cut to income), or carried as a negative balance or debt? The invariant "no balance goes negative" rules out the second unless there is an explicit shortfall account.
2. **A cash gap while assets still exist but are locked:** savings used up at 56 while the DC pot is not accessible until 57, or the house before 55. By the spec's definition this is *not* funds exhausted (the DC pot is not empty), yet there is an unfunded gap.
3. **Recovery:** funds can run out at 62 while a DB or State Pension arriving later covers spending again. Is the first month the headline?

*Recommend:* add a **"cumulative unfunded shortfall" account** (today's money), recorded per month, and three distinct outputs: (a) the first month of any unfunded gap, labelled as a **cash gap** if assets remain locked; (b) the first month of **funds exhausted** as defined now; (c) the **total unfunded amount** to the end age. Unmet spending is treated as not spent (no debt), and any later surplus is routed normally. This keeps the confirmed definition and closes the gaps. The automatic equity release trigger should key off (a) or (b) explicitly.

**R12. In-year tax method (priority A).**
"Tax due to date less tax already paid" is ambiguous. Against **full-year bands**, early months pay almost nothing and tax bunches late in the year. Against **pro-rated bands** (PAYE style), lumpy items (the April bonus, a large DC withdrawal, a lump sum month) are over-taxed in the month and refunded later. Either way the monthly cash flow, and so the exhaustion month, changes. *Recommend:* PAYE-style cumulative settlement with pro-rated bands (n/12) for monthly cash flow, **plus a March true-up** to the exact annual liability on the year's actual income. Annual tax is then exact, the section 10 tax tests hold on annual totals, and monthly flows look realistic. The cost is trivial.

**R13. Stub-year tax (priority A).**
"Full-year liability at the run rate × modelled months / 12" is fine for steady income but mis-taxes **one-off income in the stub** (a lump sum or a large DC withdrawal in February would be multiplied by four in the annualisation), and is unclear when income changes within the stub. *Recommend either:* (a) annualise only regular income and add one-offs without scaling; or, better and simpler, (b) ask for **"taxable income so far this tax year" and "tax paid so far"** per person (optional, defaulting to the run-rate estimate), mirroring the existing "ISA allowance used this year" input. Option (b) is more accurate and easier to explain.

**R14. One price index and an uprating rule (priority A).**
Several items mix monthly compounding with April steps: DB revalues until it starts and then steps in April; the State Pension is entered at its 2026/27 rate but the model starts in January 2027; thresholds are frozen until 2031 and then indexed. Without one rule there is a **double-counting risk**. For example, a DB pension starting in November revalued to that month, then given a full year's increase the next April, counts seven months of inflation twice. *Recommend:* hold one monthly price index I(t) (and an earnings index for salary-linked items). Define every inflation-linked amount as base × I(reference month) / I(start), where the reference month is the most recent uprating month, and state the convention for each item. The DB acceptance test (£11,887) then needs a stated start month and a tolerance.

### 3.2 Uncertainty: what is worth computing

A single deterministic path reporting "age 83 and 4 months" carries **false precision**. Sequence-of-returns risk (poor returns just after retirement) is the main driver of drawdown failure and is invisible in a constant-return model. The question is how much to spend on it.

| Option | What it adds | Estimated run cost (one run is likely 5 to 30 ms; measure in stage 1) | Verdict |
|---|---|---|---|
| **R15.** Three scenarios: pessimistic, central, optimistic (for example growth −2/0/+1 points, inflation +1/0/−0.5) shown as a band on the exhaustion age | Shows sensitivity instantly | 3 runs, under 0.1 s | **B: do it** |
| **R16.** A "market fall at retirement" stress (for example −25% on DC and stocks-and-shares ISA in the retirement month) | Captures sequence risk in the way people understand it | 1 extra run | **B: do it** |
| **R17.** Goal-seek: sustainable spending (scale the outgoings table until funds last to the end age) and earliest workable retirement age | The two questions users actually ask | about 20 to 30 runs by bisection, under 1 s | **B: high value** |
| **R18.** Survival odds: the chance of being alive at the exhaustion age (and, for a couple, of either being alive), from ONS cohort life tables | Puts "exhausted at 91" in context | one table lookup | **B: high value, tiny cost** |
| Monte Carlo (for example 1,000 paths, lognormal returns, perhaps stochastic inflation) giving a probability of success | Proper risk view | about 1,000 runs, perhaps 1 to 5 s in a Web Worker | **C: roadmap**, but **design for it now (R22)** |
| Stochastic mortality combined with Monte Carlo | Full actuarial view | 10× or more beyond Monte Carlo, with assumptions that are hard to explain | **D for this app** |

**R19. Link returns to inflation (priority B, low cost).**
The growth inputs are nominal and independent of inflation. If a user raises inflation to 4% and leaves the cash rate at 3.5%, they get permanently negative real cash returns, which is plausible for a while but not for 40 years, so the inflation sensitivity is distorted. *Recommend:* an option to enter growth as **"inflation + x%"** (a real margin), applied to cash, pension and house growth. The engine still runs in nominal terms.

**R20. A more coherent annuity price (priority C).**
Today's table ignores yield changes and mortality improvement, and approximates RPI-linked rates with the model's CPI. That last point is defensible because RPI is aligned to CPIH from 2030. A coherent alternative prices the annuity from a mortality table and a discount rate tied to the model's own assumptions. That costs moderate effort and needs a mortality table; for v1, R5's simple rate adjustment gives most of the value.

**R21. Smaller points.**
- **Statutory limits frozen in cash for 40 years.** £20,000 in 2066 is worth about £7,500 in today's money at 2.5% inflation. It is the owner's choice, but it materially limits ISA routing late in the projection. A "freeze until a set year, then index" option for each limit (as for the tax thresholds) would cost little (C).
- **Acceptance test correction:** "equity release can only extend, never shorten, the time to funds exhausted" does not hold for a **full sale** when residential costs exceed the table total, or for a **downsize** where the cash released is less than the moving costs. Restrict the test to the lifetime mortgage, or add those conditions.
- **The March ISA top-up and outgoings:** moving money from taxable savings to an ISA does not change the funds available (ISAs are drawn next anyway), so the rule "nothing moves if outgoings could not otherwise be met" has almost no effect. It is harmless, but the test wording should match the real behaviour: top up after the month's withdrawals, limited to the remaining taxable balance.
- **Rounding:** keep full precision in the engine and round only for display. Tests should use tolerances (±£1 annual, ±1p monthly).
- **Independent check:** besides the hand tests, have 2 or 3 full scenarios reproduced in a spreadsheet by a separate session that has not seen the engine. This is the best defence against an engine that "agrees with itself".

---

## 4. Lens 3: senior developer and architect

**R22. Rates and rules as time series from stage 1 (priority A, low cost now, high cost later).**
Every assumption (inflation, each growth rate, salary growth, State Pension uprating) should reach the engine as a **function of month** (or an array), even if v1 fills it with a constant. That unlocks the near-term inflation path, scenarios (R15), the market stress (R16) and Monte Carlo without an engine rewrite. In the same way, **tax and statutory rules should be versioned by tax year** (`rules.byTaxYear["2027-28"]` plus a stated rule for later years: "freeze until X, then index by CPI"). Many dated changes already apply: savings rates rise by 2 points in April 2027, the cash ISA sub-limit applies from April 2027, pensions enter inheritance tax from April 2027, the salary sacrifice NI cap applies from April 2029, the Pension Tax Allowance starts in 2027/28 and the threshold freeze ends in 2031. These are cleaner as data than as `if (year >= …)` scattered through the logic.

**R23. An integer month clock, no JavaScript Date objects in the engine (priority A).**
Use `monthIndex = year × 12 + (month − 1)` throughout. Dates of birth are held as {y, m, d}. Ages, State Pension age (to the month), tax years and the April and March events are all integer arithmetic. JavaScript `Date` parsing of "2027-01-01" is UTC while display is in local time (BST), a classic source of off-by-one-month errors around midnight and the clock changes. A 29 February birthday needs one stated rule.

**R24. A posting ledger (priority A, moderate cost, high value).**
Record each month's flows as **postings** (from account, to account, amount, type, owner) rather than ad hoc fields. Then:
- the reconciliation invariant ("nothing appears or disappears") becomes a one-line check;
- the annual table, the monthly CSV, per-person views and any later per-person screens are simple rollups;
- death transfers, inheritance tax and equity release draws in 11a are just new posting types.
For goal-seek and Monte Carlo, provide a **summary mode** that skips storing postings and keeps only running totals, for speed and memory.

**R25. One input schema (priority A).**
Define inputs once (field, type, range, default, scope per person or household, "as of" date, source) and **derive** from it the input forms, validation, the Assumptions panel, the save format and the migrations. Otherwise those five places drift apart, which is the commonest bug in apps of this kind. Detect "newer default available" by comparing a **default version id** rather than values alone.

**R26. A shortfall solver that always converges (priority A, trivial).**
Net cash from a gross DC withdrawal is strictly increasing (marginal rates, including the 60% taper zone, are below 100%), so **bisection** on the household gross amount is guaranteed to converge. For example: 40 iterations, a 1p tolerance and a hard cap. A naive fixed-point iteration can oscillate at band edges and in the taper. At roughly 600 months × 2 people × 40 iterations, that is about 50,000 tax evaluations per run, which is negligible. An analytic inverse over the piecewise-linear tax schedule is faster but more code; it is not worth it unless Monte Carlo is added.

**R27. Calculation and interface (priority B).**
- **Live recalculation** (debounced by about 200 ms) instead of a Run button: one run is fast, and seeing results move with each input is what makes a planning tool useful.
- A pure engine with serialisable inputs can move to a **Web Worker** later (for Monte Carlo) with no other change. Write it as ES modules usable by both Node tests and the browser, with `build.js` inlining them into one `<script type="module">`.
- **Golden-master tests:** store the full annual output of about 5 named scenarios (single, couple, annuity, lifetime mortgage, full sale) and fail on any unexplained change. Add **property tests** (random valid inputs: no negative balances, reconciliation holds, single-person and zero-spouse results match).

**R28. Process and documents (priority A, cost saving).**
- The spec opens with about 40 lines of version history and grows each round. Every stage reads its sections, and the build plan's own aim is to read as little as possible. *Recommend:* move the change history to `CHANGELOG.md`, keep the spec as current rules only, and give each section a stable anchor so `STATUS.md` can point at exact sections.
- Code stored as project text docs has no history or diffs. If a GitHub repository is available, keep the code there, with project docs for the spec and `STATUS.md`. If not, put a version and date header in each file and keep the previous artifact versions.
- **Contradictions to resolve in the spec:** the ISA growth rate (4.8 against 3.2 and 5.2); column relevance by "today's date" against "model start date" (3.1a, use the start date); 4.3 lists DB but not State Pension or annuity income while working (4.13 lists them); the 17-column table has no NI, employee contribution, lump sum, loan balance or cash-released columns (add at least the loan balance and NI); and the missing defaults and rules noted above (residential costs, lifetime mortgage borrowing %, annuity ages above 75, the trigger under 55).

---

## 5. Where the lenses conflict, and the balance proposed

| Tension | Adviser wants | Mathematician wants | Architect wants | Proposed balance |
|---|---|---|---|---|
| Tax-efficient drawdown | Optimised withdrawals per person | A proper optimiser (linear or dynamic programming) | Simple, testable rules | **Heuristic rules (fill the personal allowance or basic-rate band) behind a strategy hook (R1).** Likely to capture most of the benefit for a small fraction of the cost. A full optimiser is D. |
| Uncertainty | Plain stress tests | Monte Carlo | Fast, deterministic, testable | **Scenarios, a market-fall stress, goal-seek and survival odds now (R15 to R18); a path-based engine so Monte Carlo is a later add-on (R22).** |
| Annuity pricing | Realistic quotes | Mortality-based pricing | Lookup table | **Keep the table and add a rate adjustment; mortality pricing is C.** |
| Tax timing | Real PAYE behaviour | Exact annual liability | One simple rule | **PAYE-style in-year with a March true-up (R12).** |
| Lifetime mortgage | Drawdown facility | Correct compounding | Minimal new engine paths | **A facility as a fourth shortfall tier (B)**: it reuses the shortfall machinery. |
| Precision of the headline | Month and year | Ranges | Simple display | **Show the month, plus the scenario band and survival odds.** |
| Care costs | Lumpy care event | Probability-weighted cost | Keep the table | **Keep the smoothed default and add a care-event stress via dated items (C).** |

---

## 6. Recommendations by priority

| # | Recommendation | Lens | Value | Cost | Priority |
|---|---|---|---|---|---|
| R1 | Use the personal allowance (or basic-rate band) from DC each year, per person | Adviser | High | Low | **A** |
| R5 | DB normal pension age, early-retirement reduction, optional indexation caps | Adviser | High | Low | **A** (default) / B (caps) |
| R6 | Separate State Pension uprating rate (default salary growth); prompt for forecast; Pension Tax Allowance | Adviser | High | Trivial | **A** |
| R7 | ISA growth rate input; £12k cash ISA sub-limit under 65 from 2027 (verify) | Adviser | Medium | Low | **A** |
| R8 | £2,000 salary sacrifice NI cap from April 2029 | Adviser | Medium | Low | **A** |
| R10 | NI stops at State Pension age; choose per-period or annual NI | Adviser | Low to medium | Trivial | **A** |
| R11 | Unfunded shortfall account; cash gap against funds exhausted; total unmet | Maths | High | Low | **A** |
| R12 | PAYE-style in-year tax with a March true-up | Maths | Medium | Low | **A** |
| R13 | Stub year: optional income and tax so far this year | Maths | Medium | Low | **A** |
| R14 | One price index and a stated uprating rule (no double counting) | Maths | Medium | Low | **A** |
| R22 | Rates as time series; rules versioned by tax year | Architect | High (future) | Low now | **A** |
| R23 | Integer month clock | Architect | Medium (bug prevention) | Low | **A** |
| R24 | Posting ledger plus summary mode | Architect | High | Moderate | **A** |
| R25 | One input schema driving forms, validation, save file and migrations | Architect | High | Moderate | **A** |
| R26 | Bisection gross-up solver | Architect | Medium | Trivial | **A** |
| R28 | Lean spec (CHANGELOG), fix inconsistencies, add missing defaults and rules | Architect | Medium | Low | **A** |
| R9 | Contribution method: net pay, relief at source, salary sacrifice | Adviser | Medium | Low | B |
| R15 | Pessimistic, central and optimistic scenario band | Maths | High | Low | B |
| R16 | Market-fall-at-retirement stress | Maths | High | Low | B |
| R17 | Goal-seek: sustainable spending, earliest retirement | Adviser and maths | High | Low | B |
| R18 | Survival odds at the exhaustion age (ONS tables) | Maths | High | Low | B |
| R19 | Growth entered as inflation plus a margin | Maths | Medium | Low | B |
| R27 | Live recalculation, ES modules ready for a Worker, golden-master and property tests | Architect | Medium | Low | B |
| — | Annuity purchase age and % annuitised; rate adjustment; rule for ages above 75 | Adviser | Medium | Low | B (rule above 75: A) |
| — | Lifetime mortgage as a drawdown facility; missing lifetime mortgage and residential costs inputs; trigger under 55 | Adviser | Medium | Low to moderate | B (missing inputs: A) |
| — | Moving costs = fixed + % + SDLT | Adviser | Low to medium | Low | B |
| — | Dated items list (mortgage, one-offs, care event) | Adviser | High | Moderate | B/C |
| — | Couple caveat on the headline; prompt to review outgoings when the spouse is added | Adviser | Medium | Trivial | B |
| R2 | Inheritance tax on pensions affects drawdown order (note now; model in 11a) | Adviser | Medium | — | C |
| R20 | Mortality-based annuity pricing | Maths | Low to medium | Moderate | C |
| R21 | Index-after-freeze option for ISA, lump sum and annual allowances | Maths | Low to medium | Low | C |
| — | Monte Carlo probability of success | Maths | Medium to high | Moderate (1 to 5 s per run set) | C |
| D1 | Full drawdown optimiser | Maths | Small over R1 | High | **D** |
| D2 | Stochastic mortality combined with Monte Carlo | Maths | Small for this audience | High | **D** |
| D3 | Analytic inverse tax solver | Architect | Speed only | Moderate | **D** (unless Monte Carlo) |

---

## 7. Suggested next step

1. The owner goes through the **priority A** items. Under the standing rule these need explicit decisions, and they are best asked as one grouped question round, most impactful first: R1, R11, R5/R6, R12/R13, then the rest.
2. Fold the accepted items into **spec v0.17** (with the change history moved to `CHANGELOG.md`) and add the new verification items to stage 0: the Pension Tax Allowance; confirmation of the cash ISA sub-limit; the salary sacrifice cap; State Pension 2027/28; ONS life tables if R18 is accepted.
3. Add R22 to R26 to stage 1's scope in the build plan. They add perhaps 100 to 150 lines to stage 1 but remove rework from every later stage.
4. Add the B items as small stages after stage 10, or slot R15 to R18 into stage 6 (chart), since they are mostly presentation on top of extra runs.

## Sources checked for this review
- GOV.UK, salary sacrifice reform from 6 April 2029: https://www.gov.uk/government/publications/salary-sacrifice-reform-for-pension-contributions-effective-from-6-april-2029/salary-sacrifice-reform-for-pension-contributions
- GOV.UK, cash ISA limit reduction from 6 April 2027: https://www.gov.uk/government/publications/reduction-in-the-cash-individual-savings-account-isa-limit/cash-individual-savings-account-isa-limit-reduction
- GOV.UK, ISA reform 2027 factsheet: https://www.gov.uk/government/publications/fiscal-events-2026-factsheets/isa-reform-2027-anti-circumvention-rules-factsheet
- GOV.UK, Pension Tax Allowance explainer (State Pension £13,036.40 in 2027/28): https://www.gov.uk/government/publications/pension-tax-allowance-explainer/pension-tax-allowance-explainer
- CIPP, new pension tax allowance (28 Oct 2026): https://www.cipp.org.uk/resources/news/state-pension-amount-will-not-pay-tax.html
- Conflicting report that the cash ISA cut was scrapped (verify in stage 0): https://www.moneysupermarket.com/news/isa-changes-2027/

Other figures in this review (typical DB early-retirement reductions, care costs, statutory revaluation caps, illustrative tax savings) are general professional knowledge or the reviewer's calculations, not quoted sources. They should be confirmed in stage 0 if any are adopted as defaults.
