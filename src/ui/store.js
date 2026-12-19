// src/ui/store.js — the one store (architecture 8). Version 0.3, 19 December 2026 (stage 11: screens, outgoings table and dated items, spouse prompt). Earlier: v0.2 (stage 10), v0.1 (stage 9).
// Holds the raw (save-file shaped) inputs, the display basis, the last results and the open cards.
// Flow: input change → validate → run → render. Render functions read only the store.
import { validate, resolve, getPath, setPath } from '../schema/validate.js';
import { runModel } from '../engine/run.js';
import { buildHeadline } from '../output/headline.js';
import { yearTable } from '../output/table.js';
import { chartData } from '../output/chart.js';
import { runWhatIf } from '../analysis/whatif.js';
import { config } from '../config/config.js';
import { relevantBands } from '../output/bands.js';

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
    raw: blankInputs(now), basis: 'today', open: { household: true, 'you.position': true }, collapsed: false,
    touched: new Set(), errors: [], status: 'blank', results: null, message: null,
    chartTab: 'assets', showBand: false,
    screen: 'results',      // 'results' or 'outgoings' (spec 7.2a)
    spousePrompt: false,    // banner shown each time the spouse switch goes on, until dismissed (owner, 19 Dec 2026)
  };
  const listeners = new Set();
  let runId = 0;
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
      s.results = { inputs, result, analysis };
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
      return run();
    },
    get: (scope, path) => getPath(scope === 'household' ? s.raw.household : person(scope), path),
    setBasis(b) { s.basis = b; emit(); },
    toggleOpen(key) { s.open[key] = !s.open[key]; emit(); },
    setChartTab(t) { s.chartTab = t; emit(); },
    setShowBand(on) { s.showBand = on; emit(); },
    toggleCollapsed() { s.collapsed = !s.collapsed; emit(); },
    setScreen(name) { s.screen = name; emit(); },
    dismissSpousePrompt() { s.spousePrompt = false; emit(); },
    /** Visible outgoings columns: the ones the younger person reaches (spec 3.1a). */
    visibleBands() { return relevantBands(s.raw, config.defaults.household.endAge.value); },
    /** Outgoings cell as shown: the override if set, else the default. */
    cell(dec, cat) { return getPath(s.raw.household, `outgoingsTable.${dec}.${cat}`) ?? config.defaults.household[`outgoingsTable.${dec}.${cat}`].value; },
    isCellOverridden(dec, cat) { return getPath(s.raw.household, `outgoingsTable.${dec}.${cat}`) !== undefined; },
    /** Puts the default back in every cell of the table (hidden columns too). */
    resetOutgoings() { delete s.raw.household.outgoingsTable; return run(); },
    /** Copies one column's values (as shown) into every visible column to its right. */
    copyColumnRight(dec, cats) {
      const vis = this.visibleBands(); const from = vis.indexOf(dec);
      if (from < 0) return undefined;
      for (const to of vis.slice(from + 1)) for (const c of cats) setPath(s.raw.household, `outgoingsTable.${to}.${c}`, this.cell(dec, c));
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
    loadExample() { s.raw = structuredClone(EXAMPLE); s.touched = new Set(); s.spousePrompt = false; return run(); },
    reset() { s.raw = blankInputs(now); s.touched = new Set(); s.spousePrompt = false; runId++; return run(); },
    run,
    /** Headline and table in the chosen basis, or null when there are no results. */
    view() {
      if (!s.results) return null;
      const { inputs, result, analysis } = s.results;
      return {
        inputs, result, headline: buildHeadline(inputs, result, s.basis, analysis), table: yearTable(result.monthly, s.basis),
        chart: chartData(inputs, result, s.basis, s.showBand ? analysis : {}),
      };
    },
  };
}
