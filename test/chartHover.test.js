import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { h } from '../src/ui/dom.js';
import { nearest, withHover } from '../src/ui/render/chartHover.js';

const pts = (ys, values) => ys.map((y, i) => ({ x: 100 * (i + 1), y, value: values[i], year: `${2030 + i}-${31 + i}` }));
const lines = () => [
  { id: 'a', label: 'Cash ISAs', colour: '#000', hideZero: true, points: pts([300, 280, 280], [50, 70, 70]) },
  { id: 'b', label: 'DC pots', colour: '#111', hideZero: true, points: pts([200, 180, 280], [1000, 1200, 0]) },
];

test('chart hover: nearest line within reach; an empty band has no line of its own', () => {
  const l = lines();
  assert.equal(nearest(l, 205, 182, 10).line.id, 'b');
  assert.equal(nearest(l, 205, 182, 10).i, 1);
  assert.equal(nearest(l, 150, 190, 10).line.id, 'b', 'between two years, on the line');
  assert.equal(nearest(l, 200, 230, 10), null);
  assert.equal(nearest(l, 300, 280, 10).line.id, 'a');
});

test('chart hover: mouse shows the dot and the value; arrows step years and lines; Escape closes; touch ignored', () => {
  const dom = new JSDOM('<body></body>');
  const saved = { window: global.window, document: global.document, Node: global.Node };
  Object.assign(global, { window: dom.window, document: dom.window.document, Node: dom.window.Node });
  try {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: 900 });
    const box = withHover(svg, lines(), 900, 380);
    document.body.append(h('div', {}, box));
    const tip = box.querySelector('.chart-tip'), dot = box.querySelector('.hover-dot');
    const move = (x, y, type) => {
      const e = new window.MouseEvent('pointermove', { bubbles: true, clientX: x, clientY: y });
      Object.defineProperty(e, 'pointerType', { value: type });
      svg.dispatchEvent(e);
    };
    move(100, 201, 'touch'); assert.ok(tip.hidden);
    move(100, 201, 'mouse');
    assert.equal(tip.textContent, 'DC pots2030/31: £1,000');
    assert.equal(dot.getAttribute('cx'), '100'); assert.equal(dot.getAttribute('visibility'), 'visible');
    move(100, 100, 'mouse'); assert.ok(tip.hidden);
    const press = (key) => box.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    press('ArrowRight'); assert.equal(tip.textContent, 'DC pots2030/31: £1,000');
    press('ArrowRight'); assert.equal(tip.textContent, 'DC pots2031/32: £1,200');
    press('ArrowDown'); assert.equal(tip.textContent, 'Cash ISAs2031/32: £70');
    press('ArrowUp'); press('End'); assert.equal(tip.textContent, 'Cash ISAs2032/33: £70', 'the DC pot has run out');
    press('Escape'); assert.ok(tip.hidden); assert.equal(dot.getAttribute('visibility'), 'hidden');
  } finally { Object.assign(global, saved); }
});
