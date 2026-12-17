#!/usr/bin/env node
// src/cli/run.js — command line: node src/cli/run.js inputs.json [--summary] → annual table as CSV on stdout,
// markers and warnings on stderr. Version 0.3, 13 December 2026 (stage 4).
import { readFileSync } from 'node:fs';
import { resolve } from '../schema/validate.js';
import { run } from '../engine/run.js';
import { annualCsv } from '../output/annual.js';
import { ymOf } from '../core/clock.js';

const [file, ...flags] = process.argv.slice(2);
if (!file) { console.error('Usage: node src/cli/run.js inputs.json [--summary]'); process.exit(2); }
const label = (m) => (m === null ? 'none' : `${ymOf(m).y}-${String(ymOf(m).m).padStart(2, '0')}`);
try {
  const inputs = resolve(JSON.parse(readFileSync(file, 'utf8')));
  const result = run(inputs, { mode: flags.includes('--summary') ? 'summary' : 'detail' });
  console.log(annualCsv(result.monthly));
  const { cashGap, fundsExhausted, reserveBreach } = result.markers;
  console.error(`cash gap: ${label(cashGap)}; funds exhausted: ${label(fundsExhausted)}; `
    + `reserve breached: ${label(reserveBreach)} (${result.reserveBreachMonths} months); `
    + `unfunded (today's money): ${Math.round(result.unfundedTotal.real)}`);
  for (const w of result.warnings.filter((x) => x.code === 'annualAllowance')) {
    console.error(`warning: ${w.person} contributions above the annual allowance in ${w.detail.taxYear}`);
  }
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
