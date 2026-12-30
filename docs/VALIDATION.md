# Validating the results

Version 0.4, 30 December 2026. This pack checks the model against figures that can be worked out without it.

## How to check a case yourself

1. Open the app and choose **Load settings** in the header.
2. Pick a file from `validation/cases/`.
   From May 2027 the app moves a past start month to next month and says so: set **Model start month** (on Assumptions) back to **April 2027** after loading. Until you do, a case may show an error such as "retirement must be after the model start month"; this is expected.
3. Compare the figure below with **Results**, or with the monthly CSV. The funds-exhausted month is on the first scenario tile, the unmet total is under **Scenarios → Scenario detail**, and pots and tax are in **Year by year**.

Some cases also show warnings the table does not mention (V05 shows an income gap and a cash gap, because the pension is still locked in its first two months). These are expected.

All cases have the home and care plan and the downsize switched off (V14 switches the downsize on). All cases start in April 2027, use one person born on 15 June 1970 unless stated, and set every growth and inflation rate to 0% unless stated, so **today's money and actual values are the same**. Spending is a single yearly figure on the Household Bills line. The same figures are asserted automatically by `test/validation.test.js`.

`node validation/build-cases.mjs` rebuilds the files.

## The cases

| Case | Set-up | Expected | Working |
|---|---|---|---|
| V01 | £240,000 in cash ISAs; £2,000 a month spending; no pay | Funds exhausted April 2037; £796,000 unmet to the end | 240,000 ÷ 2,000 = 120 months. 518 months in all, so 398 × £2,000 unmet |
| V02 | As V01 with 3% cash growth | Funds exhausted February 2039 | Monthly rate i = 1.03^(1/12) − 1. Spend then grow, so months = −ln(1 − 240,000·i ÷ (2,000·(1+i))) ÷ ln(1+i) = 142.04 |
| V03 | As V01 with 3% cash growth and 3% inflation | Funds exhausted April 2037 | Growth only keeps pace with prices, so it is V01 again |
| V04 | £20,000 savings, £80,000 cash ISA, £30,000 shares ISA; £40,000 a year spending; £50,000 reserve | Reserve breached April 2029; funds exhausted July 2030 | £3,333.33 a month. £100,000 cash less £50,000 reserve = 15 months, then £30,000 shares = 9 months: month 25 breaches. £130,000 ÷ £3,333.33 = 39 months |
| V05 | £900,000 pension only, savings-first; £30,000 spending | 2028-29: £32,336.47 drawn, £2,336.47 tax | 25% of each withdrawal is tax free. Net = G − 20% × (0.75G − 12,570) = 0.85G + 2,514 = 30,000 |
| V06 | £500,000 pension, fill personal allowance, no spending | 2028-29: £16,760 drawn, no tax | 12,570 ÷ 0.75 |
| V07 | £50,000 salary; £5,000 + £5,000 contributions; £20,000 spending; retires 2040 | 2027-28: tax £6,486, NI £2,993.92, £15,520.08 saved. Pension £100,000 in March 2037 | (45,000 − 12,570) × 20%. NI each month (4,166.67 − 1,048) × 8%. Saved: 50,000 − 5,000 − tax − NI − 20,000 |
| V08 | £60,000 salary | 2027-28: tax £11,432, NI £3,210 | 37,700 × 20% + 9,730 × 40%. NI monthly: 3,141 × 8% + 811 × 2% |
| V09 | £110,000 salary | 2027-28: tax £33,432, NI £4,210 | Allowance 12,570 − 5,000 = 7,570. 37,700 × 20% + 64,730 × 40% |
| V10 | Born April 1969; DB £10,000 from 65; 2.5% inflation | £11,886.86 a year from April 2034 | 10,000 × 1.025^7 |
| V11 | Born April 1969; DB £10,000, normal age 65, taken at 60 | £8,000 a year from April 2029 | 5 years × 4% = 20% reduction |
| V12 | Born April 1969; State Pension £12,547.60 | Starts April 2036; no tax | State Pension age 67; below the £12,570 allowance |
| V13 | £100,000 pension, level annuity, retires at 65 (June 2035) | £25,000 lump sum; £6,132 a year annuity | 75,000 × 8,176 ÷ 100,000 (age 65 single level rate) |
| V14 | £400,000 home; downsize to 60% at age 60 | June 2030: £160,000 released, £13,300 costs | £5,000 + 1.5% × 400,000 + Stamp Duty on £240,000 (2% × 115,000 = 2,300) |
| V15 | £500,000 home, £100,000 other assets, dies at 80, children inherit | Inheritance tax £40,000 | (600,000 − 325,000 − 175,000) × 40% |
| V16 | Couple: salaries £12,570 and £60,000 | 2027-28 tax: £0 and £11,432 (monthly CSV) | Each person is taxed separately |
| V17 | No pay, no savings, retires at 60; £24,000 spending | Income gap warning for £76,000 | 38 months before June 2030 × £2,000 |

