// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Static output check: confirms every page, detail, data snapshot and roadmap source/image was actually generated.
Usage:
  node scripts/check-output.mjs            # check .output/public
  node scripts/check-output.mjs other-dist
*/

// --- Dependencies ---
import {existsSync, readFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {pageRoutes} from './page-routes.mjs';
import {reservedRoutes} from '../../site/content.mjs';

// --- Input: output root (defaults to .output/public) and build data ---
const root = resolve(process.argv[2] ?? '.output/public');
const data = JSON.parse(readFileSync(new URL('../.data/site.json', import.meta.url), 'utf8'));

// Record whatever is missing, then list it all at once instead of probing one by one
const missing = [];
const check = path => {
  if (!existsSync(join(root, path))) missing.push(path);
};
// Nuxt static route mapping: /news/ -> news/index.html, / -> index.html
const routeFile = route => route === '/' ? 'index.html' : `${route.slice(1)}index.html`;

// --- Fixed files: 404, GitHub Pages marker, data snapshots, icons ---
check('404.html');
check('.nojekyll');
check('data/profile-index.json');
check('data/tasks-data.json');
check('assets/favicon.svg');

// --- Static pages: derived from the app/pages tree, so new pages need no change here ---
for (const route of pageRoutes(fileURLToPath(new URL('../app/pages', import.meta.url)))) check(routeFile(route));

// --- Detail pages: must match entries in the build data one to one ---
for (const person of data.program.participants) {
  if (reservedRoutes.includes(person.login.toLowerCase())) continue;   // reserved paths do not generate profile pages
  check(routeFile(`/${person.login.toLowerCase()}/`));
}
for (const article of data.news) check(routeFile(`/news/${article.slug}/`));
for (const post of data.blogs) check(routeFile(`/blogs/${post.slug}/`));
for (const job of data.jobs) check(routeFile(`/jobs/${job.slug}/`));
for (const roadmap of data.roadmaps) {
  check(routeFile(`/projects/${roadmap.id}/`));
  check(`projects/${roadmap.id}/roadmap.md`);   // source available for download
  if (roadmap.raw.en) check(`projects/${roadmap.id}/roadmap.en.md`);
  for (const asset of roadmap.assets ?? []) check(`projects/${roadmap.id}/${asset.src}`);
}

// --- Spot-check asset prefixes and local URLs on the home page: these only show up in a browser, so catch them right after the build ---
const home = readFileSync(join(root, 'index.html'), 'utf8');
if (!home.includes('/mfcp/_nuxt/')) missing.push('index.html: missing /mfcp/_nuxt/ asset links');
if (/localhost|127\.0\.0\.1/.test(home)) missing.push('index.html: contains a local URL');

// --- Summary: exit non-zero on any missing item so CI fails directly ---
if (missing.length) {
  console.error(`Missing or invalid output:\n${missing.map(item => `- ${item}`).join('\n')}`);
  process.exitCode = 1;
} else {
  console.log(`Verified ${data.program.participants.length} profiles, ${data.news.length} news, ${data.blogs.length} blogs, ${data.jobs.length} jobs and ${data.roadmaps.length} roadmaps.`);
}
