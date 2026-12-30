// src/ui/store.js — the one store (architecture 8). Version 0.7, 25 December 2026 (stage 20). Earlier: v0.6, 22 December 2026 (stage 17: death runs and the view switch). Earlier: v0.5, 21 December 2026 (stage 15: six screens, no collapsible cards or panel). Earlier: v0.4 (stage 13: save, load, pinned older defaults, update to current defaults), v0.3 (stage 11), v0.2 (stage 10), v0.1 (stage 9).
// Holds the raw (save-file shaped) inputs, the display basis, the last results and the current screen.
// Flow: input change → validate → run → render. Render functions read only the store.
import { validate, resolve, getPath, setPath } from '../schema/validate.js';
import { runModel } from '../engine/run.js';
import { incomeGap } from '../output/incomeGap.js';
import { buildHeadline, deathTiles, ihtView } from '../output/headline.js';
import { yearTable } from '../output/table.js';
import { annualCsv, monthlyCsv } from '../output/csv.js';
import { homeCareView } from '../output/homeCare.js';
import { chartData } from '../output/chart.js';
import { runWhatIf } from '../analysis/whatif.js';
import { deathRuns } from '../analysis/death.js';
import { inheritanceTaxRuns } from '../analysis/iht.js';
import { config } from '../config/config.js';
import { relevantBands } from '../output/bands.js';
import { screenOf } from './placement.js';
import { buildSettingsFile, loadSettings, settingsFileName, trackedFor } from '../schema/settingsFile.js';

/** The illustrative couple of the approved mockup (owner, 18 December 2026). Sex, ISA used and the 5% / 10% split of contributions are my choices. */
export const EXAMPLE = {
  household: { startMonth: { y: 2027, m: 1 }, house: { value: 400000 }, includeSpouse: true },
  people: [
    { id: 'you', dob: { y: 1976, m: 6, d: 15 }, sex: 'male', isaUsedThisYear: 0,
      savings: { taxable: 60000, cashIsa: 30000, sharesIsa: 30000 }, dc: { pot: 250000 },
      work: { salary: 66000, eeContrib: 3300, erContrib: 6600, retireAge: 55 } },
    { id: 'spouse', dob: { y: 1980, m: 3, d: 10 }, sex: 'female', isaUsedThisYear: 0,
      savings: { taxable: 0, cashIsa: 10000, sharesIsa: 10000 }, dc: { pot: 130000 },
      work: { salary: 58000, eeContrib: 2900, erContrib: 5800, retireAge: 60 } },
  ],
};

/** First of next month, as the default start (spec 3.1; worked out here because the engine has no clock). */
export function defaultStart(now = new Date()) {
  const idx = now.getFullYear() * 12 + now.getMonth() + 1;
  return { y: Math.floor(idx / 12), m: (idx % 12) + 1 };
}

export const blankInputs = (now) => ({
  household: { startMonth: defaultStart(now), includeSpouse: false },
  people: [{ id: 'you' }, { id: 'spouse' }],
});

