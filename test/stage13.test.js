// test/stage13.test.js — stage 13: save and load settings (spec 7.6, 10). Fixtures: settings-v1.json (format 1, a couple with
// overrides and a dated item) and settings-v1-older-defaults.json (the same, with four fields saved at an older default).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { createStore } from '../src/ui/store.js';
import { resolve } from '../src/schema/validate.js';
import { PERSON_FIELDS, HOUSEHOLD_FIELDS, PERSON_IDS } from '../src/schema/inputs.js';
import { trackedFields, loadSettings, buildSettingsFile, FORMAT } from '../src/schema/settingsFile.js';
import { migrate, MIGRATIONS, FORMAT_VERSION } from '../src/schema/migrate.js';

const NOW = new Date(2026, 11, 19);
const fixture = (name) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');
const V1 = fixture('settings-v1.json'), OLDER = fixture('settings-v1-older-defaults.json');
const newStore = () => createStore(NOW);
const parse = (text) => JSON.parse(text);
const load = (text, opts = {}) => loadSettings(text, { now: NOW, defaultStartMonth: { y: 2027, m: 1 }, ...opts });
const title = (st) => { const v = st.view(); return v.headline.exhausted ? v.headline.exhausted.title : v.headline.lasts.title; };

test('every optional field with a default is saved, and nothing else (owner scope, 19 Dec 2026)', () => {
  const keys = trackedFields().map((t) => t.key);
  const optH = HOUSEHOLD_FIELDS.filter((f) => !f.required && !['datedItems', 'gifts', 'display.basis'].includes(f.path));
  const optP = PERSON_FIELDS.filter((f) => !f.required);
  assert.equal(keys.length, optH.length + PERSON_IDS.length * optP.length);
  assert.ok(keys.includes('household.rates.inflation') && keys.includes('spouse.allowances.annual') && keys.includes('household.outgoingsTable.70-74.bills'));
  assert.ok(!keys.some((k) => /dob|\.sex$|isaUsedThisYear|startMonth|datedItems|display/.test(k)));
  const file = parse(fixture('settings-v1.json'));
  assert.deepEqual(Object.keys(file.values).sort(), [...keys].sort());
});

test('save file: format, version, metadata, flags and default version ids; spouse values kept when the switch is off', async () => {
  const st = newStore(); await st.loadExample();
  await st.set('household', 'rates.cash', 0.01);
  await st.set('household', 'includeSpouse', false);
  const f = parse(st.settingsText(NOW));
  assert.equal(f.format, FORMAT); assert.equal(f.formatVersion, FORMAT_VERSION); assert.equal(f.app, 'England Retirement Model');
  assert.match(f.savedAt, /^2026-12-19T/); assert.match(f.defaultsAsOf, /^\d{4}-\d{2}-\d{2}$/);
  assert.deepEqual(f.values['household.rates.cash'], { value: 0.01, overridden: true, dv: '2026-12-11' });
  assert.equal(f.values['household.rates.inflation'].overridden, false);
  assert.equal(f.values['household.rates.inflation'].value, 0.025);
  assert.ok(f.values['household.rates.inflation'].dv);
  assert.equal(f.values['household.includeSpouse'].overridden, true); assert.equal(f.values['household.includeSpouse'].value, false);
  const spouse = f.people.find((p) => p.id === 'spouse');
  assert.deepEqual(spouse.dob, { y: 1980, m: 3, d: 10 });
  assert.equal(f.values['spouse.savings.cashIsa'].value, 10000);
  assert.match(st.settingsText(NOW), /\n {2}"format"/, 'pretty printed');
  assert.match(st.settingsFileName(NOW), /^england-retirement-model-settings-2026-12-19\.json$/);
});

