// test/stage14.test.js — stage 14: annual and monthly CSV (spec 7.4, 10 "Exports"), then the accessibility pass.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { resolve } from '../src/schema/validate.js';
import { run } from '../src/engine/run.js';
import { yearTable, columnsFor } from '../src/output/table.js';
import { annualCsv, monthlyCsv, csvField, PERSON_MEASURES } from '../src/output/csv.js';
import { ymOf } from '../src/core/clock.js';

const fixture = (n) => JSON.parse(readFileSync(new URL(`./fixtures/${n}`, import.meta.url), 'utf8'));
const withItems = (raw) => {
  raw.household.datedItems = [
    { id: 'car', name: 'New car', type: 'oneoff', amount: 20000, startMonth: { y: 2030, m: 6 } },
    { id: 'care', name: '=HYPERLINK("x"), care', type: 'annual', amount: 12000, startMonth: { y: 2028, m: 1 }, endMonth: { y: 2030, m: 12 } },
  ];
  return raw;
};
const modelOf = (raw) => { const inputs = resolve(raw); return { inputs, result: run(inputs) }; };

/** Minimal CSV reader for fields the writer quotes. */
function parseCsv(text) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { f += '"'; i++; } else if (c === '"') q = false; else f += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  return rows;
}

test('csvField: quotes commas, quotes and breaks; defuses formulas; numbers plain', () => {
  assert.equal(csvField('a,b'), '"a,b"');
  assert.equal(csvField('say "hi"'), '"say ""hi"""');
  assert.equal(csvField('=1+1'), "'=1+1");
  assert.equal(csvField('-x'), "'-x");
  assert.equal(csvField(-12.5), '-12.5');
  assert.equal(csvField(NaN), '');
  assert.equal(csvField(null), '');
});

test('annual CSV: the on-screen columns and labels, one row per tax year, whole pounds, same as the table', () => {
  const { result } = modelOf(fixture('couple.json'));
  for (const basis of ['today', 'actual']) {
    const rows = parseCsv(annualCsv(result.monthly, basis)).filter((r) => r.length > 1);
    const table = yearTable(result.monthly, basis);
    const COLUMNS = columnsFor(['you', 'spouse']);
    assert.deepEqual(rows[0], COLUMNS.map((c) => c.label));
    assert.equal(rows.length, table.length + 1);
    table.forEach((t, i) => COLUMNS.forEach((c, j) => {
      const cell = rows[i + 1][j];
      if (c.align === 'left') assert.equal(cell, String(t[c.key]));
      else { assert.match(cell, /^-?\d+$/); assert.equal(Number(cell), Math.round(t[c.key] ?? 0) || 0, `${c.key} ${t.taxYear}`); }
    }));
  }
});

test('annual CSV: the display switch changes the numbers; the age column shows both ages for a couple', () => {
  const { result } = modelOf(fixture('couple.json'));
  const today = parseCsv(annualCsv(result.monthly, 'today')), actual = parseCsv(annualCsv(result.monthly, 'actual'));
  assert.notDeepEqual(today[5], actual[5]);
  assert.match(today[1][0], /^\d+\/\d+$/);
  assert.equal(today[1][0], actual[1][0]);
});

test('monthly CSV: header and every row have the same number of fields; one row per month', () => {
  const { inputs, result } = modelOf(withItems(fixture('couple.json')));
  const rows = parseCsv(monthlyCsv(inputs, result.monthly, 'actual')).filter((r) => r.length > 1);
  assert.equal(rows.length, result.monthly.length + 1);
  for (const r of rows) assert.equal(r.length, rows[0].length);
  const { y, m } = ymOf(result.monthly[0].month);
  assert.equal(rows[1][0], `${y}-${String(m).padStart(2, '0')}`);
  assert.deepEqual(rows[0].slice(0, 7), ['Month', 'Tax year', 'Price index', 'You age (years)', 'You age (months)', 'Spouse age (years)', 'Spouse age (months)']);
});

