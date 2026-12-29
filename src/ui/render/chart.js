// src/ui/render/chart.js — the hand-built SVG chart, tabs, band tick box and colour key (spec 7.2a, 7.3).
// Version 0.5, 26 December 2026 (dot and value on hover, chartHover.js). Earlier: v0.4, 23 December 2026 (markers labelled on the graph only, in as many rows as needed). Earlier: v0.3, 22 December 2026 (stage 17: no scenario range on a death run). Earlier: v0.2, 20 December 2026 (stage 14: tab pattern with panel and arrow keys, outlined areas). Earlier: v0.1 (stage 10). Draws what output/chart.js gives it.
import { h } from '../dom.js';
import { LAYERS } from '../../output/chart.js';
import { gbpShort, monthName } from '../../output/display.js';
import { ymOf } from '../../core/clock.js';
import { withHover } from './chartHover.js';

const NS = 'http://www.w3.org/2000/svg';
function s(tag, attrs = {}, ...kids) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) el.setAttribute(k, v);
  kids.flat().forEach((c) => { if (c) el.append(typeof c === 'string' ? document.createTextNode(c) : c); });
  return el;
}

const W = 900, H = 380, M = { l: 64, r: 16, t: 44, b: 30 };

/** A round upper limit and tick step for an axis. */
function niceScale(max) {
  if (max <= 0) return { top: 1000, step: 250 }; // nothing to show: a plain £0 to £1k axis
  const raw = max / 4, pow = 10 ** Math.floor(Math.log10(raw)), f = raw / pow;
  const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * pow;
  return { top: Math.ceil(max / step) * step, step };
}

function frame(data, maxY, top) {
  const sc = niceScale(maxY);
  const X = (x) => M.l + ((x - data.x0) / (data.x1 - data.x0)) * (W - M.l - M.r);
  const Y = (y) => H - M.b - (y / sc.top) * (H - top - M.b);
  const g = [];
  for (let v = 0; v <= sc.top + 1e-9; v += sc.step) {
    g.push(s('line', { x1: M.l, x2: W - M.r, y1: Y(v), y2: Y(v), stroke: '#E3E6EC' }));
    g.push(s('text', { x: M.l - 8, y: Y(v) + 4, 'text-anchor': 'end', 'font-size': 11, fill: '#5B6577' }, gbpShort(v)));
  }
  // A tick for every year, labelled every five years, or more often on short spans (spec 4.20).
  const first = Math.ceil(data.x0), span = data.x1 - data.x0, every = span > 20 ? 5 : span > 10 ? 2 : 1;
  for (let yr = first; yr <= data.x1; yr++) {
    const labelled = yr % every === 0;
    g.push(s('line', { x1: X(yr), x2: X(yr), y1: H - M.b, y2: H - M.b + (labelled ? 6 : 3), stroke: '#8A93A3' }));
    if (labelled) g.push(s('text', { x: X(yr), y: H - 8, 'text-anchor': 'middle', 'font-size': 11, fill: '#5B6577' }, String(yr)));
  }
  return { X, Y, g, sc };
}

/**
 * Where each marker's label goes: the first row where it does not run into the label before it. A label that would
 * leave the chart on the right ends at its line instead.
 */
function layout(data) {
  const X = (x) => M.l + ((x - data.x0) / (data.x1 - data.x0)) * (W - M.l - M.r);
  const ends = [];
  const labels = [...data.marks].sort((a, b) => a.x - b.x).map((m) => {
    const x = X(m.x), width = m.text.length * 5.8, flip = x + 3 + width > W;
    const from = flip ? x - 3 - width : x + 3;
    let row = ends.findIndex((end) => end + 6 < from);
    if (row < 0) row = ends.length;
    ends[row] = from + width;
    return { m, row, flip };
  });
  return { labels, top: Math.max(M.t, 16 + ends.length * 11) };
}