test('round trip: every input, dated item, assumption flag, what-if and display setting restored; results identical', async () => {
  const a = newStore(); await a.loadSettingsText(V1, 'v1.json');
  const text = a.settingsText(NOW);
  const b = newStore(); await b.loadSettingsText(text, 'again.json');
  assert.deepEqual(resolve(b.state.raw), resolve(a.state.raw));
  assert.equal(b.state.basis, 'actual');
  assert.deepEqual(b.state.raw.household.datedItems, a.state.raw.household.datedItems);
  assert.equal(JSON.stringify(b.view().table), JSON.stringify(a.view().table));
  assert.equal(title(a), title(b));
  assert.equal(b.settingsText(NOW), text, 'saving again gives the same file');
  // the fixture holds what the generator set
  const r = a.state.raw;
  assert.equal(r.household.rates.pension, 0.04); assert.equal(r.household.outgoingsTable['70-74'].holidays, 3000);
  assert.equal(r.household.reserve.mode, 'months'); assert.equal(r.people[0].allowances.annual, 50000);
  assert.equal(r.people[1].db.amount, 8000); assert.equal(r.household.equityRelease.lifetimeMortgage, true);
  assert.equal(r.household.datedItems[0].name, 'New car');
  const rep = a.state.loadReport;
  assert.equal(rep.rejected.length, 0); assert.equal(rep.ignored.length, 0); assert.equal(rep.defaulted.length, 0); assert.equal(rep.newer, 0);
  assert.equal(rep.overridden, 26);
  assert.ok(!a.state.touched.size);
});

test('a single person with the spouse off, and spouse values kept while off, round trip', async () => {
  const a = newStore(); await a.loadExample();
  await a.set('household', 'includeSpouse', false);
  const b = newStore(); await b.loadSettingsText(a.settingsText(NOW), 'x.json');
  assert.equal(b.get('household', 'includeSpouse'), false);
  assert.deepEqual(b.state.raw.people[1].dob, { y: 1980, m: 3, d: 10 });
  assert.equal(b.get('spouse', 'dc.pot'), 130000);
  await b.set('household', 'includeSpouse', true);
  assert.equal(b.state.status, 'done');
  assert.equal(JSON.stringify(b.view().table.at(0)).length > 10, true);
});

test('older defaults: saved values kept, banner counts them, only non-overridden fields with a changed default version are pinned', async () => {
  const st = newStore(); await st.loadSettingsText(OLDER, 'older.json');
  const rep = st.state.loadReport;
  assert.equal(rep.newer, 4);
  assert.deepEqual([...st.state.pins.keys()].sort(), ['household.outgoingsTable.60s.food', 'household.rates.inflation', 'spouse.allowances.cashIsa', 'you.minPensionAge']);
  assert.equal(st.get('household', 'rates.inflation'), 0.03); assert.equal(st.get('you', 'minPensionAge'), 55);
  assert.equal(st.get('household', 'outgoingsTable.60s.food'), 9000);
  assert.equal(st.isPinned('household', 'rates.inflation'), true); assert.equal(st.isPinned('household', 'rates.cash'), false);
  // overridden fields are never pinned
  assert.equal(st.isPinned('household', 'rates.pension'), false); assert.equal(st.get('household', 'rates.pension'), 0.04);
  const rows = st.newerDefaults();
  assert.equal(rows.length, 4);
  const infl = rows.find((r) => r.key === 'household.rates.inflation');
  assert.equal(infl.saved, 0.03); assert.equal(infl.current, 0.025); assert.ok(infl.source && infl.asOf);
  assert.equal(infl.savedDv, '2026-11-01');
  // a different result from the current defaults
  const cur = newStore(); await cur.loadSettingsText(V1, 'v1.json');
  assert.notEqual(JSON.stringify(st.view().table), JSON.stringify(cur.view().table));
  // saving again keeps the older version id, so the update stays available
  const again = parse(st.settingsText(NOW));
  assert.deepEqual(again.values['household.rates.inflation'], { value: 0.03, overridden: false, dv: '2026-11-01' });
  const st2 = newStore(); await st2.loadSettingsText(st.settingsText(NOW), 'resaved.json');
  assert.equal(st2.state.pins.size, 4);
  // editing a pinned field makes it an override, with no badge
  await st.set('household', 'rates.inflation', 0.035);
  assert.equal(st.isPinned('household', 'rates.inflation'), false);
  assert.equal(parse(st.settingsText(NOW)).values['household.rates.inflation'].overridden, true);
});

test('per-item update puts the current default back and reports the headline before and after', async () => {
  const st = newStore(); await st.loadSettingsText(OLDER, 'older.json');
  const before = title(st);
  await st.applyNewerDefaults(['household.rates.inflation']);
  assert.equal(st.get('household', 'rates.inflation'), undefined); assert.equal(st.state.pins.size, 3);
  assert.equal(st.state.lastUpdate.count, 1); assert.equal(st.state.lastUpdate.before, before); assert.equal(st.state.lastUpdate.after, title(st));
  assert.equal(st.get('you', 'minPensionAge'), 55, 'other pinned fields untouched');
});

