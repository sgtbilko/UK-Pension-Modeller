// src/ui/render/results.js — headline, tiles, notes, unfunded total and the year-by-year table (spec 7.2a, 4.11).
// Version 0.7, 26 December 2026 (goal-seek tiles in a Scenarios section; detail and inheritance tax collapsible). Earlier: v0.6, 25 December 2026 (stage 20: Year by year stays open). Earlier: v0.5, 23 December 2026 (scenario tiles replace the view switch and banner). Earlier: v0.4, 22 December 2026 (stage 17: the death-run view switch). Earlier: v0.3, 20 December 2026 (stage 14: CSV downloads; no live region here, the page announces the headline). Earlier: v0.2 (stage 10: chart, key, goal-seek tiles, scenario facts). Earlier: v0.1 (stage 9). Reads only the store's view.
import { h } from '../dom.js';
import { columnsFor } from '../../output/table.js';
import { gbp } from '../../output/display.js';
import { DEATH_LABEL, SCENARIO_NOTES } from '../../output/headline.js';
import { renderChart } from './chart.js';
import { downloadText } from '../download.js';
import { screenOf, screenLabel } from '../placement.js';
import { sectionList, jumpTo } from './sections.js';

const tile = (t) => h('div', { class: `tile${t.alert ? ' alert' : t.warn ? ' warn' : t.good ? ' good' : ''}` },
  h('span', { class: 'tile-label' }, t.label), h('span', { class: 'tile-value' }, t.value), h('span', { class: 'tile-note' }, t.note));

function table(rows, ids) {
  const columns = columnsFor(ids);
  const cell = (c, r) => {
    const v = r[c.key];
    if (c.align === 'left') return h('td', { class: 'left' }, v);
    const bad = (c.key === 'unfunded' && v > 0.5) || (c.key === 'surplus' && v < -0.5);
    return h('td', { class: bad ? 'num bad' : 'num' }, Math.abs(v) < 0.5 ? '–' : gbp(v));
  };
  return h('div', { class: 'table-wrap', tabindex: '0', role: 'region', 'aria-label': 'Year by year table, scrolls sideways' },
    h('table', { class: 't' },
      h('thead', {}, h('tr', {}, columns.map((c) => h('th', { scope: 'col', class: c.align === 'left' ? 'left' : 'num' }, c.label)))),
      h('tbody', {}, rows.map((r) => h('tr', { class: r.unfunded > 0.5 ? 'short' : '' }, columns.map((c) => cell(c, r)))))));
}

/** Messages shown in place of results. */
function placeholder(st) {
  if (st.status === 'running') return h('section', { class: 'box' }, h('p', {}, 'Running the model…'));
  if (st.status === 'error') return h('section', { class: 'box bad-box' }, h('h2', {}, 'The model could not run'), h('p', {}, st.message));
  const items = st.errors.filter((e) => e.message === 'is required' || st.status === 'invalid');
  return h('section', { class: 'box' },
    h('h2', {}, st.status === 'blank' ? 'Fill in the required inputs to see results' : 'Some inputs need attention'),
    h('p', {}, 'Or choose Load example in the header to see a worked household.'),
    h('ul', {}, items.map((e) => {
      const [first, ...rest] = e.path.split('.'); const scope = first, path = rest.join('.');
      const tab = screenOf(scope, path);
      const text = `${e.path.replace(/^(you|spouse)\./, (m) => `${m[0].toUpperCase()}${m.slice(1, -1)}: `).replace(/^household\.datedItems\.(\d+)\./, (_, i) => `Dated item ${+i + 1}: `).replace(/: startMonth$/, ': month').replace(/: endMonth$/, ': end month')} ${e.message}`;
      return h('li', {}, tab ? `${text} (${screenLabel(tab)})` : text);
    })));
}

/** A download button: the file is made when it is pressed, in the display basis showing then. */
function csvButton(store, kind, label) {
  return h('button', { class: 'btn', type: 'button', 'data-csv': kind,
    onclick: () => downloadText(store.csvFileName(kind), `\uFEFF${store.csvText(kind)}`, 'text/csv;charset=utf-8') }, label);
}

/** A collapsible section: closed until opened, and then kept that way when results redraw. */
function fold(st, key, title, note, ...content) {
  return h('details', { class: `fold fold-${key}`, open: !!st.open[key], ontoggle: (e) => { st.open[key] = e.currentTarget.open; } },
    h('summary', { 'data-fk': key }, h('span', { class: 'sum-title' }, title),
      h('span', { class: 'sum-action', 'aria-hidden': 'true' }, h('span', { class: 'when-closed' }, 'Show'), h('span', { class: 'when-open' }, 'Hide')),
      h('span', { class: 'tile-note' }, note)),
    ...content);
}

