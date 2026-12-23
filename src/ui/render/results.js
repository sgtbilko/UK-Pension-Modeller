// src/ui/render/results.js — headline, tiles, notes, unfunded total and the year-by-year table (spec 7.2a, 4.11).
// Version 0.5, 23 December 2026 (scenario tiles replace the view switch and banner). Earlier: v0.4, 22 December 2026 (stage 17: the death-run view switch). Earlier: v0.3, 20 December 2026 (stage 14: CSV downloads; no live region here, the page announces the headline). Earlier: v0.2 (stage 10: chart, key, goal-seek tiles, scenario facts). Earlier: v0.1 (stage 9). Reads only the store's view.
import { h } from '../dom.js';
import { COLUMNS } from '../../output/table.js';
import { gbp } from '../../output/display.js';
import { DEATH_LABEL } from '../../output/headline.js';
import { renderChart } from './chart.js';
import { downloadText } from '../download.js';
import { screenOf, screenLabel } from '../placement.js';

const tile = (t) => h('div', { class: `tile${t.alert ? ' alert' : t.good ? ' good' : ''}` },
  h('span', { class: 'tile-label' }, t.label), h('span', { class: 'tile-value' }, t.value), h('span', { class: 'tile-note' }, t.note));

function table(rows) {
  const cell = (c, r) => {
    const v = r[c.key];
    if (c.align === 'left') return h('td', { class: 'left' }, v);
    const bad = (c.key === 'unfunded' && v > 0.5) || (c.key === 'surplus' && v < -0.5);
    return h('td', { class: bad ? 'num bad' : 'num' }, Math.abs(v) < 0.5 ? '–' : gbp(v));
  };
  return h('div', { class: 'table-wrap', tabindex: '0', role: 'region', 'aria-label': 'Year by year table, scrolls sideways' },
    h('table', { class: 't' },
      h('thead', {}, h('tr', {}, COLUMNS.map((c) => h('th', { scope: 'col', class: c.align === 'left' ? 'left' : 'num' }, c.label)))),
      h('tbody', {}, rows.map((r) => h('tr', { class: r.unfunded > 0.5 ? 'short' : '' }, COLUMNS.map((c) => cell(c, r)))))));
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
      const text = `${e.path.replace(/^(you|spouse)\./, (m) => `${m[0].toUpperCase()}${m.slice(1, -1)}: `).replace(/^household\.datedItems\.(\d+)\./, (_, i) => `Dated item ${+i + 1}: `)} ${e.message}`;
      return h('li', {}, tab ? `${text} (${screenLabel(tab)})` : text);
    })));
}

/** A download button: the file is made when it is pressed, in the display basis showing then. */
function csvButton(store, kind, label) {
  return h('button', { class: 'btn', type: 'button', 'data-csv': kind,
    onclick: () => downloadText(store.csvFileName(kind), `\uFEFF${store.csvText(kind)}`, 'text/csv;charset=utf-8') }, label);
}

/** The inheritance tax breakdown (spec 4.18). */
function ihtBox(iht) {
  return h('section', { class: 'box iht' }, h('h2', {}, 'Inheritance tax'), h('p', { class: 'tile-note' }, iht.tile.note),
    h('div', { class: 'table-wrap', tabindex: '0', role: 'region', 'aria-label': 'Inheritance tax breakdown' },
      h('table', { class: 'iht-table' }, h('tbody', {}, iht.rows.map((r) => h('tr', { class: r.total ? 'total' : '' },
        h('th', { scope: 'row' }, r.name), h('td', { class: 'num' }, gbp(r.amount))))))),
    ...iht.notes.map((n) => h('p', { class: 'note-small' }, n)));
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
    const body = [h('span', { class: 'tile-label' }, `${on ? '✓ ' : ''}${t.label}`), h('span', { class: 'tile-value' }, t.value), h('span', { class: 'tile-note' }, t.note)];
    return many
      ? h('button', { type: 'button', class: cls, 'data-run': t.id, 'data-fk': `run-${t.id}`, 'aria-pressed': String(on), disabled: !t.available, onclick: () => store.setViewRun(t.id) }, body)
      : h('div', { class: cls }, body);
  };
  return h('div', { class: 'scenarios', role: 'group', 'aria-label': many ? 'Choose which scenario the graph and results show' : 'Overall position' }, v.scenarios.map(card));
}

/** Today's money or actual values, for everything on this screen and the CSV files (spec 7.2). */
function basisSwitch(store) {
  const option = (id, label) => h('button', { type: 'button', 'data-basis': id, 'data-fk': `basis-${id}`, 'aria-pressed': String(store.state.basis === id),
    onclick: () => store.setBasis(id) }, `${store.state.basis === id ? '✓ ' : ''}${label}`);
  return h('div', { role: 'group', 'aria-label': 'Display basis', class: 'view-switch' }, option('today', "Today's money"), option('actual', 'Actual values'));
}

/** @returns {HTMLElement} */
export function renderResults(store) {
  const st = store.state, v = store.view();
  const root = h('div', { class: 'results' });
  if (!v) { root.append(placeholder(st)); return root; }
  const { headline: hd, table: rows } = v;
  const ex = hd.exhausted;
  root.append(h('div', { class: 'switches' }, basisSwitch(store)));
  root.append(scenarioTiles(store, v));
  const title = ex ? ex.title : hd.lasts.title;
  root.append(h('div', { class: 'scenario-detail' }, h('h2', {}, v.run === 'both' ? title : `${DEATH_LABEL[v.run]}: ${title}`), h('p', {}, ex ? ex.text : hd.lasts.text)));
  root.append(renderChart(store, v));
  root.append(h('div', { class: 'tiles' }, Object.values(hd.tiles).map(tile)));
  if (hd.warnings.length || hd.notes.length) {
    root.append(h('div', { class: 'notes' }, [...hd.warnings.map((t) => ({ kind: 'warn', text: t })), ...hd.notes]
      .map((n) => h('div', { class: `note ${n.kind}` }, n.text))));
  }
  root.append(h('section', { class: 'facts' }, [...hd.facts, { label: 'Total unfunded shortfall', text: hd.unfunded.text }]
    .map((f) => h('div', {}, h('span', { class: 'tile-label' }, f.label), h('span', { class: 'fact' }, f.text)))));
  if (hd.iht.rows) root.append(ihtBox(hd.iht));
  root.append(h('section', { class: 'box' }, h('details', {},
    h('summary', {}, h('span', { class: 'sum-title' }, 'Year by year'),
      h('span', { class: 'tile-note' }, `${v.run === 'both' ? '' : `${DEATH_LABEL[v.run]} run. `}Household totals in ${hd.basisName}, both ages in the age column. Select to show.`)),
    h('div', { class: 'row end' },
      csvButton(store, 'annual', 'Download annual CSV'),
      csvButton(store, 'monthly', 'Download monthly CSV')),
    table(rows))));
  return root;
}