test('monthly CSV: per-person columns add up exactly to the household columns (spec 10 Exports)', () => {
  for (const basis of ['actual', 'today']) {
    const { inputs, result } = modelOf(withItems(fixture('couple.json')));
    const rows = parseCsv(monthlyCsv(inputs, result.monthly, basis)).filter((r) => r.length > 1);
    const head = rows[0], col = (name) => head.indexOf(name);
    for (const ms of PERSON_MEASURES) {
      const h = col(`Household ${ms.label}`), a = col(`You ${ms.label}`), b = col(`Spouse ${ms.label}`);
      assert.ok(h > 0 && a > 0 && b > 0, ms.label);
      for (const r of rows.slice(1)) assert.ok(Math.abs(Number(r[h]) - (Number(r[a]) + Number(r[b]))) < 0.005, `${ms.label} ${r[0]}`);
    }
  }
});

test('monthly CSV: household columns equal the ledger flows to the penny per month (actual values)', () => {
  const { inputs, result } = modelOf(withItems(fixture('couple.json')));
  const rows = parseCsv(monthlyCsv(inputs, result.monthly, 'actual')).filter((r) => r.length > 1);
  const head = rows[0], col = (n) => head.indexOf(n);
  const checks = { 'Household Salary': 'income.salary', 'Household State Pension': 'income.sp', 'Household NI': 'tax.ni',
    'Household Employee contributions': 'contrib.employee', 'Household Employer contributions': 'contrib.employer',
    'Household DC planned withdrawal': 'dc.planned', 'Unfunded shortfall': 'unfunded', 'Outgoings total': 'spend.outgoings',
    'Dated items total': 'spend.dated' };
  let nonZero = 0;
  result.monthly.forEach((mr, i) => {
    for (const [name, type] of Object.entries(checks)) {
      const got = Number(rows[i + 1][col(name)]), want = mr.flows[type] ?? 0;
      // each person's figure is rounded first, so allow 1p per person, 7p for the seven outgoings categories
      assert.ok(Math.abs(got - want) <= 0.075, `${name} ${rows[i + 1][0]}: ${got} vs ${want}`);
      if (Math.abs(want) > 1) nonZero++;
    }
  });
  assert.ok(nonZero > 100, 'the fixture exercises these columns');
});

test('monthly CSV: tax columns, DC shortfall and savings drawn match the ledger over the whole run', () => {
  const { inputs, result } = modelOf(withItems(fixture('couple.json')));
  const rows = parseCsv(monthlyCsv(inputs, result.monthly, 'actual')).filter((r) => r.length > 1);
  const head = rows[0], total = (name) => rows.slice(1).reduce((s, r) => s + Number(r[head.indexOf(name)]), 0);
  const ledger = (f) => result.monthly.reduce((s, r) => s + f(r), 0);
  const near = (a, b, t) => assert.ok(Math.abs(a - b) <= t, `${a} vs ${b}`);
  const n = result.monthly.length * 0.01;
  near(total('Household Income tax'), ledger((r) => (r.flows['tax.income'] ?? 0) + (r.flows['tax.trueup'] ?? 0)), n);
  near(total('Household DC shortfall withdrawal'), ledger((r) => r.withdrawnByPot?.dc ?? 0), n);
  near(total('Household Taxable savings drawn') + total('Household Cash ISA drawn') + total('Household S&S ISA drawn'),
    ledger((r) => (r.withdrawnByPot?.taxable ?? 0) + (r.withdrawnByPot?.cashIsa ?? 0) + (r.withdrawnByPot?.sharesIsa ?? 0)), n);
  // balances: the last row's pot columns equal the engine's closing balances
  const last = result.monthly.at(-1), lr = rows.at(-1);
  near(Number(lr[head.indexOf('You DC pot balance')]), last.balances['you:dc'], 0.005);
  near(Number(lr[head.indexOf('Spouse Cash ISA balance')]), last.balances['spouse:cashIsa'], 0.005);
});

