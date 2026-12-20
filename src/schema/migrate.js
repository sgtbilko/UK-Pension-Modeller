// src/schema/migrate.js — settings file format versions and migrations (spec 7.6; architecture 3.1).
// Version 0.1, 19 December 2026 (stage 13).
// Every settings file carries a format version. Each app version holds the migrations that upgrade older formats
// one step at a time. Fields are only ever added; a renamed field is handled here, never by reusing a name.
// Format 1 is the first format (owner, 19 December 2026: no earlier file was ever released, so there is no
// version 0 migration). The table is empty until a later format needs one.
//
// A migration is a function (file) => ({ file, notes }) that takes a format N file (already a copy) and returns
// a format N+1 file with a note for each change it made. It is keyed by N.

export const FORMAT_VERSION = 1;

/** from-version → migration. Empty at format 1. */
export const MIGRATIONS = {};

/**
 * Upgrades a parsed file to `target`, one step at a time.
 * @returns {{file:Object, notes:string[], newer:boolean} | {error:string}}
 *   newer: the file was saved by a newer format than this app knows; it is returned as it is, for a best-effort load.
 */
export function migrate(file, migrations = MIGRATIONS, target = FORMAT_VERSION) {
  let v = file.formatVersion;
  if (!Number.isInteger(v) || v < 0) return { error: 'The file has no valid format version.' };
  if (v > target) return { file, notes: [], newer: true };
  const notes = [];
  let cur = file;
  while (v < target) {
    const step = migrations[v];
    if (typeof step !== 'function') return { error: `This file is in format version ${v}, which this version of the app cannot upgrade.` };
    const out = step(structuredClone(cur));
    cur = out.file;
    notes.push(...(out.notes ?? []).map((n) => `Format ${v} to ${v + 1}: ${n}`));
    v += 1;
    cur.formatVersion = v;
  }
  return { file: cur, notes, newer: false };
}
