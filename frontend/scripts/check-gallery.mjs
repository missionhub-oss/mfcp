// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Gallery coverage check: scans every .vue under app/components, confirms a sibling .demo.ts exists,
and counts the demos that actually appear on the canvas (shared + canvasOrder).
No component list to maintain; rerun after adding or renaming components; exits non-zero when a demo is missing.
Usage:
  npm --prefix frontend run check:gallery
  node scripts/check-gallery.mjs --quiet     # only print on failure
*/

import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {join, relative, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const componentsRoot = fileURLToPath(new URL('../app/components', import.meta.url));   // component directory resolved from the script location
const primitivesFile = fileURLToPath(new URL('../app/gallery/primitives.ts', import.meta.url));
const quiet = process.argv.includes('--quiet');                                       // lets CI print errors only

// --- Collect files recursively: only .vue matters; other component file types are ignored ---
function walk(directory) {
  const files = [];
  for (const entry of readdirSync(directory, {withFileTypes: true})) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...walk(path));
    else files.push(path);
  }
  return files;
}

const vueFiles = walk(componentsRoot).filter(file => file.endsWith('.vue'));
const demoFiles = walk(componentsRoot).filter(file => file.endsWith('.demo.ts'));
const missing = vueFiles.filter(file => !existsSync(file.replace(/\.vue$/, '.demo.ts')));   // the demo must share the name and directory

// --- Canvas set: shared marks cross-page components; canvasOrder decides whether it actually appears ---
const sharedDemos = demoFiles.filter(file => /shared:\s*true/.test(readFileSync(file, 'utf8')));
const sharedCanvasDemos = sharedDemos.filter(file => /canvasOrder\s*:/.test(readFileSync(file, 'utf8')));
const primitives = readFileSync(primitivesFile, 'utf8');
const canvasCount = sharedCanvasDemos.length + (primitives.match(/canvasOrder\s*:/g) ?? []).length;
const shellOnly = ['account/AccountDialog', 'account/AccountTrigger'];   // shell overlays are not suitable for the canvas on their own

// --- Output: report coverage on success, list every component missing a demo on failure ---
if (missing.length) {
  console.error(`Gallery coverage: ${vueFiles.length - missing.length}/${vueFiles.length} components have demos; ${missing.length} missing.`);
  for (const file of missing) {
    console.error(`- ${relative(componentsRoot, file).split(sep).join('/')}`);
  }
  process.exitCode = 1;
} else if (!quiet) {
  console.log(`Gallery coverage: ${vueFiles.length}/${vueFiles.length} components have demos; ` +
    `${sharedCanvasDemos.length}/${sharedDemos.length} shared on canvas; ${canvasCount} canvas items; 0 missing.`);
  const unplaced = sharedDemos
    .filter(file => !/canvasOrder\s*:/.test(readFileSync(file, 'utf8')))
    .map(file => relative(componentsRoot, file).replace(/\.demo\.ts$/, '').split(sep).join('/'))
    .filter(key => !shellOnly.includes(key));
  if (unplaced.length) console.log(`shared demos without canvasOrder: ${unplaced.join(', ')}`);
}