test('monthly CSV: outgoings by category and each dated item; totals add up; a name with commas and quotes is escaped', () => {
  const { inputs, result } = modelOf(withItems(fixture('couple.json')));
  const rows = parseCsv(monthlyCsv(inputs, result.monthly, 'actual')).filter((r) => r.length > 1);
  const head = rows[0], col = (n) => head.indexOf(n);
  assert.ok(col('Outgoings: Household Bills') > 0 && col('Care costs') > 0);
  assert.ok(col('Dated item: New car') > 0);
  // the column name starts with 'Dated item: ', so a name like =HYPERLINK(...) cannot start a formula; commas and quotes are escaped
  const careCol = head.indexOf('Dated item: =HYPERLINK("x"), care');
  assert.ok(careCol > 0, `got ${head.filter((h) => h.startsWith('Dated')).join(' | ')}`);
  assert.match(monthlyCsv(inputs, result.monthly, 'actual').split('\n')[0], /"Dated item: =HYPERLINK\(""x""\), care"/);
  const cats = head.filter((h) => h.startsWith('Outgoings: '));
  for (const r of rows.slice(1)) {
    const s = cats.reduce((t, h) => t + Number(r[col(h)]), 0);
    assert.ok(Math.abs(s - Number(r[col('Outgoings total')])) < 0.005);
    assert.ok(Math.abs(Number(r[col('Dated item: New car')]) + Number(r[careCol]) - Number(r[col('Dated items total')])) < 0.005);
  }
  const june = rows.find((r) => r[0] === '2030-06');
  assert.ok(Number(june[col('Dated item: New car')]) > 20000, 'one-off in June 2030 (inflated to actual values)');
  const jan28 = rows.find((r) => r[0] === '2028-01');
  assert.ok(Number(jan28[careCol]) > 1000 && Number(jan28[col('Dated item: New car')]) === 0);
  assert.equal(Number(rows.find((r) => r[0] === '2031-03')[careCol]), 0, 'the annual item has ended');
});

test('monthly CSV: today\'s money divides each month by its own price index; identical with 0% inflation', () => {
  const { inputs, result } = modelOf(fixture('couple.json'));
  const act = parseCsv(monthlyCsv(inputs, result.monthly, 'actual')).filter((r) => r.length > 1);
  const tod = parseCsv(monthlyCsv(inputs, result.monthly, 'today')).filter((r) => r.length > 1);
  const c = act[0].indexOf('Outgoings total'), last = act.length - 1;
  const px = result.monthly.at(-1).priceIndex;
  assert.ok(px > 1);
  assert.ok(Math.abs(Number(tod[last][c]) - Number(act[last][c]) / px) < 0.01);
  const raw = fixture('couple.json'); raw.household.rates = { ...(raw.household.rates ?? {}), inflation: 0 };
  const flat = modelOf(raw);
  assert.equal(monthlyCsv(flat.inputs, flat.result.monthly, 'today'), monthlyCsv(flat.inputs, flat.result.monthly, 'actual'));
});

test('monthly CSV: a single person has only You columns', () => {
  const { inputs, result } = modelOf(fixture('single.json'));
  const head = parseCsv(monthlyCsv(inputs, result.monthly, 'actual'))[0];
  assert.ok(head.some((h) => h.startsWith('You ')) && !head.some((h) => h.startsWith('Spouse ')));
  assert.ok(head.includes('Household Salary'));
});

test('outgoings are posted per category: the engine totals are unchanged and the categories add to the table total', () => {
  const { result } = modelOf(fixture('couple.json'));
  for (const r of result.monthly) {
    const cat = Object.values(r.refs['spend.outgoings'] ?? {}).reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(cat - (r.flows['spend.outgoings'] ?? 0)) < 1e-6);
  }
});

// ---- the page: buttons ----
async function page() {
  const dom = new JSDOM('<!doctype html><div id="app"></div>', { pretendToBeVisual: true });
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, Node: dom.window.Node });
  const downloads = [];
  dom.window.URL.createObjectURL = (blob) => { downloads.push(blob); return 'blob:test'; };
  dom.window.URL.revokeObjectURL = () => {};
  globalThis.URL = dom.window.URL; globalThis.Blob = dom.window.Blob;
  const { mount } = await import('../src/ui/main.js');
  const root = dom.window.document.getElementById('app');
  const store = mount(root, new Date(2026, 11, 20));
  await new Promise((r) => setTimeout(r, 0));
  return { root, store, doc: dom.window.document, downloads, dom };
}

