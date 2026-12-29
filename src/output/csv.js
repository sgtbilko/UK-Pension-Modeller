// src/output/csv.js — annual and monthly CSV files (spec 4.11, 7.4, 10 "Exports"). Version 0.2, 22 December 2026 (stage 17: death runs leave the dead person's age blank). Earlier: v0.1 (stage 14).
// Pure functions: engine rows in, text out. The display basis is applied here, the same way as the on-screen table.
// Annual CSV: the on-screen columns (household totals, income tax by person), whole pounds. Monthly CSV: one row per month, wide;
// household columns, then per-person columns (You, Spouse) that add up to them exactly (each person's figure is rounded to the penny, the household figure is their sum).
import { columnsFor, yearTable } from './table.js';
import { inBasis } from './display.js';
import { ymOf } from '../core/clock.js';
import { CATEGORIES } from '../schema/inputs.js';

/** One CSV field. Text starting with = + - @ is prefixed so a spreadsheet does not read it as a formula (item names are user text). */
export function csvField(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '';
  let t = v == null ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`;
  return /[",\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
}
const line = (cells) => cells.map(csvField).join(',');

/** Whole pounds; a plain minus sign and no −0. */
const pounds = (n) => Math.round(n) || 0;
/** Pence, 2 decimal places as a number; no −0. */
const pence = (n) => Math.round(n * 100) / 100 || 0;

/** Annual CSV: the on-screen table's columns and labels, whole pounds, household totals. Ends with a newline. */
export function annualCsv(monthly, basis, death = null) {
  const rows = yearTable(monthly, basis, death);
  const columns = columnsFor(Object.keys(monthly[0].ages));
  const out = [line(columns.map((c) => c.label))];
  for (const r of rows) {
    out.push(line(columns.map((c) => (c.align === 'left' ? r[c.key] : pounds(r[c.key] ?? 0)))));
  }
  return `${out.join('\n')}\n`;
}

const PERSON_NAMES = { you: 'You', spouse: 'Spouse' };
const personName = (id) => PERSON_NAMES[id] ?? id;

// Per-person measures: flows from the person's own postings, then pot balances.
const flow = (type) => (r, id) => r.flowsByOwner?.[id]?.[type] ?? 0;
const sum = (...fns) => (r, id) => fns.reduce((s, f) => s + f(r, id), 0);
const drawn = (pot) => (r, id) => r.withdrawnByAccount?.[`${id}:${pot}`] ?? 0;
const bal = (pot) => (r, id) => r.balances[`${id}:${pot}`] ?? 0;

export const PERSON_MEASURES = [
  { label: 'Salary', get: flow('income.salary') },
  { label: 'Bonus', get: flow('income.bonus') },
  { label: 'DB pension', get: flow('income.db') },
  { label: 'State Pension', get: flow('income.sp') },
  { label: 'Annuity', get: flow('income.annuity') },
  { label: 'Savings interest', get: flow('income.interest') },
  { label: 'DC planned withdrawal', get: flow('dc.planned') },
  { label: 'DC shortfall withdrawal', get: drawn('dc') },
  { label: 'DC tax-free lump sum', get: flow('dc.lumpSum') },
  { label: 'Taxable savings drawn', get: drawn('taxable') },
  { label: 'Cash ISA drawn', get: drawn('cashIsa') },
  { label: 'S&S ISA drawn', get: drawn('sharesIsa') },
  { label: 'ISA top-up', get: flow('isa.topup') },
  { label: 'Income tax', get: sum(flow('tax.income'), flow('tax.trueup')) },
  { label: 'NI', get: flow('tax.ni') },
  { label: 'Employee contributions', get: flow('contrib.employee') },
  { label: 'Employer contributions', get: flow('contrib.employer') },
  { label: 'Salary sacrifice contributions', get: flow('contrib.sacrifice') },
  { label: 'Growth', get: flow('growth') },
  { label: 'Taxable savings balance', get: bal('taxable'), balance: true },
  { label: 'Cash ISA balance', get: bal('cashIsa'), balance: true },
  { label: 'S&S ISA balance', get: bal('sharesIsa'), balance: true },
  { label: 'DC pot balance', get: bal('dc'), balance: true },
];

const refs = (r, type) => r.refs?.[type] ?? {};

/**
 * Monthly CSV (spec 7.4). Columns: month, tax year, price index, each person's age; household outgoings by category
 * and dated items (one column per item); household flows; household totals of every per-person measure; then every
 * measure for each person.
 * @param {Object} inputs resolved inputs (people, household.datedItems)
 * @param {Object[]} monthly detail-mode rows from the engine
 * @param {'today'|'actual'} basis
 */
export function monthlyCsv(inputs, monthly, basis, death = null) {
  const ids = inputs.people.map((p) => p.id);
  const items = inputs.household.datedItems ?? [];
  const head = ['Month', 'Tax year', 'Price index', ...ids.flatMap((id) => [`${personName(id)} age (years)`, `${personName(id)} age (months)`])];
  head.push(...CATEGORIES.map((c) => `Outgoings: ${c.name}`), 'Outgoings total', 'Care costs',
    ...items.map((it) => `Dated item: ${it.name ?? it.id}`), 'Dated items total',
    'Surplus routed to savings', 'Property sale proceeds', 'Property moving costs', 'Lifetime mortgage drawn', 'Lifetime mortgage repaid',
    'Lifetime mortgage interest', 'Unfunded shortfall', 'Lifetime mortgage balance owed', 'House value',
    'House and lifetime mortgage growth');
  head.push(...PERSON_MEASURES.map((m) => `Household ${m.label}`));
  for (const id of ids) head.push(...PERSON_MEASURES.map((m) => `${personName(id)} ${m.label}`));

  const out = [line(head)];
  for (const r of monthly) {
    const k = (v) => pence(inBasis(v, r.priceIndex, basis));
    const { y, m } = ymOf(r.month);
    const kb = (v) => pence(inBasis(v, r.balancePriceIndex, basis)); // balances are month-end figures
    const hh = (type) => r.flows[type] ?? 0;
    const cells = [`${y}-${String(m).padStart(2, '0')}`, r.taxYear, Math.round(r.priceIndex * 1e6) / 1e6,
      ...ids.flatMap((id) => (death?.person === id && r.month >= death.month ? ['', ''] : [r.ages[id].years, r.ages[id].months]))];
    const cat = refs(r, 'spend.outgoings'), dated = refs(r, 'spend.dated');
    // Totals are the sums of the rounded columns beside them, so each group adds up exactly.
    const catCells = CATEGORIES.map((c) => k(cat[c.id] ?? 0)), itemCells = items.map((it) => k(dated[it.id] ?? 0));
    cells.push(...catCells, pence(catCells.reduce((a, b) => a + b, 0)), k(hh('spend.care')), ...itemCells, pence(itemCells.reduce((a, b) => a + b, 0)),
      k(hh('route.surplus')), k(hh('property.release')), k(hh('property.costs')), k(hh('ltm.draw')), k(hh('ltm.repay')),
      k(hh('ltm.interest')), k(hh('unfunded')),
      kb(-(r.balances['household:ltm'] ?? 0)), kb(r.balances['household:house'] ?? 0),
      k(r.flowsByOwner?.household?.growth ?? 0));
    // Each person's figure is rounded to the penny first; the household column is the sum of those, so the columns add up exactly.
    const perPerson = ids.map((id) => PERSON_MEASURES.map((ms) => (ms.balance ? kb : k)(ms.get(r, id))));
    cells.push(...PERSON_MEASURES.map((_, i) => pence(perPerson.reduce((s, col) => s + col[i], 0))));
    for (const col of perPerson) cells.push(...col);
    out.push(line(cells));
  }
  return `${out.join('\n')}\n`;
}
