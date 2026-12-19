// build.js — joins src/ (except cli/) into one self-contained index.html (spec 7.1, plan stage 9).
// Version 0.1, 18 December 2026. Usage: node build.js [outfile]   (default dist/index.html)
// Needs the dev dependency esbuild (npm install). Only src/ui/main.js and what it imports are bundled.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

export async function buildPage() {
  const out = await build({
    entryPoints: [resolve(here, 'src/ui/main.js')], bundle: true, format: 'esm', platform: 'browser',
    write: false, minify: true, target: 'es2022', legalComments: 'none',
  });
  const script = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  const css = readFileSync(resolve(here, 'src/ui/styles.css'), 'utf8');
  const page = readFileSync(resolve(here, 'src/ui/page.html'), 'utf8');
  return page.replace('/*STYLES*/', () => css).replace('/*SCRIPT*/', () => script);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = resolve(process.argv[2] ?? resolve(here, 'dist/index.html'));
  mkdirSync(dirname(file), { recursive: true });
  const html = await buildPage();
  writeFileSync(file, html);
  console.log(`${file}: ${(html.length / 1024).toFixed(0)} KB`);
}