test('page: both CSV buttons are live and download the file in the chosen basis', async () => {
  const { root, store, downloads, dom } = await page();
  await store.loadExample();
  store.setScreen('results');
  const annual = root.querySelector('[data-csv=annual]'), monthly = root.querySelector('[data-csv=monthly]');
  assert.ok(annual && monthly);
  assert.equal(annual.disabled, false); assert.equal(monthly.disabled, false);
  annual.click(); monthly.click();
  assert.equal(downloads.length, 2);
  const text = await new Promise((res) => { const fr = new dom.window.FileReader(); fr.onload = () => res(fr.result); fr.readAsText(downloads[1]); });
  assert.ok(text.startsWith('Month,Tax year'));
  assert.equal(downloads[1].size, Buffer.byteLength(store.csvText('monthly')) + 3, 'a UTF-8 byte order mark is added for spreadsheets');
  assert.equal(store.csvFileName('annual', new Date(2026, 11, 20)), 'england-retirement-model-annual-todays-money-2026-12-20.csv');
  store.setBasis('actual');
  assert.equal(store.csvFileName('monthly', new Date(2026, 11, 20)), 'england-retirement-model-monthly-actual-values-2026-12-20.csv');
  const before = store.csvText('annual');
  store.setBasis('today');
  assert.notEqual(store.csvText('annual'), before, 'the display switch changes the CSV');
});

test('store: no CSV without results', async () => {
  const { store } = await page();
  assert.equal(store.csvText('annual'), null);
});

// ---- accessibility pass (WCAG 2.2 AA) ----
const lum = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const css = readFileSync(new URL('../src/ui/styles.css', import.meta.url), 'utf8');
const TEXT = 4.5, GRAPHIC = 3;

test('a11y: text colour pairs in the style sheet reach 4.5:1 (1.4.3)', () => {
  const pairs = [['#1B2333', '#F4F6F9'], ['#1B2333', '#FFFFFF'], ['#FFFFFF', '#0F2A33'], ['#C9D6DE', '#0F2A33'], ['#B7C6CF', '#1F4552'], ['#0F2A33', '#FFFFFF'],
    ['#FFFFFF', '#0B6E6E'], ['#FFFFFF', '#1F4552'], ['#5B6577', '#FFFFFF'], ['#5B6577', '#F4F6F9'], ['#5B6577', '#F8F9FB'], ['#0B6E6E', '#FFFFFF'], ['#0B6E6E', '#F4F6F9'],
    ['#B42318', '#FFFFFF'], ['#B42318', '#F4F6F9'], ['#B42318', '#FDECEA'], ['#0B5555', '#E3F1F0'], ['#7A4E00', '#FFF4D6'], ['#9A3607', '#FFEDE3'], ['#1D4E9E', '#EAF1FC'],
    ['#8A1C12', '#FDECEA'], ['#D5E0E6', '#173B47'], ['#FFFFFF', '#173B47'], ['#5A3A00', '#FFE3A3'], ['#3B4456', '#FFFFFF'], ['#B42318', '#FFF6F5'], ['#5B6577', '#EEF0F4']];
  for (const [f, b] of pairs) assert.ok(ratio(f, b) >= TEXT, `${f} on ${b} = ${ratio(f, b).toFixed(2)}`);
});