test('update all: the preview changes nothing; apply needs confirmation; overridden values are never touched', async () => {
  const st = newStore(); await st.loadSettingsText(OLDER, 'older.json');
  const rawBefore = JSON.stringify(st.state.raw);
  await st.previewUpdate();
  const pv = st.state.updatePreview;
  assert.equal(pv.rows.length, 4); assert.equal(pv.before, title(st));
  assert.ok(typeof pv.after === 'string');
  assert.equal(JSON.stringify(st.state.raw), rawBefore); assert.equal(st.state.pins.size, 4);
  st.cancelPreview(); assert.equal(st.state.updatePreview, null); assert.equal(st.state.pins.size, 4);
  await st.previewUpdate();
  const expectedAfter = st.state.updatePreview.after;
  await st.applyNewerDefaults();
  assert.equal(st.state.pins.size, 0); assert.equal(st.state.updatePreview, null);
  assert.equal(title(st), expectedAfter, 'the preview showed what applying did');
  assert.equal(st.state.lastUpdate.count, 4);
  assert.equal(st.get('household', 'rates.pension'), 0.04);
  // the current defaults give the same results as the file saved at current defaults
  const cur = newStore(); await cur.loadSettingsText(V1, 'v1.json');
  assert.equal(JSON.stringify(st.view().table), JSON.stringify(cur.view().table));
  // undo by reloading the file
  await st.loadSettingsText(OLDER, 'older.json'); assert.equal(st.state.pins.size, 4);
});

test('unknown fields are ignored and reported, not an error', () => {
  const f = parse(V1);
  f.extraTop = 1; f.household.futureThing = 2; f.people[0].nickname = 'x'; f.values['household.rates.future'] = { value: 1, overridden: true, dv: 'x' };
  f.display.theme = 'dark'; f.household.datedItems[0].colour = 'red';
  const r = load(JSON.stringify(f));
  assert.ok(r.ok);
  assert.deepEqual(r.report.ignored.sort(), ['display.theme', 'extraTop', 'household.datedItems[1].colour', 'household.futureThing', 'values.household.rates.future', 'you.nickname'].sort());
  assert.equal(r.report.rejected.length, 0);
});

test('missing fields take the current default and are listed', () => {
  const f = parse(V1);
  delete f.values['household.rates.inflation']; delete f.values['spouse.work.retireAge']; delete f.display;
  const r = load(JSON.stringify(f));
  assert.deepEqual(r.report.defaulted.sort(), ['display.basis', 'household.rates.inflation', 'spouse.work.retireAge'].sort());
  assert.equal(r.raw.household.rates?.inflation, undefined); assert.equal(r.basis, 'today');
  // a file with no values at all: every optional field is listed
  const g = parse(V1); delete g.values;
  const r2 = load(JSON.stringify(g));
  assert.equal(r2.report.defaulted.length, trackedFields().length - 1); // downsize is not defaulted: it stays off (stage 22)
  assert.equal(r2.raw.household.equityRelease.downsize, false);
});

test('invalid values are rejected one by one; the rest still loads', async () => {
  const f = parse(V1);
  f.values['household.rates.cash'] = { value: -3, overridden: true, dv: 'x' };
  f.values['you.work.salary'] = { value: 'lots', overridden: true, dv: 'x' };
  f.values['household.reserve.mode'] = { value: 'sometimes', overridden: true, dv: 'x' };
  f.values['you.dc.pot'] = 12;
  f.people[0].sex = 'unknown';
  f.household.datedItems[0].amount = -5;
  f.display.basis = 'later';
  const st = newStore(); await st.loadSettingsText(JSON.stringify(f), 'bad.json');
  const rep = st.state.loadReport;
  assert.deepEqual(rep.rejected.map((x) => x.key).sort(), ['display.basis', 'household.datedItems[1].amount', 'household.rates.cash', 'household.reserve.mode', 'you.dc.pot', 'you.sex', 'you.work.salary'].sort());
  assert.ok(rep.rejected.every((x) => x.message));
  assert.equal(st.get('household', 'rates.cash'), undefined); assert.equal(st.get('you', 'work.salary'), undefined);
  assert.equal(st.get('household', 'rates.pension'), 0.04, 'other values loaded');
  assert.equal(st.get('spouse', 'db.amount'), 8000);
  assert.deepEqual(rep.blank, ['you.sex']);
  assert.equal(st.state.basis, 'today');
  assert.ok(st.state.status === 'blank' || st.state.status === 'invalid');
});