/**
 * The scenario section under the graph: the goal-seek tiles, always shown, then the what-if detail, collapsible.
 */
function scenarioSection(st, hd, goals) {
  const facts = [...(hd.exhausted ? [{ label: 'When the money runs out', text: hd.exhausted.sentence }] : []), ...hd.facts, { label: 'Total unfunded shortfall', text: hd.unfunded.text }];
  return h('section', { class: 'box whatif' }, h('h2', {}, 'Scenarios'),
    goals.length ? h('div', { class: 'tiles goals' }, goals.map(tile)) : null,
    fold(st, 'scenarios', 'Scenario detail', `${facts.map((f) => f.label).join(', ')}.`,
      h('div', { class: 'facts' }, facts.map((f) => h('div', {}, h('span', { class: 'tile-label' }, f.label), h('span', { class: 'fact' }, f.text))))));
}

/** The inheritance tax breakdown (spec 4.18). */
function ihtBox(st, iht) {
  return h('section', { class: 'box iht' }, fold(st, 'iht', 'Inheritance tax', iht.when,
    h('div', { class: 'table-wrap', tabindex: '0', role: 'region', 'aria-label': 'Inheritance tax breakdown' },
      h('table', { class: 'iht-table' }, h('tbody', {}, iht.rows.map((r) => h('tr', { class: r.total ? 'total' : '' },
        h('th', { scope: 'row' }, r.name), h('td', { class: 'num' }, gbp(r.amount))))))),
    ...iht.notes.map((n) => h('p', { class: 'note-small' }, n))));
}

/** A small table with a heading for each column; the first column names the row. */
function smallTable(label, heads, rows) {
  return h('div', { class: 'table-wrap', tabindex: '0', role: 'region', 'aria-label': label },
    h('table', { class: 'home-table' },
      h('thead', {}, h('tr', {}, heads.map(([text, num]) => h('th', { scope: 'col', class: num ? 'num' : 'left' }, text)))),
      h('tbody', {}, rows.map((r) => h('tr', {}, r.map((v, i) => h(i ? 'td' : 'th', { class: heads[i][1] ? 'num' : 'left', scope: i ? undefined : 'row' }, v)))))));
}

/** The home and care section (spec 4.20), closed until opened. */
function homeCareBox(st, hc) {
  const money = (v) => (Math.abs(v) < 0.5 ? '–' : gbp(v));
  const costHeads = [['Tax year'], ['Care at home', true], ['Retirement home', true], ['Nursing care', true], ['Total care', true],
    ...(hc.hasMortgage ? [['Mortgage owed at year end', true]] : [])];
  return h('section', { class: 'box home-care' }, fold(st, 'home', 'Home and care', 'Timeline, care costs, lifetime mortgage and house sale.',
    ...hc.notes.map((n) => h('p', { class: 'note-small' }, n)),
    hc.cash ? h('div', { class: 'cash-needed' }, h('p', {}, hc.cash.text), hc.cash.warning ? h('p', { class: 'note warn' }, hc.cash.warning) : null) : null,
    h('h3', {}, 'Timeline'),
    smallTable('Home and care timeline', [['When'], ['Ages'], ['What happens']], hc.timeline.map((e) => [e.date, e.ages, e.text])),
    hc.years.length ? [h('h3', {}, hc.hasMortgage ? 'Care costs and lifetime mortgage' : 'Care costs'),
      smallTable('Care costs by tax year', costHeads, hc.years.map((y) => [y.taxYear, money(y.home), money(y.retirementHome), money(y.nursing), money(y.total),
        ...(hc.hasMortgage ? [money(y.owed)] : [])]))] : null,
    h('h3', {}, 'House sale'),
    h('p', { class: 'note-small' }, hc.saleText),
    hc.sale ? h('div', { class: 'table-wrap', tabindex: '0', role: 'region', 'aria-label': 'House sale breakdown' },
      h('table', { class: 'iht-table' }, h('tbody', {}, hc.sale.map((r) => h('tr', { class: r.total ? 'total' : '' },
        h('th', { scope: 'row' }, r.name), h('td', { class: 'num' }, gbp(r.amount))))))) : null));
}

/**
 * The overall position in each run, one tile each (spec 4.17, 7.2a). With a spouse they are buttons that choose
 * the run shown in the graph and the rest of the screen.
 */