/** Vertical markers with their labels, shaded ranges behind. */
function overlays(data, X, Y, { labels, top }) {
  const back = [], front = [];
  const shade = (r, fill, title) => back.push(s('rect', { x: X(r.from), y: top, width: Math.max(1, X(r.to) - X(r.from)), height: H - top - M.b, fill, opacity: 0.18 }, s('title', {}, title)));
  data.cashGap.forEach((r) => shade(r, '#E5A100', 'Cash gap'));
  data.shortfall.forEach((r) => shade(r, '#B42318', 'Unfunded shortfall'));
  labels.forEach(({ m, row, flip }) => {
    const x = X(m.x);
    const title = s('title', {}, `${m.text}, ${monthName(ymOf(m.month))}`);
    if (m.kind === 'reserve') {
      front.push(s('line', { x1: x, x2: x, y1: top - 4, y2: H - M.b, stroke: m.colour, 'stroke-dasharray': '4 3', 'stroke-width': 1.5 }, title));
      front.push(s('path', { d: `M${x} ${top - 10} l5 5 l-5 5 l-5 -5 z`, fill: m.colour }, title));
    } else {
      front.push(s('line', { x1: x, x2: x, y1: top - 4, y2: H - M.b, stroke: m.colour, 'stroke-width': m.kind === 'exhausted' ? 2.5 : 1.5, 'stroke-dasharray': m.kind === 'exhausted' ? '' : '2 3' }, title));
    }
    front.push(s('text', { x: flip ? x - 3 : x + 3, y: 12 + row * 11, 'text-anchor': flip ? 'end' : undefined, 'font-size': 10, fill: m.colour, 'font-weight': 600 }, m.text));
  });
  return { back, front };
}

function assetsSvg(data) {
  const bandMax = data.band ? Math.max(...data.band.optimistic.map((p) => p.total), ...data.band.pessimistic.map((p) => p.total)) : 0;
  const marks = layout(data);
  const { X, Y, g } = frame(data, Math.max(...data.points.map((p) => p.total), bandMax), marks.top);
  const x0 = data.x0, pts = data.points;
  let base = pts.map(() => 0);
  const layers = LAYERS.map((l) => {
    const lower = base, upper = pts.map((p, i) => base[i] + p.layers[l.id]);
    base = upper;
    const d = `M${X(x0)} ${Y(lower[0] ?? 0)} ` + pts.map((p, i) => `L${X(p.x)} ${Y(upper[i])}`).join(' ')
      + ' ' + [...pts].reverse().map((p, i) => `L${X(p.x)} ${Y(lower[pts.length - 1 - i])}`).join(' ') + ' Z';
    return s('path', { d: d.replace(/^M[\d.]+ [\d.]+ L/, 'M'), fill: l.colour, opacity: 0.92, stroke: '#1B2333', 'stroke-width': 1, 'stroke-linejoin': 'round' }, s('title', {}, l.label));
  });
  const { back, front } = overlays(data, X, Y, marks);
  const bandEls = [];
  if (data.band) {
    const line = (arr, dash) => s('path', { d: arr.map((p, i) => `${i ? 'L' : 'M'}${X(p.x)} ${Y(p.total)}`).join(' '), fill: 'none', stroke: '#1B2333', 'stroke-width': 1.5, 'stroke-dasharray': dash });
    const o = data.band.optimistic, p = data.band.pessimistic;
    bandEls.push(s('path', { d: o.map((q, i) => `${i ? 'L' : 'M'}${X(q.x)} ${Y(q.total)}`).join(' ') + ' ' + [...p].reverse().map((q) => `L${X(q.x)} ${Y(q.total)}`).join(' ') + ' Z', fill: '#1B2333', opacity: 0.1 }),
      line(o, '5 3'), line(p, '5 3'));
  }
  const line = (id, label, colour, arr, y, value, hideZero) => ({ id, label, colour, hideZero,
    points: arr.map((p, i) => ({ x: X(p.x), y: Y(y(p, i)), value: value(p, i), year: pts[i].taxYear })) });
  // Each band's line is its top edge in the stack; the value is the band's own.
  const edge = LAYERS.map((l, k) => line(l.id, l.label, l.colour, pts, (p) => LAYERS.slice(0, k + 1).reduce((t, m) => t + p.layers[m.id], 0), (p) => p.layers[l.id], true));
  const range = data.band ? [['optimistic', 'Optimistic scenario total'], ['pessimistic', 'Pessimistic scenario total']]
    .map(([id, label]) => line(id, label, '#FFFFFF', data.band[id], (p) => p.total, (p) => p.total)) : [];
  return { els: [...g, ...back, ...layers, ...bandEls, ...front], lines: [...edge, ...range] };
}

function incomeSvg(data) {
  const marks = layout(data);
  const { X, Y, g } = frame(data, Math.max(...data.points.map((p) => Math.max(p.netIncome, p.outgoings))), marks.top);
  const path = (key) => data.points.map((p, i) => `${i ? 'L' : 'M'}${X(p.x)} ${Y(Math.max(0, p[key]))}`).join(' ');
  const { back, front } = overlays(data, X, Y, marks);
  const line = (key, label, colour) => ({ id: key, label, colour, points: data.points.map((p) => ({ x: X(p.x), y: Y(Math.max(0, p[key])), value: p[key], year: p.taxYear })) });
  const els = [...g, ...back,
    s('path', { d: path('outgoings'), fill: 'none', stroke: '#B25E09', 'stroke-width': 2.5 }, s('title', {}, 'Outgoings')),
    s('path', { d: path('netIncome'), fill: 'none', stroke: '#0B6E6E', 'stroke-width': 2.5 }, s('title', {}, 'Net income')),
    ...front];
  return { els, lines: [line('netIncome', 'Net income', '#0B6E6E'), line('outgoings', 'Outgoings, care and dated items', '#B25E09')] };
}