test('a corrupt, non-JSON or foreign file gives a clear error and changes nothing', async () => {
  const st = newStore(); await st.loadExample();
  const raw = JSON.stringify(st.state.raw), basis = st.state.basis;
  for (const bad of ['{ not json', '', '[]', '{"hello":1}', JSON.stringify({ ...parse(V1), format: 'something-else' })]) {
    await st.loadSettingsText(bad, 'bad.json');
    assert.ok(st.state.loadError, bad); assert.equal(JSON.stringify(st.state.raw), raw); assert.equal(st.state.basis, basis);
    assert.equal(st.state.status, 'done');
  }
  assert.match(st.state.loadError, /Nothing was changed/);
  const noVer = parse(V1); delete noVer.formatVersion;
  await st.loadSettingsText(JSON.stringify(noVer), 'x'); assert.match(st.state.loadError, /format version/);
  assert.equal(JSON.stringify(st.state.raw), raw);
});

test('migrations: older formats upgrade step by step; a gap is an error; a newer format loads with a warning', async () => {
  // A constructed format 0 file (no format 0 was ever released): the nickname "retireAt" became "work.retireAge" at format 1.
  const old = parse(V1); old.formatVersion = 0;
  old.values['you.retireAt'] = { ...old.values['you.work.retireAge'], value: 60, overridden: true }; delete old.values['you.work.retireAge'];
  const migrations = { 0: (file) => {
    const e = file.values['you.retireAt']; delete file.values['you.retireAt']; file.values['you.work.retireAge'] = e;
    return { file, notes: ['renamed you.retireAt to you.work.retireAge'] };
  } };
  const r = load(JSON.stringify(old), { migrations });
  assert.ok(r.ok); assert.deepEqual(r.report.migrated, ['Format 0 to 1: renamed you.retireAt to you.work.retireAge']);
  assert.equal(r.raw.people[0].work.retireAge, 60);
  assert.equal(r.report.defaulted.length, 0);
  // the real table has no format 0 migration
  assert.deepEqual(MIGRATIONS, {});
  const noStep = load(JSON.stringify(old));
  assert.equal(noStep.ok, false); assert.match(noStep.error, /version 0/);
  assert.equal(migrate({ formatVersion: 1 }).notes.length, 0);
  assert.ok(migrate({ formatVersion: 'x' }).error);
  // multi-step
  const two = migrate({ formatVersion: 1, n: 0 }, { 1: (f) => ({ file: { ...f, n: f.n + 1 }, notes: ['a'] }), 2: (f) => ({ file: { ...f, n: f.n + 10 }, notes: ['b'] }) }, 3);
  assert.equal(two.file.n, 11); assert.equal(two.file.formatVersion, 3); assert.deepEqual(two.notes, ['Format 1 to 2: a', 'Format 2 to 3: b']);
  // a newer format
  const newer = parse(V1); newer.formatVersion = 99; newer.newField = true;
  const n = load(JSON.stringify(newer));
  assert.ok(n.ok); assert.match(n.report.warnings[0], /newer version/); assert.ok(n.report.ignored.includes('newField'));
});

test('a saved start month in the past moves to next month with a notice; this month or later does not', () => {
  const withStart = (y, m) => { const f = parse(V1); f.household.startMonth = { y, m }; return load(JSON.stringify(f)).report.warnings; };
  assert.equal(withStart(2026, 11).length, 1); assert.match(withStart(2026, 3)[0], /was in the past, so it has been changed to January 2027/);
  assert.equal(withStart(2026, 12).length, 0); assert.equal(withStart(2027, 1).length, 0);
});

test('missing required fields are left blank and listed; a missing start month takes the default start', async () => {
  const f = parse(V1);
  delete f.household.startMonth; delete f.people[1].dob; delete f.people[0].isaUsedThisYear;
  const st = newStore(); await st.loadSettingsText(JSON.stringify(f), 'x.json');
  const rep = st.state.loadReport;
  assert.deepEqual(rep.blank.sort(), ['spouse.dob', 'you.isaUsedThisYear']);
  assert.deepEqual(rep.defaulted, ['household.startMonth']);
  assert.deepEqual(st.get('household', 'startMonth'), { y: 2027, m: 1 });
  assert.equal(st.state.status, 'blank');
});