function scenarioTiles(store, v) {
  const many = v.scenarios.length > 1;
  const card = (t) => {
    const on = many && v.run === t.id;
    const cls = `scenario${t.alert ? ' alert' : t.good ? ' good' : ''}`;
    const body = [h('span', { class: 'tile-label' }, `${on ? '✓ ' : ''}${t.label}`), h('span', { class: 'tile-value' }, t.value), h('span', { class: 'tile-note' }, t.note),
      (t.lines ?? []).map((l) => h('span', { class: `tile-note line ${l.kind}` }, l.text))];
    return many
      ? h('button', { type: 'button', class: cls, 'data-run': t.id, 'data-fk': `run-${t.id}`, 'aria-pressed': String(on), disabled: !t.available, onclick: () => store.setViewRun(t.id) }, body)
      : h('div', { class: cls }, body);
  };
  return h('div', { class: 'scenarios', role: 'group', 'aria-label': many ? 'Choose which scenario the graph and results show' : 'Overall position' }, v.scenarios.map(card));
}

/** The results with a list down the side that jumps to each part of the page (spec 7.2). */
function withJumpList(root) {
  const parts = [['top', 'Overview', '.scenarios'], ['graph', 'Graph', '.chart-box'], ['figures', 'Key figures', '.tiles'],
    ['scenarios', 'Scenarios', '.whatif'], ['home', 'Home and care', '.home-care'], ['iht', 'Inheritance tax', '.iht'], ['years', 'Year by year', '.years']]
    .map(([id, text, selector]) => ({ id, text, el: [...root.children].find((c) => c.matches(selector)) })).filter((p) => p.el);
  const list = sectionList('Sections of Results', parts.map((p) => [p.id, p.text]), (id) => jumpTo(parts.find((p) => p.id === id).el), { jump: true });
  return h('div', { class: 'with-side' }, list.el, root);
}

/** @returns {HTMLElement} */
export function renderResults(store) {
  const st = store.state, v = store.view();
  const root = h('div', { class: 'results' });
  if (!v) { root.append(placeholder(st)); return root; }
  const { headline: hd, table: rows } = v;
  if (hd.incomeGap) root.append(h('div', { class: 'note warn income-gap' }, hd.incomeGap.text));
  root.append(scenarioTiles(store, v));
  const chosen = v.scenarios.find((x) => x.id === v.run);
  // Heard by screen readers only: the tiles above show the same on screen.
  root.append(h('div', { class: 'scenario-detail sr' }, h('h2', {}, `${chosen.label}: ${chosen.value}. ${chosen.lines.map((l) => l.text).join(' ')}`)));
  const chart = renderChart(store, v);
  chart.classList.add('chart-box');
  root.append(chart);
  const isGoal = (k) => k.startsWith('retire_') || k === 'spending';
  const entries = Object.entries(hd.tiles);
  root.append(h('div', { class: 'tiles' }, entries.filter(([k]) => !isGoal(k)).map(([, t]) => tile(t))));
  // The cash gap note is in the scenario tiles.
  const notes = hd.notes.filter((n) => !SCENARIO_NOTES.includes(n.kind));
  if (hd.warnings.length || notes.length) {
    root.append(h('div', { class: 'notes' }, [...hd.warnings.map((t) => ({ kind: 'warn', text: t })), ...notes]
      .map((n) => h('div', { class: `note ${n.kind}` }, n.text))));
  }
  root.append(scenarioSection(st, hd, entries.filter(([k]) => isGoal(k)).map(([, t]) => t)));
  if (hd.homeCare) root.append(homeCareBox(st, hd.homeCare));
  if (hd.iht.rows) root.append(ihtBox(st, hd.iht));
  root.append(h('section', { class: 'box years' }, fold(st, 'years', 'Year by year',
    `${v.run === 'both' ? '' : `${DEATH_LABEL[v.run]} run. `}Household totals in ${hd.basisName}, ${hd.people.length > 1 ? 'income tax by person, both ages in the age column' : 'one row per tax year'}.`,
    h('div', { class: 'row end' },
      csvButton(store, 'annual', 'Download annual CSV'),
      csvButton(store, 'monthly', 'Download monthly CSV')),
    table(rows, hd.people),
    h('p', { class: 'muted' }, 'Surplus / shortfall is salary, bonus, pensions, annuity, planned DC withdrawals and net home sale money, less pension contributions, income tax, NI, outgoings and dated items.'))));
  return withJumpList(root);
}
