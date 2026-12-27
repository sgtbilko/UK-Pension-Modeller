// test/taxAudit.test.js — income tax for every full tax year against a calculator written here from the HMRC rules,
// sharing no code with the app (owner's tax review, 27 December 2026). Model starts in April, so no part year.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from '../src/schema/validate.js';
import { run, buildContext } from '../src/engine/run.js';

// Independent annual calculator, written from the HMRC rules (not from the app's code).
function annualTax(ns, sav, y, idx) {
  const PA0=12570*idx, BRB=37700*idx, ADD=125140*idx, TAPER=100000*idx;
  let pa=Math.max(0, PA0-Math.max(0,ns+sav-TAPER)/2);
  const nsT=Math.max(0,ns-pa), sT=Math.max(0,sav-Math.max(0,pa-ns));
  const rates= y>=2027?[.24,.44,.49]:[.2,.4,.45];
  const slice=(lo,hi,a,b)=>Math.max(0,Math.min(hi,b)-Math.max(lo,a));
  let tax=slice(0,nsT,0,BRB)*.2+slice(0,nsT,BRB,ADD)*.4+slice(0,nsT,ADD,1e18)*.45;
  const total=nsT+sT;
  const psa= total>ADD?0: total>BRB?500*idx:1000*idx;
  const srs=Math.max(0,5000*idx-nsT);
  const free=Math.min(sT,srs+psa);
  const from=nsT+free;
  tax+=slice(from,total,0,BRB)*rates[0]+slice(from,total,BRB,ADD)*rates[1]+slice(from,total,ADD,1e18)*rates[2];
  return tax;
}
let seed = 1;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = (a) => a[Math.floor(random() * a.length)];

/** A random household; contributions never exceed salary. */
function household(i) {
  seed = ((i * 7919 + 13) % 2147483646) + 1;
  for (let k = 0; k < 5; k++) random();
  const person = (id) => {
    const salary = pick([0, 9000, 20000, 48000, 90000, 115000, 200000]);
    return {
      id, dob: { y: 1968 + Math.floor(random() * 8), m: 1 + Math.floor(random() * 12), d: 15 }, sex: pick(['male', 'female']), isaUsedThisYear: 0,
      savings: { taxable: pick([0, 5000, 50000, 300000, 2000000]), cashIsa: pick([0, 20000]), sharesIsa: pick([0, 50000]) },
      dc: { pot: pick([0, 50000, 400000, 2000000]), takeLumpSum: pick([true, false]), method: pick(['drawdown', 'drawdown', 'annuity']) },
      work: { salary, eeContrib: salary ? pick([0, 2000]) : 0, erContrib: pick([0, 3000]), bonus: pick([0, 0, 20000]), bonusToPension: pick([0, 0.5]), retireAge: pick([60, 66, 68, 70]) },
      db: { amount: pick([0, 0, 8000, 40000]), npa: pick([60, 65]), startAge: 65 }, statePension: { amount: pick([0, 12547.6]) },
    };
  };
  const raw = { household: { startMonth: { y: 2027, m: 4 } }, people: [person('you')] };
  if (i % 2) { raw.household.includeSpouse = true; raw.people.push(person('spouse')); }
  return raw;
}

test('income tax: every full tax year matches the separate calculator, person by person', () => {
  let checked = 0, years = 0;
  for (let i = 0; checked < 40; i++) {
    const inputs = resolve(household(i));
    const result = run(inputs), { index } = buildContext(inputs);
    checked++;
    const totals = new Map(), used = {};
    for (const p of result.postings) {
      if (p.owner === 'household') continue;
      const year = Math.floor((p.month - 3) / 12), key = `${p.owner}:${year}`;
      const t = totals.get(key) ?? { pay: 0, savings: 0, tax: 0, year }; totals.set(key, t);
      const person = inputs.people.find((q) => q.id === p.owner);
      if (['income.salary', 'income.bonus', 'income.db', 'income.sp', 'income.annuity'].includes(p.type)) t.pay += p.amount;
      if (p.type === 'contrib.employee') t.pay -= p.amount;
      if (p.type === 'income.interest') t.savings += p.amount;
      if (p.type === 'dc.lumpSum') used[p.owner] = (used[p.owner] ?? 0) + p.amount;
      if (p.type === 'dc.planned' || (p.type === 'fund.withdraw' && p.from.endsWith(':dc'))) {
        const left = person.dc.takeLumpSum ? 0 : Math.max(0, 268275 - (used[p.owner] ?? 0));
        const free = Math.min(p.amount * 0.25, left);
        used[p.owner] = (used[p.owner] ?? 0) + free;
        t.pay += p.amount - free;
      }
      if (p.type === 'tax.income' || p.type === 'tax.trueup') t.tax += p.to === 'ext:tax' ? p.amount : -p.amount;
    }
    for (const [key, t] of totals) {
      if (!result.monthly.some((r) => r.month === (t.year + 1) * 12 + 2)) continue; // no March: a cut-off year
      const scale = t.year >= 2031 ? index.price.at(t.year * 12 + 3) / index.price.at(2031 * 12 + 3) : 1;
      const want = annualTax(t.pay, t.savings, t.year, scale);
      assert.ok(Math.abs(want - t.tax) <= 1, `household ${i} ${key}: charged ${t.tax.toFixed(2)}, expected ${want.toFixed(2)}`);
      years++;
    }
  }
  assert.ok(years > 1500, `${years} person-years`);
});