test('dated items: a missing or repeated id is replaced and listed', () => {
  const f = parse(V1);
  f.household.datedItems.push({ name: 'Boiler', type: 'oneoff', amount: 3000, startMonth: { y: 2028, m: 1 } }, { id: 'item-1', name: 'Dup', type: 'oneoff', amount: 1, startMonth: { y: 2029, m: 1 } });
  const r = load(JSON.stringify(f));
  assert.deepEqual(r.raw.household.datedItems.map((i) => i.id), ['item-1', 'item-2', 'item-3']);
  assert.equal(r.report.defaulted.length, 2);
});

test('a non-overridden value saved with the current default version is not used if it differs', () => {
  const f = parse(V1); f.values['household.rates.cash'] = { value: 0.09, overridden: false, dv: f.values['household.rates.cash'].dv };
  const r = load(JSON.stringify(f));
  assert.equal(r.raw.household.rates?.cash, undefined); assert.equal(r.report.newer, 0);
  assert.ok(r.report.ignored.some((x) => x.startsWith('household.rates.cash')));
});

test('buildSettingsFile does not need the store', () => {
  const raw = { household: { startMonth: { y: 2027, m: 1 } }, people: [{ id: 'you', dob: { y: 1976, m: 6, d: 15 } }, { id: 'spouse' }] };
  const f = buildSettingsFile({ raw, basis: 'today' }, NOW);
  assert.equal(f.people.length, 2); assert.deepEqual(f.household.datedItems, []);
  assert.equal(Object.values(f.values).filter((e) => e.overridden).length, 0);
});

// ---- the page ----
async function page() {
  const dom = new JSDOM('<!doctype html><div id="app"></div>', { pretendToBeVisual: true });
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, Node: dom.window.Node });
  const { mount } = await import('../src/ui/main.js');
  const store = mount(dom.window.document.getElementById('app'), NOW);
  const wait = (ms = 30) => new Promise((r) => setTimeout(r, ms));
  await wait(0);
  return { store, doc: dom.window.document, wait };
}

test('page: Save and Load buttons are live; saving shows the personal-details note', async () => {
  const { store, doc, wait } = await page();
  const save = doc.querySelector('[data-action=save]'), load = doc.querySelector('[data-action=load]');
  assert.ok(!save.disabled && !load.disabled);
  assert.ok(doc.querySelector('[data-load-input]'));
  await store.loadExample();
  save.click(); await wait();
  assert.match(doc.querySelector('.notices').textContent, /england-retirement-model-settings-\d{4}-\d{2}-\d{2}\.json/);
  assert.match(doc.querySelector('.notices').textContent, /personal financial details, including dates of birth/);
  doc.querySelector('.notices button').click(); await wait();
  assert.equal(doc.querySelector('.notices').children.length, 0);
});

