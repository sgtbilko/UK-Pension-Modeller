// validation/build-cases.mjs — writes the settings files in validation/cases/ (docs/VALIDATION.md).
// Run: node validation/build-cases.mjs. Expected figures are NOT here: they are worked by hand in
// docs/VALIDATION.md and asserted in test/validation.test.js.
import { writeFileSync, mkdirSync } from 'node:fs';
import { buildSettingsFile } from '../src/schema/settingsFile.js';
import { DECADES, CATEGORIES } from '../src/schema/inputs.js';

const ZERO = { inflation: 0, salaryGrowth: 0, cash: 0, sharesIsa: 0, pension: 0, house: 0, ltm: 0 };
/** The whole yearly figure on the Household Bills line in every age column. */
const spending = (total) => Object.fromEntries(DECADES.map((d) => [d,
  Object.fromEntries(CATEGORIES.map((c) => [c.id, c.id === 'bills' ? total : 0]))]));
const BORN = { y: 1970, m: 6, d: 15 };
const person = (id, over = {}) => ({ id, dob: BORN, sex: id === 'you' ? 'male' : 'female', isaUsedThisYear: 0,
  statePension: { amount: 0 }, ...over });

function file(name, { household = {}, rates = {}, spend = 0, people }) {
  const raw = { household: { startMonth: { y: 2027, m: 4 }, reserve: { mode: 'off' }, care: { enabled: false }, rates: { ...ZERO, ...rates },
    outgoingsTable: spending(spend), includeSpouse: people.length > 1, ...household,
    equityRelease: { downsize: false, ...household.equityRelease } }, people };
  // A fixed saved date, so rebuilding does not change the files.
  const saved = buildSettingsFile({ raw }, new Date(Date.UTC(2026, 11, 24, 12)));
  writeFileSync(new URL(`./cases/${name}.json`, import.meta.url), `${JSON.stringify(saved, null, 2)}\n`);
}

mkdirSync(new URL('./cases/', import.meta.url), { recursive: true });
const cashOnly = { savings: { cashIsa: 240000 }, work: { retireAge: 57 } };
file('V01-cash-no-growth', { spend: 24000, people: [person('you', cashOnly)] });
file('V02-cash-growth', { spend: 24000, rates: { cash: 0.03 }, people: [person('you', cashOnly)] });
file('V03-growth-equals-inflation', { spend: 24000, rates: { cash: 0.03, inflation: 0.03 }, people: [person('you', cashOnly)] });
file('V04-cash-reserve', { spend: 40000, household: { reserve: { mode: 'amount', amount: 50000 } },
  people: [person('you', { savings: { taxable: 20000, cashIsa: 80000, sharesIsa: 30000 }, work: { retireAge: 57 } })] });
file('V05-pension-drawdown-tax', { spend: 30000, household: { strategy: { drawdown: 'savingsFirst' } },
  people: [person('you', { dc: { pot: 900000 }, work: { retireAge: 57 } })] });
file('V06-fill-personal-allowance', { people: [person('you', { dc: { pot: 500000 }, work: { retireAge: 57 } })] });
file('V07-saving-while-working', { spend: 20000,
  people: [person('you', { work: { salary: 50000, eeContrib: 5000, erContrib: 5000, retireAge: 70 } })] });
file('V08-higher-rate-tax', { spend: 20000, people: [person('you', { work: { salary: 60000, retireAge: 70 } })] });
file('V09-allowance-taper', { spend: 20000, people: [person('you', { work: { salary: 110000, retireAge: 70 } })] });
file('V10-db-revaluation', { rates: { inflation: 0.025 },
  people: [person('you', { dob: { y: 1969, m: 4, d: 15 }, db: { amount: 10000, npa: 65, startAge: 65 }, work: { retireAge: 65 } })] });
file('V11-db-early', {
  people: [person('you', { dob: { y: 1969, m: 4, d: 15 }, db: { amount: 10000, npa: 65, startAge: 60 }, work: { retireAge: 60 } })] });
file('V12-state-pension', {
  people: [person('you', { dob: { y: 1969, m: 4, d: 15 }, statePension: { amount: 12547.6 }, work: { retireAge: 60 } })] });
file('V13-annuity', {
  people: [person('you', { dc: { pot: 100000, method: 'annuity', annuityType: 'level' }, work: { retireAge: 65 } })] });
file('V14-downsize', { household: { house: { value: 400000 },
  equityRelease: { downsize: true, downsizeTrigger: 'age', downsizeAge: 60, downsizePct: 0.6, movingCosts: { fixed: 5000, pct: 0.015 } } },
  people: [person('you', { savings: { taxable: 10000 }, work: { retireAge: 57 } })] });
file('V15-inheritance-tax', { household: { house: { value: 500000 }, iht: { otherAssets: 100000, descendants: true } },
  people: [person('you', { death: { age: 80 }, work: { retireAge: 57 } })] });
file('V16-two-taxpayers', { spend: 20000, people: [
  person('you', { work: { salary: 12570, retireAge: 70 } }), person('spouse', { work: { salary: 60000, retireAge: 70 } })] });
file('V17-income-gap', { spend: 24000, people: [person('you', { work: { retireAge: 60 } })] });
