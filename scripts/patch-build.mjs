/**
 * patch-build.mjs
 *
 * Workaround for a known @crxjs/vite-plugin@2.0.0-beta bug:
 * The plugin injects a bare `pull;` identifier expression into the content
 * script bundle. Since `pull` is never defined in the bundle scope, the
 * browser throws:  ReferenceError: pull is not defined
 *
 * This script removes every occurrence of that stray statement from all
 * JS files in dist/assets/ after the Vite build completes.
 */

import { readdir, readFile, writeFile } from 'fs/promises';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

// Use fileURLToPath for correct Windows path resolution
const __dirname = dirname(fileURLToPath(import.meta.url));
const DIST_ASSETS = resolve(__dirname, '../dist/assets');

console.log(`[patch-build] Scanning: ${DIST_ASSETS}`);

const FILES = await readdir(DIST_ASSETS).catch((e) => {
  console.error(`[patch-build] ERROR reading dist/assets: ${e.message}`);
  return [];
});

const JS_FILES = FILES.filter(f => f.endsWith('.js'));
console.log(`[patch-build] Found ${JS_FILES.length} JS file(s) to check.`);

let patchedCount = 0;

for (const file of JS_FILES) {
  const filePath = resolve(DIST_ASSETS, file);
  const original = await readFile(filePath, 'utf8');

  // Remove the stray bare `pull;` expression injected by crxjs beta
  const patched = original.replace(/\bpull;/g, '/* crxjs-patch */');

  if (patched !== original) {
    await writeFile(filePath, patched, 'utf8');
    patchedCount++;
    console.log(`[patch-build] ✓ Fixed: dist/assets/${file}`);
  }
}

if (patchedCount === 0) {
  console.log('[patch-build] No stray pull; statements found — nothing to patch.');
} else {
  console.log(`[patch-build] Done. Patched ${patchedCount} file(s).`);
}