test('page: loading shows the banner, badges, the newer defaults list, per-item update and Update all with preview', async () => {
  const { store, doc, wait } = await page();
  await store.loadSettingsText(OLDER, 'older.json'); await wait();
  const banner = doc.querySelector('.load-note');
  assert.match(banner.textContent, /Settings loaded from older\.json/);
  assert.match(banner.textContent, /saved values were kept/);
  assert.match(banner.textContent, /4 newer defaults are available/);
  assert.match(banner.textContent, /Loaded \d+ · Migrated 0 · Defaulted 0 · Ignored 0 · Rejected 0/);
  banner.querySelector('button.link').click(); await wait();
  assert.equal(store.state.screen, 'assumptions');
  const box = doc.querySelector('.newer-box');
  assert.ok(!box.hidden); assert.match(box.querySelector('h2').textContent, /Newer defaults available \(4\)/);
  assert.equal(box.querySelectorAll('tbody tr').length, 4);
  assert.match(box.textContent, /Household: Inflation \(long run\)/); assert.match(box.textContent, /3%/); assert.match(box.textContent, /2\.5%/);
  assert.match(box.textContent, /Outgoings: Food & Drink, 60s/);
  const inflRow = doc.getElementById('a-household-rates-inflation').closest('.acell');
  assert.equal(inflRow.querySelector('.badge').textContent, 'Newer default available');
  assert.equal(doc.getElementById('a-household-rates-inflation').value, '3');
  const isaBadge = doc.getElementById('a-spouse-allowances-cashIsa').closest('.acell').querySelector('.badge');
  assert.equal(isaBadge.textContent, 'Newer default available');
  // badge beside a field in the inputs panel
  const minAge = doc.getElementById('f-you-minPensionAge').closest('.field');
  assert.ok(!minAge.querySelector('.badge.newer').hidden);
  assert.ok(doc.getElementById('f-you-dc-method').closest('.field').querySelector('.badge.newer').hidden);
  // outgoings cell outlined
  doc.querySelector('[data-screen=outgoings]').click(); await wait();
  const food = [...doc.querySelectorAll('.out input.newer')];
  assert.equal(food.length, 1); assert.match(food[0].getAttribute('aria-label'), /Food & Drink, 60s/);
  assert.ok(!doc.querySelector('.newer-note').hidden);
  // per-item update
  doc.querySelector('[data-screen=assumptions]').click(); await wait();
  const itemBtn = [...box.querySelectorAll('tbody button')].find((b) => /Inflation/.test(b.getAttribute('aria-label')));
  itemBtn.click(); await wait(80);
  assert.equal(store.get('household', 'rates.inflation'), undefined);
  assert.match(box.querySelector('h2').textContent, /\(3\)/);
  assert.match(doc.querySelector('.notices').textContent, /Applied 1 newer default/);
  assert.match(doc.querySelector('.notices').textContent, /Headline before: .*Headline after:/);
  // Update all: preview first
  [...box.querySelectorAll('button')].find((b) => /Update all/.test(b.textContent)).click(); await wait(80);
  assert.match(box.textContent, /Preview: update all/); assert.match(box.textContent, /Headline now:/); assert.match(box.textContent, /Headline after updating:/);
  assert.equal(store.state.pins.size, 3, 'nothing applied yet');
  [...box.querySelectorAll('button')].find((b) => /Cancel/.test(b.textContent)).click(); await wait();
  assert.equal(store.state.pins.size, 3); assert.ok(!/Preview: update all/.test(box.textContent));
  [...box.querySelectorAll('button')].find((b) => /Update all/.test(b.textContent)).click(); await wait(80);
  [...box.querySelectorAll('button')].find((b) => /Apply all 3 changes/.test(b.textContent)).click(); await wait(80);
  assert.equal(store.state.pins.size, 0); assert.ok(box.hidden);
  assert.equal(doc.getElementById('a-household-rates-inflation').closest('.acell').querySelector('.badge').textContent, 'Default');
});

test('page: a bad file shows an error and keeps the inputs', async () => {
  const { store, doc, wait } = await page();
  await store.loadExample();
  const raw = JSON.stringify(store.state.raw);
  await store.loadSettingsText('{oops', 'bad.json'); await wait();
  assert.match(doc.querySelector('.notices .bad').textContent, /Nothing was changed/);
  assert.equal(JSON.stringify(store.state.raw), raw);
  assert.equal(store.state.status, 'done');
});

test('page: the banner lists what was rejected, defaulted and ignored; a start in the past is moved', async () => {
  const { store, doc, wait } = await page();
  const f = parse(V1); f.household.startMonth = { y: 2026, m: 5 }; f.extra = 1; f.values['household.rates.cash'] = { value: -9, overridden: true, dv: 'x' }; delete f.values['household.rates.house'];
  await store.loadSettingsText(JSON.stringify(f), 'mixed.json'); await wait();
  const t = doc.querySelector('.load-note').textContent;
  assert.match(t, /was in the past, so it has been changed to January 2027\. Check the balances: they were entered as at May 2026/);
  assert.match(t, /Rejected, with the reason \(1\)/); assert.match(t, /Household: Cash interest rate: must be a rate above −100%/);
  assert.match(t, /Defaulted: not in the file.*\(1\)/); assert.match(t, /Household: House price growth/);
  assert.match(t, /Ignored \(1\)/);
});

test('a one-person file does not report the unused spouse\'s fields as missing; with the spouse on it does', () => {
  const f = parse(V1);
  f.people = f.people.slice(0, 1);
  const withSpouse = (on) => { f.values['household.includeSpouse'].value = on; return load(JSON.stringify(f)).report; };
  assert.deepEqual(withSpouse(false).blank, []);
  assert.ok(withSpouse(true).blank.includes('spouse.dob'));
  assert.deepEqual(withSpouse(false).rejected ?? [], []);
});