/** @returns {HTMLElement} the chart box: tabs, band tick box, SVG, colour key */
export function renderChart(store, v) {
  const st = store.state, data = v.chart, tab = st.chartTab;
  const TABS = ['assets', 'income'];
  // ARIA tabs pattern: one tab stop (the selected tab), arrow keys, Home and End move between tabs.
  const onKey = (e) => {
    const i = TABS.indexOf(tab);
    const to = { ArrowRight: TABS[(i + 1) % TABS.length], ArrowLeft: TABS[(i + TABS.length - 1) % TABS.length], Home: TABS[0], End: TABS.at(-1) }[e.key];
    if (to) { e.preventDefault(); store.setChartTab(to); document.getElementById(`chart-tab-${to}`)?.focus(); }
  };
  const tabBtn = (id, label) => h('button', { type: 'button', role: 'tab', id: `chart-tab-${id}`, 'data-fk': `chart-tab-${id}`, 'aria-selected': String(tab === id),
    'aria-controls': 'chart-panel', tabindex: tab === id ? '0' : '-1', class: 'tab', onkeydown: onKey, onclick: () => store.setChartTab(id) }, label);
  const canBand = v.run === 'both' && !!st.results?.analysis?.band; // death runs have no scenario range
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', class: 'chart', 'aria-label': tab === 'assets'
    ? `Chart of household assets by year, ${v.headline.basisName}. ${v.headline.exhausted ? v.headline.exhausted.title : v.headline.lasts.title}.`
    : `Chart of net income against outgoings by year, ${v.headline.basisName}.` });
  const { els, lines } = tab === 'assets' ? assetsSvg(data) : incomeSvg(data);
  els.forEach((e) => svg.append(e));
  const items = tab === 'assets'
    ? LAYERS.map((l) => h('li', {}, h('span', { class: 'sw', style: { background: l.colour } }), l.label))
    : [h('li', {}, h('span', { class: 'sw', style: { background: '#0B6E6E' } }), 'Net income (income and withdrawals, less tax, NI and pension contributions)'), h('li', {}, h('span', { class: 'sw', style: { background: '#B25E09' } }), 'Outgoings, care and dated items')];
  // The markers are labelled on the graph, so their key entries show only on narrow screens, where those labels are too
  // small to read (styles.css). A screen reader gets them with their dates from the graph's description.
  const marks = [...data.marks].sort((a, b) => a.x - b.x).map((m) => h('li', { class: 'mark-key' }, h('span', { class: 'sw line', style: { borderColor: m.colour } }), `${m.text}, ${monthName(ymOf(m.month))}`));
  const marked = [...data.marks].sort((a, b) => a.x - b.x).map((m) => `${m.text}, ${monthName(ymOf(m.month))}`).join('; ');
  if (marked) svg.setAttribute('aria-label', `${svg.getAttribute('aria-label')} Markers: ${marked}.`);
  const extras = [data.cashGap.length ? h('li', {}, h('span', { class: 'sw', style: { background: '#E5A100', opacity: 0.4 } }), 'Cash gap') : null,
    data.shortfall.length ? h('li', {}, h('span', { class: 'sw', style: { background: '#B42318', opacity: 0.4 } }), 'Unfunded shortfall') : null,
    tab === 'assets' && data.band ? h('li', {}, h('span', { class: 'sw', style: { background: '#1B2333', opacity: 0.25 } }), 'Scenario range (pessimistic to optimistic)') : null];
  return h('section', { class: 'box chart-box' },
    h('div', { class: 'row between' },
      h('div', { role: 'tablist', 'aria-label': 'Chart view', class: 'tabs' }, tabBtn('assets', 'Assets'), tabBtn('income', 'Income and outgoings')),
      tab === 'assets' ? h('label', { class: 'check' }, h('input', { type: 'checkbox', 'data-fk': 'show-band', checked: st.showBand && canBand, disabled: !canBand, onchange: (e) => store.setShowBand(e.target.checked) }), 'Show scenario range') : null),
    h('div', { role: 'tabpanel', id: 'chart-panel', 'aria-labelledby': `chart-tab-${tab}` },
      withHover(svg, lines, W, H),
      h('ul', { class: 'key', 'aria-label': 'Colour key' }, items, extras, marks)));
}