## Checks on random households

`test/properties.test.js` runs 80 fixed random households and requires:

- no pot ever goes below zero;
- swapping You and Spouse changes the household's unmet spending by no more than £100;
- spending 5% less never leaves more spending unmet, with equity release off.

**Two things that do not always hold, by design:**

- **Retiring later can be worse** for someone with little or no salary, because the pension stays locked until retirement (spec 4.5). The income gap warning (spec 4.1a) flags the case where this bites before retirement.
- **More savings can be slightly worse** with the automatic lifetime mortgage, because a later first draw gives a higher limit, more borrowing and interest. Accepted by the owner (spec 4.20), and said beside the setting.

## Statutory figures checked against official sources, 24 December 2026

| Figure | Result | Source |
|---|---|---|
| Personal allowance £12,570, basic band £37,700 for 2027/28; NI thresholds | Match | [CIPP, Budget 2026](https://www.cipp.org.uk/resources/news/frozen-thresholds-continue-to-drive-fiscal-drag.html) |
| NI monthly thresholds £1,048 and £4,189 | Match | [GOV.UK NI rates](https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions) |
| Stamp Duty bands | Match | [GOV.UK Budget 2026 Annex A](https://www.gov.uk/government/publications/budget-2026-overview-of-tax-legislation-and-rates-ootlar/annex-a-rates-and-allowances) |
| Inheritance tax £325,000, £175,000, £2m, fixed to April 2031 | Match | [GOV.UK thresholds](https://www.gov.uk/government/publications/inheritance-tax-thresholds/inheritance-tax-thresholds) |
| New State Pension £241.30 (2026/27), £250.70 (2027/28, proposed) | Match | [DWP 2027/28 rates](https://assets.publishing.service.gov.uk/media/6af3064dd6f102e67326eb1b/benefit_and_pension_rates_27_28.pdf) |
| Savings tax 24/44/49% from 2027/28 | Match; still to be legislated | [GOV.UK measure](https://www.gov.uk/government/publications/income-tax-changes-to-tax-rates-for-property-and-savings-income/income-tax-changes-to-tax-rates-for-property-and-savings-income) |
| Annual allowance £60,000, lump sum allowance £268,275 | Match | [GOV.UK pension rates](https://www.gov.uk/government/publications/rates-and-allowances-pension-schemes/pension-schemes-rates) |
| Cash ISA limit stays £20,000 | Match | [GOV.UK Budget 2026](https://www.gov.uk/government/publications/budget-2026-overview-of-tax-legislation-and-rates-ootlar/budget-2026-overview-of-tax-legislation-and-rates-ootlar) |

Not rechecked: annuity rates, lifetime mortgage limits, life tables, State Pension age table, savings allowances.

**Observation:** the default State Pension is the 2026/27 figure (£12,547.60), uprated by the model's inflation rate. From April 2027 the announced figure is £13,036.40 (3.9% higher). Enter your own forecast on Income if it matters.

## Checks you can make outside the model

Take your own figures for one year and compare with: the GOV.UK [Income Tax estimate](https://www.gov.uk/estimate-income-tax), your State Pension forecast and age (gov.uk/check-state-pension), the GOV.UK Stamp Duty calculator, and your latest payslip and pension statements.