test('a11y: input borders, focus rings, switch and state outlines reach 3:1 (1.4.11); the style sheet uses them', () => {
  for (const [f, b] of [['#7F8899', '#FFFFFF'], ['#7F8899', '#FAFBFC'], ['#7F8899', '#F4F6F9'], ['#8A93A3', '#FFFFFF'], ['#1D4E9E', '#FFFFFF'], ['#1D4E9E', '#F4F6F9'],
    ['#FFFFFF', '#0F2A33'], ['#0B6E6E', '#FFFFFF'], ['#A87200', '#FFFFFF'], ['#A87200', '#FFFCF2']]) assert.ok(ratio(f, b) >= GRAPHIC, `${f} on ${b} = ${ratio(f, b).toFixed(2)}`);
  assert.match(css, /\.field input,\.field select\{[^}]*border:1px solid #7F8899/);
  assert.match(css, /\.out input\{[^}]*border:1px solid #7F8899/);
  assert.match(css, /\.top :focus-visible[^{]*\{outline-color:#fff/);
  assert.match(css, /\.out input\.newer\{border-color:#A87200/);
  assert.doesNotMatch(css, /#B8C0CC[^;]*;[^}]*\n?.*input/, 'no pale input borders');
});

test('a11y: every chart layer is outlined in dark ink (15:1 on white), because the pale layers alone are under 3:1 (1.4.11)', () => {
  assert.ok(ratio('#1B2333', '#FFFFFF') >= GRAPHIC);
  const src = readFileSync(new URL('../src/ui/render/chart.js', import.meta.url), 'utf8');
  assert.match(src, /fill: l\.colour, opacity: 0\.92, stroke: '#1B2333'/);
  for (const [f, b] of [['#5B6577', '#FFFFFF'], ['#7A4E9E', '#FFFFFF'], ['#E0703A', '#FFFFFF'], ['#B42318', '#FFFFFF'], ['#B25E09', '#FFFFFF'], ['#0B6E6E', '#FFFFFF']]) assert.ok(ratio(f, b) >= GRAPHIC, `${f}`);
});

test('a11y: small controls are at least 24 by 24 px (2.5.8)', () => {
  assert.match(css, /\.link\{[^}]*min-height:24px;min-width:24px/);
  assert.match(css, /\.link\.small\{[^}]*min-height:24px;min-width:24px/);
  assert.match(css, /\.check input\{width:24px;height:24px\}/);
  assert.match(css, /\.btn\{height:40px/); assert.match(css, /\.btn\.small\{height:32px/);
});

test('a11y: skip link, landmarks, one h1, no skipped heading levels, labelled controls and unique ids on every screen', async () => {
  const { root, store, doc } = await page();
  await store.loadExample();
  const name = (el) => (el.getAttribute('aria-label')?.trim()
    || (el.id && doc.querySelector(`label[for="${el.id}"]`)?.textContent.trim())
    || el.closest('label')?.textContent.trim()
    || (['BUTTON', 'A'].includes(el.tagName) ? el.textContent.trim() : '') || el.getAttribute('title') || '');
  for (const screen of ['about', 'income', 'outgoings', 'savings', 'assumptions', 'results']) {
    store.setScreen(screen);
    const where = `screen ${screen}`;
    const skip = root.querySelector('a.skip'); assert.ok(skip, where);
    assert.ok(doc.getElementById(skip.getAttribute('href').slice(1)), `${where}: skip target exists`);
    assert.equal(root.querySelectorAll('main').length, 1, where); assert.equal(root.querySelectorAll('header').length, 1, where);
    const heads = [...root.querySelectorAll('h1,h2,h3,h4')].map((e) => +e.tagName[1]);
    assert.equal(heads.filter((l) => l === 1).length, 1, where);
    heads.reduce((prev, l) => { assert.ok(l <= prev + 1, `${where}: heading jumps h${prev} to h${l}`); return l; }, 0);
    for (const el of root.querySelectorAll('input:not([hidden]),select,button,[role=switch],[role=tab]')) assert.ok(name(el), `${where}: unnamed ${el.tagName} ${el.id || el.className}`);
    const ids = [...root.querySelectorAll('[id]')].map((e) => e.id);
    assert.equal(new Set(ids).size, ids.length, `${where}: duplicate ids`);
    for (const el of root.querySelectorAll('[aria-labelledby],[aria-controls],[aria-describedby]')) {
      for (const a of ['aria-labelledby', 'aria-controls', 'aria-describedby']) for (const i of (el.getAttribute(a) ?? '').split(/\s+/).filter(Boolean)) assert.ok(doc.getElementById(i), `${where}: ${a}=${i} dangles`);
    }
    for (const t of root.querySelectorAll('table')) {
      assert.ok(t.closest('[role=region][aria-label]'), `${where}: table inside a named, keyboard-reachable scroll region`);
      for (const th of t.querySelectorAll('th')) assert.ok(th.getAttribute('scope'), `${where}: th scope`);
    }
    for (const reg of root.querySelectorAll('.table-wrap')) assert.equal(reg.getAttribute('tabindex'), '0', `${where}: scrollable region is keyboard reachable`);
  }
});

test('a11y: chart tabs follow the ARIA tabs pattern and keep focus when the chart redraws (2.1.1, 2.4.3, 4.1.2)', async () => {
  const { root, store, doc, dom } = await page();
  await store.loadExample();
  store.setScreen('results');
  const tabs = () => [...root.querySelectorAll('[id^=chart-tab]')];
  assert.deepEqual(tabs().map((t) => t.getAttribute('tabindex')), ['0', '-1']);
  assert.equal(tabs()[0].getAttribute('aria-selected'), 'true');
  const panel = root.querySelector('#chart-panel');
  assert.equal(panel.id, 'chart-panel'); assert.equal(panel.getAttribute('aria-labelledby'), tabs()[0].id);
  assert.ok(panel.querySelector('svg') && panel.querySelector('ul.key'));
  tabs()[0].focus();
  tabs()[0].dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
  assert.equal(store.state.chartTab, 'income');
  assert.equal(doc.activeElement.id, 'chart-tab-income', 'focus follows the selected tab after the redraw');
  assert.deepEqual(tabs().map((t) => t.getAttribute('tabindex')), ['-1', '0']);
  assert.equal(root.querySelector('#chart-panel').getAttribute('aria-labelledby'), 'chart-tab-income');
  doc.activeElement.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true }));
  assert.equal(store.state.chartTab, 'assets'); assert.equal(doc.activeElement.id, 'chart-tab-assets');
  doc.activeElement.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }));
  assert.equal(store.state.chartTab, 'income');
});

test('a11y: the scenario range tick box keeps focus when the chart redraws', async () => {
  const { root, store, doc } = await page();
  await store.loadExample();
  store.setScreen('results');
  if (!store.state.results?.analysis?.band) return; // only offered when the scenario band exists
  const box = root.querySelector('[data-fk=show-band]'); box.focus();
  box.click();
  assert.equal(store.state.showBand, true);
  assert.equal(doc.activeElement?.getAttribute('data-fk'), 'show-band');
});

test('a11y: the headline is announced once per change in a polite status region, not by re-reading the whole results', async () => {
  const { root, store } = await page();
  const status = root.querySelector('[role=status][aria-live=polite].sr');
  assert.ok(status);
  assert.equal(root.querySelector('.results')?.getAttribute('aria-live') ?? null, null);
  await store.loadExample();
  await store.set('household', 'care.enabled', false); await store.set('household', 'equityRelease.downsize', false); // the home and care plan is tested in stage 21
  for (const band of ['80-84', '85-89', '90-94', '95-99', '100+']) for (const [line, v] of Object.entries({ bills: 0, holidays: 0, car: 0, extras: 80000 })) await store.set('household', `outgoingsTable.${band}.${line}`, v);
  store.setScreen('results');
  const first = status.textContent;
  assert.match(first, /Funds exhausted at age|Funds last/);
  store.setBasis('actual'); // same headline: no new announcement text
  assert.equal(status.textContent, first);
  await store.set('household', 'endAge', 90);
  assert.ok(status.textContent.length > 0);
});

test('a11y: status is not conveyed by colour alone (1.4.1): banners, notes and shortfall rows carry words or signs', async () => {
  const { root, store } = await page();
  await store.loadExample();
  await store.set('household', 'care.enabled', false); await store.set('household', 'equityRelease.downsize', false); // the home and care plan is tested in stage 21
  for (const band of ['80-84', '85-89', '90-94', '95-99', '100+']) for (const [line, v] of Object.entries({ bills: 0, holidays: 0, car: 0, extras: 80000 })) await store.set('household', `outgoingsTable.${band}.${line}`, v);
  store.setScreen('results');
  const banner = root.querySelector('.scenario-detail');
  assert.match(banner.querySelector('h2').textContent, /Funds exhausted|Funds last/);
  for (const n of root.querySelectorAll('.note')) assert.ok(n.textContent.trim().length > 10, 'each note says what it means in words');
  const heads = [...root.querySelectorAll('.t thead th')].map((th) => th.textContent);
  for (const td of root.querySelectorAll('td.bad')) {
    const col = heads[[...td.parentElement.children].indexOf(td)];
    assert.match(col, /Unfunded shortfall|Surplus/, 'a red figure sits in a column whose heading says what it is');
    if (/Unfunded/.test(col)) assert.ok(td.closest('tr').classList.contains('short'), 'an unfunded year is also tinted');
    else assert.match(td.textContent, /^−/, 'a red surplus figure is a negative number');
  }
  assert.ok(root.querySelector('.key li'), 'the chart has a text key');
});

test('a11y: reduced motion is respected and the page language is set', () => {
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.match(readFileSync(new URL('../src/ui/page.html', import.meta.url), 'utf8'), /<html lang="en-GB">/);
});
