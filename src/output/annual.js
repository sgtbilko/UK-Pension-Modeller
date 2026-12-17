// src/output/annual.js — annual table from monthly rows (spec 4.1, 7.4). Version 0.1, 11 December 2026 (stage 1).
// Minimal for the command line: year-end balances by pot type (household totals) and annual flows by type.
// Rounding happens here only. Today's-money display is added with output/display.js (stage 9).

const POTS = ['taxable', 'cashIsa', 'sharesIsa', 'dc', 'house', 'ltm'];

/** @returns {Array<{taxYear:string, ages:Object, balances:Object, flows:Object}>} */
export function annualRows(monthly) {
  const years = new Map();
  for (const r of monthly) {
    const y = years.get(r.taxYear) ?? { taxYear: r.taxYear, flows: {} };
    y.ages = r.ages;
    y.balances = Object.fromEntries(POTS.map((t) => [t,
      Object.entries(r.balances).filter(([id]) => id.endsWith(`:${t}`)).reduce((s, [, v]) => s + v, 0)]));
    for (const [k, v] of Object.entries(r.flows)) y.flows[k] = (y.flows[k] ?? 0) + v;
    years.set(r.taxYear, y);
  }
  return [...years.values()];
}

/** CSV with year-end ages (years at the last month) and balances rounded to £1. */
export function annualCsv(monthly) {
  const rows = annualRows(monthly);
  const ids = Object.keys(rows[0]?.ages ?? {});
  const flowTypes = [...new Set(rows.flatMap((r) => Object.keys(r.flows)))].sort();
  const head = ['taxYear', ...ids.map((id) => `age_${id}`), ...POTS, ...flowTypes];
  const lines = rows.map((r) => [r.taxYear, ...ids.map((id) => r.ages[id].years),
    ...POTS.map((t) => Math.round(r.balances[t])), ...flowTypes.map((t) => Math.round(r.flows[t] ?? 0))].join(','));
  return [head.join(','), ...lines].join('\n');
}
