// src/core/ruleSets.js — config loader: the rule set for a tax year (spec 4.2, 4.14, 6). Version 0.1, 11 December 2026 (stage 1).
import { monthIndex } from './clock.js';

const get = (o, path) => path.split('.').reduce((a, k) => a[k], o);
const set = (o, path, v) => { const ks = path.split('.'); const last = ks.pop(); ks.reduce((a, k) => a[k], o)[last] = v; };
const startYear = (label) => Number(label.slice(0, 4));

/**
 * Returns rules(taxYearLabel) → RuleSet. Explicit years come straight from config. Later years copy
 * the last explicit year and multiply each indexed field by I(April of the tax year) / I(April 2031);
 * flat fields stay as they are. No rounding (none specified).
 * @param {{rules: {byTaxYear:Object, laterYears:Object, firstExplicitYear:string}}} cfg
 * @param {{at:(m:number)=>number}} priceIndex
 */
export function makeRules(cfg, priceIndex) {
  const { byTaxYear, laterYears, firstExplicitYear } = cfg.rules;
  const cache = new Map();
  return function rules(label) {
    if (cache.has(label)) return cache.get(label);
    let r = byTaxYear[label];
    if (!r) {
      const y = startYear(label);
      if (y < startYear(firstExplicitYear)) throw new Error(`No tax rules before ${firstExplicitYear} (asked for ${label})`);
      if (y < startYear(laterYears.indexFrom)) throw new Error(`No tax rules for ${label}`);
      const base = laterYears.indexBaseMonth;
      const factor = priceIndex.at(monthIndex(y, 4)) / priceIndex.at(monthIndex(base.y, base.m));
      r = JSON.parse(JSON.stringify(byTaxYear[laterYears.copyFrom]));
      r.taxYear = label;
      r.indexFactor = factor;
      for (const path of laterYears.indexed) set(r, path, get(r, path) * factor);
    }
    cache.set(label, r);
    return r;
  };
}
