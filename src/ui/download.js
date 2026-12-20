// src/ui/download.js — hands a text file to the browser as a download. Nothing is sent anywhere. Version 0.1, 20 December 2026 (stage 14).
import { h } from './dom.js';

/** @returns {boolean} false when the browser cannot make a download link (the tests' DOM) */
export function downloadText(name, text, type) {
  if (typeof URL.createObjectURL !== 'function') return false;
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = h('a', { href: url, download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
