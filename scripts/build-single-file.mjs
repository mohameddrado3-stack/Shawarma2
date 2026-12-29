#!/usr/bin/env node
/**
 * Folds the built app into ONE html file with no external requests.
 *
 * Run:  node scripts/build-single-file.mjs
 * Out:  /downloads/shawarma-standalone.html
 *
 * Why a script and not a plugin: the requirement is that the saved file makes
 * zero network requests. That is easy to verify and easy to break, so the
 * verification lives next to the build rather than in someone's memory.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(ROOT, 'dist-singlefile');
const TARGET = '/downloads/shawarma-standalone.html';

const run = (args) =>
  execFileSync('npx', args, { cwd: ROOT, stdio: 'inherit', env: { ...process.env, CI: '1' } });

console.log('› building with the single-file config');
run(['vite', 'build', '--config', 'vite.singlefile.config.ts', '--outDir', 'dist-singlefile', '--emptyOutDir']);

const htmlPath = join(OUT_DIR, 'index.html');
let html = readFileSync(htmlPath, 'utf8');

// ---- inline every stylesheet ----
html = html.replace(/<link[^>]+rel="stylesheet"[^>]*>/g, (tag) => {
  const href = /href="([^"]+)"/.exec(tag)?.[1];
  if (!href) return '';
  const file = join(OUT_DIR, href.replace(/^\.?\//, ''));
  if (!existsSync(file)) throw new Error(`stylesheet not found for ${href}`);
  return `<style>\n${readFileSync(file, 'utf8')}\n</style>`;
});

// ---- inline every script ----
html = html.replace(/<script([^>]*)\ssrc="([^"]+)"([^>]*)><\/script>/g, (_tag, _a, src) => {
  const file = join(OUT_DIR, src.replace(/^\.?\//, ''));
  if (!existsSync(file)) throw new Error(`script not found for ${src}`);
  const code = readFileSync(file, 'utf8').replace(/<\/script>/gi, '<\\/script>');
  return `<script type="module">\n${code}\n</script>`;
});

// ---- a saved file cannot install a manifest; drop the reference ----
html = html.replace(/<link[^>]+rel="manifest"[^>]*>/g, '');

// ---- favicon as a data URI so nothing is fetched ----
const favicon = join(ROOT, 'public', 'favicon.ico');
if (existsSync(favicon)) {
  const b64 = readFileSync(favicon).toString('base64');
  html = html.replace(
    /<link[^>]+rel="(?:icon|apple-touch-icon)"[^>]*>/g,
    `<link rel="icon" href="data:image/x-icon;base64,${b64}" />`,
  );
}

// ---- drop any leftover modulepreload (it would 404 from file://) ----
html = html.replace(/<link[^>]+rel="modulepreload"[^>]*>/g, '');

// ---- fail loudly rather than ship a file that quietly needs the network ----
const offenders = [...html.matchAll(/\b(?:src|href)="((?!data:|#|mailto:)[^"]+)"/g)]
  .map((m) => m[1])
  .filter((url) => !url.startsWith('about:'));
if (offenders.length) {
  throw new Error(`still referencing external files: ${[...new Set(offenders)].join(', ')}`);
}

writeFileSync(TARGET, html, 'utf8');

const bytes = statSync(TARGET).size;
const leftovers = readdirSync(OUT_DIR).filter((f) => f !== 'index.html');
console.log(`\n› wrote ${TARGET}`);
console.log(`› size: ${(bytes / 1024 / 1024).toFixed(2)} MB (${bytes.toLocaleString()} bytes)`);
console.log(`› external references: 0`);
if (leftovers.length) console.log(`› note: unreferenced build files left in dist-singlefile: ${leftovers.join(', ')}`);
