// src/ui/dom.js — a tiny element builder. Version 0.1, 18 December 2026 (stage 9).
/**
 * h('div', { class: 'x', onclick: fn, style: {…}, hidden: true }, child, 'text', [children])
 * Keys starting with 'on' are event listeners; 'value' and 'checked' are set as properties.
 */
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k === 'value' || k === 'checked' || k === 'disabled' || k === 'hidden') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  const add = (c) => {
    if (c === undefined || c === null || c === false) return;
    if (Array.isArray(c)) c.forEach(add);
    else el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  };
  kids.forEach(add);
  return el;
}

/** Removes the children of a node and puts the new ones in. */
export function setChildren(el, ...kids) {
  el.replaceChildren();
  kids.flat(Infinity).forEach((c) => { if (c !== undefined && c !== null && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c))); });
}
