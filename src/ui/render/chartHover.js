// src/ui/render/chartHover.js — the dot and value box on the chart's lines (spec 7.2a).
// Version 0.1, 26 December 2026. Mouse (or pen) near a line, or the arrow keys once the chart has focus.
// A line is { id, label, colour, points: [{ x, y, value, year }], hideZero }, with x and y in the SVG's viewBox units.
import { h } from '../dom.js';
import { gbp } from '../../output/display.js';

const NS = 'http://www.w3.org/2000/svg';
const REACH = 10; // screen pixels between the pointer and a line
/** '2030-31' as '2030/31'. */
const slashed = (taxYear) => taxYear.replace('-', '/');

/** A stacked band worth nothing that year has no line of its own: its edge is the band below. */
const shows = (line, i) => !line.hideZero || Math.round(line.points[i].value) !== 0;

function toSegment(px, py, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / len)) : 0;
  return Math.hypot(px - a.x - t * dx, py - a.y - t * dy);
}

/** The line and year under the pointer, or null when no line is within reach. */
export function nearest(lines, px, py, reach) {
  let best = null;
  for (const line of lines) {
    const pts = line.points;
    let i = 0;
    pts.forEach((p, k) => { if (Math.abs(p.x - px) < Math.abs(pts[i].x - px)) i = k; });
    if (!pts.length || !shows(line, i)) continue;
    const d = Math.min(toSegment(px, py, pts[Math.max(0, i - 1)], pts[i]), toSegment(px, py, pts[i], pts[Math.min(pts.length - 1, i + 1)]));
    if (d <= reach && (!best || d < best.d)) best = { line, i, d };
  }
  return best;
}

/** @returns {HTMLElement} the SVG wrapped with its value box */
export function withHover(svg, lines, width, height) {
  const dot = document.createElementNS(NS, 'circle');
  for (const [k, v] of Object.entries({ r: 5, stroke: '#1B2333', 'stroke-width': 2, class: 'hover-dot', 'pointer-events': 'none', visibility: 'hidden' })) dot.setAttribute(k, v);
  svg.append(dot);
  const tip = h('div', { class: 'chart-tip', hidden: true, 'aria-hidden': 'true' });
  const spoken = h('div', { class: 'sr', 'aria-live': 'polite' });
  let at = null, pressed = false;

  const onEscape = (e) => { if (e.key === 'Escape' || !box.isConnected) hide(); };
  const hide = () => {
    at = null; tip.hidden = true; dot.setAttribute('visibility', 'hidden'); spoken.textContent = '';
    document.removeEventListener('keydown', onEscape);
  };
  const show = (line, i) => {
    const p = line.points[i];
    at = { line, i };
    dot.setAttribute('cx', p.x); dot.setAttribute('cy', p.y); dot.setAttribute('fill', line.colour); dot.setAttribute('visibility', 'visible');
    tip.replaceChildren(h('strong', {}, line.label), h('span', {}, `${slashed(p.year)}: ${gbp(p.value)}`));
    tip.hidden = false;
    // Beside the dot, on the side with room, and below it near the top of the chart.
    tip.style.left = `${(p.x / width) * 100}%`; tip.style.top = `${(p.y / height) * 100}%`;
    tip.style.transform = `translate(${p.x > width / 2 ? 'calc(-100% - 8px)' : '8px'}, ${p.y < height / 4 ? '8px' : 'calc(-100% - 8px)'})`;
    document.addEventListener('keydown', onEscape);
  };

  /** The lines that exist in year i, lowest on screen first. */
  const stack = (i) => lines.filter((l) => shows(l, i)).sort((a, b) => b.points[i].y - a.points[i].y);
  const key = (line, i) => {
    show(line, i);
    spoken.textContent = `${line.label}, ${slashed(line.points[i].year)}, ${gbp(line.points[i].value)}`;
  };
  const onKey = (e) => {
    const n = lines[0]?.points.length ?? 0;
    if (!n || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    let i = at?.i ?? 0, line = at?.line ?? stack(0).at(-1);
    if (e.key === 'ArrowLeft') i = Math.max(0, i - 1);
    if (e.key === 'ArrowRight' && at) i = Math.min(n - 1, i + 1);
    if (e.key === 'Home') i = 0;
    if (e.key === 'End') i = n - 1;
    const here = stack(i);
    if (!here.length) return;
    // A band that has run out: move to the line nearest in height.
    if (!here.includes(line)) line = here.reduce((a, b) => (Math.abs(b.points[i].y - line.points[i].y) < Math.abs(a.points[i].y - line.points[i].y) ? b : a));
    const step = { ArrowUp: 1, ArrowDown: -1 }[e.key];
    if (step && at) line = here[Math.max(0, Math.min(here.length - 1, here.indexOf(line) + step))];
    key(line, i);
  };

  // Touch is left alone, so a finger on the chart still scrolls the page.
  const onMove = (e) => {
    if (e.pointerType === 'touch' || tip.contains(e.target)) return;
    const r = svg.getBoundingClientRect(), scale = r.width / width;
    if (!scale) return;
    const hit = nearest(lines, (e.clientX - r.left) / scale, (e.clientY - r.top) / scale, REACH / scale);
    if (hit) show(hit.line, hit.i); else if (at) hide();
  };

  const box = h('div', { class: 'chart-hover', tabindex: '0', role: 'group', 'data-fk': 'chart-values',
    'aria-label': 'Chart values. Left and right arrows move between tax years, up and down between lines, Escape closes.',
    onpointermove: onMove, onpointerleave: () => { pressed = false; hide(); }, onpointerdown: () => { pressed = true; },
    onpointerup: () => { pressed = false; }, onkeydown: onKey, onblur: hide,
    onfocus: () => { if (!pressed && lines[0]?.points.length) key(stack(0).at(-1), 0); } }, svg, tip, spoken);
  return box;
}
