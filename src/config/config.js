// src/config/config.js — single entry point for all configuration data.
// Version 0.4, 13 December 2026 (stage 3: config version bumped for the indexation change in rules.js).
// Statutory rules, tables and life tables are stage 0 data. Defaults are in defaults.js. The loader that
// picks the rules for a tax year is core/ruleSets.js (stage 1).
import { SOURCES, RULES_BY_TAX_YEAR, LATER_YEARS, FIRST_EXPLICIT_YEAR } from './rules.js';
import { STATE_PENSION_AGE, SDLT, ANNUITY, LTV } from './tables.js';
import { LIFE_TABLES } from './lifeTables.js';
import { PERSON_DEFAULTS, HOUSEHOLD_DEFAULTS, DATED_ITEM_DEFAULTS } from './defaults.js';

export const CONFIG_VERSION = 'cfg-2026-12-21';

export const config = Object.freeze({
  version: CONFIG_VERSION,
  verifiedOn: '2026-12-10',
  sources: SOURCES,
  rules: { byTaxYear: RULES_BY_TAX_YEAR, laterYears: LATER_YEARS, firstExplicitYear: FIRST_EXPLICIT_YEAR },
  tables: { statePensionAge: STATE_PENSION_AGE, sdlt: SDLT, annuity: ANNUITY, ltv: LTV, lifeTables: LIFE_TABLES },
  defaults: { person: PERSON_DEFAULTS, household: HOUSEHOLD_DEFAULTS, datedItem: DATED_ITEM_DEFAULTS },
});