export function createStore(now = new Date()) {
  const s = {
    raw: blankInputs(now), basis: 'today',
    touched: new Set(), errors: [], status: 'blank', results: null, message: null,
    chartTab: 'assets', showBand: false,
    open: {},               // which collapsible sections of Results are expanded (all closed at first); kept when results redraw
    viewRun: 'both',        // 'both' (both alive), or 'you' / 'spouse': the death run in which that person dies
    sections: { income: 'work', outgoings: 'table', savings: 'savings', assumptions: 'retirement' }, // the section showing on each sectioned screen (spec 7.2)
    screen: 'about',        // about, income, outgoings, savings, assumptions or results; the page opens on About you (spec 7.2)
    spousePrompt: false,    // banner shown each time the spouse switch goes on, until dismissed (owner, 19 Dec 2026)
    pins: new Map(),        // key → { dv }: fields kept at an older saved default after a load (spec 7.6); the value is in raw
    loadReport: null,       // summary of the last load, shown as a banner until dismissed
    loadError: null,        // why the last load changed nothing
    saveNote: null,         // { fileName } after a save
    lastUpdate: null,       // { count, before, after } after newer defaults were applied
    updatePreview: null,    // { rows, before, after } while "Update all" waits for confirmation
  };
  const listeners = new Set();
  let runId = 0;
  function clearLoadState(keepPins = false) {
    s.viewRun = 'both'; s.touched = new Set(); s.spousePrompt = false; s.loadReport = null; s.loadError = null; s.saveNote = null; s.lastUpdate = null; s.updatePreview = null;
    if (!keepPins) s.pins = new Map();
  }
  const targetOf = (raw, scope) => (scope === 'household' ? raw.household : raw.people.find((p) => p.id === scope));
  function removeKey(raw, key) {
    const t = trackedFor(key); const target = targetOf(raw, t.scope);
    const keys = t.path.split('.'); const last = keys.pop();
    const parent = keys.length ? getPath(target, keys.join('.')) : target;
    if (parent) delete parent[last];
  }
  /** One row for each pinned key: the saved value kept, and the current default with its source and date. */
  function pinRows(pins) {
    return [...pins.keys()].map((key) => {
      const t = trackedFor(key); const f = t.field;
      return { key, scope: t.scope, path: t.path, field: f, saved: getPath(targetOf(s.raw, t.scope), t.path), current: f.default, source: f.source, asOf: f.asOf, savedDv: pins.get(key).dv, currentDv: f.dv };
    });
  }
  /** The headline sentence of a results object, or null when there are no results. */
  function headlineOf(res) {
    if (!res) return null;
    const hd = buildHeadline(res.inputs, res.result, s.basis);
    return hd.exhausted ? hd.exhausted.title : hd.lasts.title;
  }
  /** The headline if the given rows' newer defaults were applied (one extra run of the main model; no what-if runs). */
  async function headlineAfter(rows) {
    const copy = structuredClone(s.raw);
    for (const r of rows) removeKey(copy, r.key);
    if (!validate(copy).ok) return null;
    const inputs = resolve(copy);
    const result = await runModel(inputs, { mode: 'detail' });
    return headlineOf({ inputs, result });
  }
  const emit = () => listeners.forEach((f) => f(s));
  const person = (id) => s.raw.people.find((p) => p.id === id);

  function check() {
    s.errors = validate(s.raw).errors;
    return s.errors.length === 0;
  }

  async function run() {
    if (!check()) { s.status = s.errors.some((e) => e.message === 'is required') ? 'blank' : 'invalid'; s.results = null; emit(); return; }
    const id = ++runId;
    s.status = 'running'; emit();
    try {
      const inputs = resolve(s.raw);
      const result = await runModel(inputs, { mode: 'detail' });
      if (id !== runId) return; // a newer run started
      const analysis = runWhatIf(inputs, result); // extra summary runs; the main results are not touched
      const deaths = deathRuns(inputs); // null without a spouse
      const iht = inheritanceTaxRuns(inputs, result, deaths);
      s.results = { inputs, result, analysis, deaths, iht };
      s.status = 'done'; s.message = null;
    } catch (e) {
      if (id !== runId) return;
      s.results = null; s.status = 'error'; s.message = e.message;
    }
    emit();
  }

  return {
    state: s,
    subscribe(f) { listeners.add(f); return () => listeners.delete(f); },
    /** Sets one raw value (undefined clears it) and runs again if the inputs are complete. */
    set(scope, path, value) {
      if (scope === 'household' && path === 'includeSpouse' && value === true && s.raw.household.includeSpouse !== true) s.spousePrompt = true;
      if (scope === 'household' && path === 'includeSpouse' && value !== true) s.spousePrompt = false;
      const target = scope === 'household' ? s.raw.household : person(scope);
      if (value === undefined) {
        const keys = path.split('.'); const last = keys.pop();
        const parent = keys.length ? getPath(target, keys.join('.')) : target;
        if (parent) delete parent[last];
      } else setPath(target, path, value);
      s.touched.add(`${scope}.${path}`);
      s.pins.delete(`${scope}.${path}`); // an edit or a reset takes over from the kept older default
      return run();
    },
    get: (scope, path) => getPath(scope === 'household' ? s.raw.household : person(scope), path),
    setBasis(b) { s.basis = b; emit(); },
    /** Chooses which run Results shows. */
    setViewRun(id) { s.viewRun = id; emit(); },
    /** The death run being viewed: its id, or 'both' when the choice is not available. */
    viewedRun() {
      const d = s.results?.deaths?.[s.viewRun];
      return d?.result?.death?.applied ? s.viewRun : 'both';
    },
    setChartTab(t) { s.chartTab = t; emit(); },
    setShowBand(on) { s.showBand = on; emit(); },
    setScreen(name) { s.screen = name; emit(); },
    setSection(screen, id) { s.sections[screen] = id; emit(); },
    /** The missing required fields: [{ scope, path, screen }], read from the validation errors whether or not the field was touched. */
    missingRequired() {
      return s.errors.filter((e) => e.message === 'is required').map((e) => {
        const [first, ...rest] = e.path.split('.');
        const scope = first === 'household' ? 'household' : first, path = rest.join('.');
        return { scope, path, screen: screenOf(scope, path) };
      });
    },
    dismissSpousePrompt() { s.spousePrompt = false; emit(); },
    /** Visible outgoings columns: the ones the younger person reaches (spec 3.1a). */
    visibleBands() { return relevantBands(s.raw, config.defaults.household.endAge.value); },
    /** Outgoings cell as shown: the override if set, else the default. */
    cell(dec, cat) { return getPath(s.raw.household, `outgoingsTable.${dec}.${cat}`) ?? config.defaults.household[`outgoingsTable.${dec}.${cat}`].value; },
    isCellOverridden(dec, cat) { return getPath(s.raw.household, `outgoingsTable.${dec}.${cat}`) !== undefined; },
    /** Puts the default back in every cell of the table (hidden columns too). */
    resetOutgoings() {
      delete s.raw.household.outgoingsTable;
      delete s.raw.household.survivorShare;
      for (const k of [...s.pins.keys()]) if (k.startsWith('household.outgoingsTable.') || k.startsWith('household.survivorShare.')) s.pins.delete(k);
      return run();
    },
    /** Copies one column's values (as shown) into every visible column to its right. */
    copyColumnRight(dec, cats) {
      const vis = this.visibleBands(); const from = vis.indexOf(dec);
      if (from < 0) return undefined;
      for (const to of vis.slice(from + 1)) for (const c of cats) { setPath(s.raw.household, `outgoingsTable.${to}.${c}`, this.cell(dec, c)); s.pins.delete(`household.outgoingsTable.${to}.${c}`); }
      return run();
    },
    /** Dated spending items (spec 3.1c): the list lives in the raw household inputs. */
    addDatedItem() {
      const list = s.raw.household.datedItems ?? [];
      let n = list.length + 1; while (list.some((it) => it.id === `item-${n}`)) n += 1;
      s.raw.household.datedItems = [...list, { id: `item-${n}`, name: `Item ${n}`, type: 'oneoff', amount: 0, startMonth: { ...s.raw.household.startMonth } }];
      return run();
    },
    removeDatedItem(id) { s.raw.household.datedItems = (s.raw.household.datedItems ?? []).filter((it) => it.id !== id); return run(); },
    /** Sets one field of one dated item (undefined removes an optional field, which then takes its default). */
    setDatedItem(id, key, value) {
      const it = (s.raw.household.datedItems ?? []).find((x) => x.id === id);
      if (!it) return undefined;
      if (value === undefined) delete it[key]; else it[key] = value;
      s.touched.add(`household.datedItems.${id}.${key}`);
      return run();
    },
    /** Gifts (spec 4.18): the list lives in the raw household inputs. */
    addGift() {
      const list = s.raw.household.gifts ?? [];
      let n = list.length + 1; while (list.some((g) => g.id === `gift-${n}`)) n += 1;
      s.raw.household.gifts = [...list, { id: `gift-${n}`, giver: 'you', month: { ...s.raw.household.startMonth }, amount: 0 }];
      return run();
    },
    removeGift(id) { s.raw.household.gifts = (s.raw.household.gifts ?? []).filter((g) => g.id !== id); return run(); },
    setGift(id, key, value) {
      const g = (s.raw.household.gifts ?? []).find((x) => x.id === id);
      if (!g) return undefined;
      if (value === undefined) delete g[key]; else g[key] = value;
      return run();
    },
    loadExample() {
      s.raw = structuredClone(EXAMPLE); s.raw.household.startMonth = defaultStart(now); // spec 4.19 item 4
      clearLoadState(); return run();
    },
    reset() { s.raw = blankInputs(now); clearLoadState(); runId++; return run(); },
    /** True when the field holds a kept older default and a newer one is available (spec 7.6). */
    isPinned: (scope, path) => s.pins.has(`${scope}.${path}`),
    /** Closes one notice: 'loadReport', 'loadError', 'saveNote' or 'lastUpdate'. */
    dismiss(name) { s[name] = null; emit(); },
    /** The settings file as text (spec 7.6). */
    settingsText(at = new Date()) { return JSON.stringify(buildSettingsFile({ raw: s.raw, pins: s.pins, basis: s.basis }, at), null, 2) + '\n'; },
    settingsFileName,
    /** The annual or monthly CSV as text, in the chosen display basis, or null when there are no results (spec 7.4). */
    csvText(kind) {
      if (!s.results) return null;
      const { inputs } = s.results;
      const id = this.viewedRun(), result = id === 'both' ? s.results.result : s.results.deaths[id].result;
      return kind === 'monthly' ? monthlyCsv(inputs, result.monthly, s.basis, result.death) : annualCsv(result.monthly, s.basis, result.death);
    },
    csvFileName(kind, at = new Date()) {
      const p = (n) => String(n).padStart(2, '0');
      const run = { both: '', you: '-you-die', spouse: '-spouse-dies' }[this.viewedRun()];
      return `england-retirement-model-${kind}${run}-${s.basis === 'today' ? 'todays-money' : 'actual-values'}-${at.getFullYear()}-${p(at.getMonth() + 1)}-${p(at.getDate())}.csv`;
    },
    /** Called after the file has been handed to the browser to download. */
    noteSaved(fileName) { s.saveNote = { fileName }; emit(); },
    /** Loads a settings file's text. A file that cannot be used changes nothing. */
    loadSettingsText(text, fileName = 'the file') {
      const r = loadSettings(text, { now, defaultStartMonth: defaultStart(now) });
      if (!r.ok) { s.loadError = r.error; s.loadReport = null; emit(); return Promise.resolve(); }
      s.raw = r.raw; s.pins = r.pins; s.basis = r.basis;
      clearLoadState(true);
      s.loadReport = { ...r.report, fileName };
      return run();
    },
    /** The pinned fields, in schema order, with the saved and the current default for each. */
    newerDefaults() { return pinRows(s.pins); },
    /** Rows, and the headline before and after, for applying newer defaults to `keys` (default: all). Nothing is changed. */
    async previewUpdate(keys = [...s.pins.keys()]) {
      const rows = pinRows(new Map(keys.filter((k) => s.pins.has(k)).map((k) => [k, s.pins.get(k)])));
      const before = headlineOf(s.results);
      const after = await headlineAfter(rows);
      s.updatePreview = { rows, before, after }; emit();
    },
    cancelPreview() { s.updatePreview = null; emit(); },
    /** Puts the current default back for each key (default: all pinned fields) and reports the headline before and after. */
    async applyNewerDefaults(keys = [...s.pins.keys()]) {
      const rows = pinRows(new Map(keys.filter((k) => s.pins.has(k)).map((k) => [k, s.pins.get(k)])));
      if (!rows.length) return;
      const before = headlineOf(s.results);
      for (const r of rows) { removeKey(s.raw, r.key); s.pins.delete(r.key); }
      s.updatePreview = null;
      await run();
      s.lastUpdate = { count: rows.length, before, after: headlineOf(s.results) };
      emit();
    },
    run,
    /** Headline and table in the chosen basis, or null when there are no results. */
    view() {
      if (!s.results) return null;
      const { inputs, deaths } = s.results;
      const id = this.viewedRun(), both = id === 'both';
      const result = both ? s.results.result : deaths[id].result;
      const analysis = both ? s.results.analysis : {}; // death runs use central assumptions only
      const headline = buildHeadline(inputs, result, s.basis, analysis);
      // Always from the main run: a death before retirement is not an input error.
      const gap = incomeGap(inputs, s.results.result, s.basis);
      // The scenario tiles always show every run, whichever one is being viewed.
      const headlineFor = (run) => (run === id ? headline : buildHeadline(inputs, run === 'both' ? s.results.result : deaths[run].result, s.basis));
      // Each tile: what it assumes, whether the funds last to the last projected death, then any cash gap.
      const lines = (tile, hd) => [...(tile.lines ?? []).map((text) => ({ kind: text.startsWith('Would ') ? 'later' : 'ages', text })),
        ...(hd?.notes.filter((n) => n.kind === 'cashGap') ?? [])];
      const all = headlineFor('both');
      const overall = { ...all.tiles.exhausted, lines: lines(all.tiles.exhausted, all) };
      delete headline.tiles.exhausted;
      const dead = deaths ? deathTiles(inputs, deaths) : {};
      const scenarios = [{ id: 'both', available: true, ...overall },
        ...(deaths ? inputs.people.map((p) => {
          const available = !!deaths[p.id].result?.death?.applied, tile = dead[`death_${p.id}`];
          return { id: p.id, available, ...tile, lines: lines(tile, available ? headlineFor(p.id) : null) };
        }) : [])];
      headline.iht = ihtView(inputs, s.results.iht[id], id, s.basis, headline.runsOut);
      headline.incomeGap = gap;
      headline.homeCare = homeCareView(inputs, result, s.basis);
      // The order of the tiles under the graph (spec 7.2a). Death runs have no goal-seek tiles.
      const t = { ...headline.tiles, iht: headline.iht.tile };
      headline.tiles = Object.fromEntries(['assets', 'retire_you', 'retire_spouse', 'outgoings', 'spending', 'reserve', 'iht']
        .filter((k) => t[k]).map((k) => [k, t[k]]));
      return {
        inputs, result, run: id, deaths, scenarios, headline, table: yearTable(result.monthly, s.basis, result.death),
        chart: chartData(inputs, result, s.basis, both && s.showBand ? analysis : {}),
      };
    },
  };
}
