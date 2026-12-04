// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
endfield visual sweep: light/dark x desktop/mobile, checking HTTP status, horizontal overflow,
asset loading and script errors per route, while saving screenshots for manual review.
Usage:
  npm --prefix frontend run check:endfield
  MFCP_BROWSER_CHANNEL=chrome npm --prefix frontend run check:endfield
*/

import {existsSync} from 'node:fs';
import {mkdir, readFile, rm} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {chromium} from 'playwright-core';
import {serveStatic} from './static-server.mjs';

const SCROLL_STEP = 600;              // scroll in steps before capture to trigger loading="lazy"
const SCROLL_SETTLE_MS = 40;
const SCROLL_LIMIT = 120;             // guard against abnormally long pages
const IMAGE_SETTLE_MS = 1200;         // fallback wait for image decoding
const IMAGE_DECODE_TIMEOUT_MS = 5000; // lazy image decode must not wait forever
const VIEWPORTS = {
  desktop: {width: 1440, height: 1000},
  mobile: {width: 390, height: 844},
};
const BRANDS = ['mfcp'];
const THEMES = ['dark', 'light'];

const site = resolve(process.argv[2] ?? '.output/public');
const frontendRoot = resolve(import.meta.dirname, '..');
if (!existsSync(join(site, 'index.html'))) throw new Error(`Static output not found: ${site}`);

// --- Route samples come entirely from generated data, so content changes do not require updating slugs ---
const siteData = JSON.parse(await readFile(join(frontendRoot, '.data/site.json'), 'utf8'));
const profiles = JSON.parse(await readFile(join(frontendRoot, 'public/data/profile-index.json'), 'utf8'));
const tasks = JSON.parse(await readFile(join(frontendRoot, 'public/data/tasks-data.json'), 'utf8'));
const hasEnglish = blog => Boolean(blog.en?.html && blog.en?.toc?.length);
const job = siteData.jobs.find(item => item.status === 'open') ?? siteData.jobs[0];
const news = siteData.news[0];
const blog = siteData.blogs.find(hasEnglish) ?? siteData.blogs[0];
const roadmap = siteData.roadmaps[0];
const contributor = profiles.participants[0];
const contributorLogin = contributor.login.toLowerCase();
const openTask = tasks.items.find(item => item.state === 'open') ?? tasks.items[0];

if (!job || !news || !blog || !roadmap || !contributor || !openTask) {
  throw new Error('Generated data is missing a route fixture (job/news/blog/roadmap/contributor/task).');
}

/** @type {{name: string, path: string, status: number}[]} */
const routes = [
  {name: 'home', path: '/', status: 200},
  {name: 'tasks', path: '/tasks/', status: 200},
  {name: 'leaderboard', path: '/leaderboard/', status: 200},
  {name: 'leaderboard-hall', path: '/leaderboard/#hall', status: 200},
  {name: 'profile', path: '/profile/', status: 200},
  {name: 'contributor', path: `/${encodeURIComponent(contributorLogin)}/`, status: 200},
  {name: 'news', path: '/news/', status: 200},
  {name: 'news-detail', path: `/news/${encodeURIComponent(news.slug)}/`, status: 200},
  {name: 'blogs', path: '/blogs/', status: 200},
  {name: 'blog-detail', path: `/blogs/${encodeURIComponent(blog.slug)}/`, status: 200},
  {name: 'jobs', path: '/jobs/', status: 200},
  {name: 'job-detail', path: `/jobs/${encodeURIComponent(job.slug)}/`, status: 200},
  {name: 'projects', path: '/projects/', status: 200},
  {name: 'project-detail', path: `/projects/${encodeURIComponent(roadmap.id)}/`, status: 200},
  {name: 'events', path: '/events/', status: 200},
  {name: 'gallery', path: '/gallery/', status: 200},
  {name: '404', path: '/definitely-not-a-user-zz/', status: 404},
];

const output = resolve('.visual-endfield');
await rm(output, {recursive: true, force: true});   // do not leave stale screenshots behind when routes are removed
await mkdir(output, {recursive: true});

// --- Browser: prefer local Edge, fall back to Playwright's bundled Chromium when absent ---
const requestedChannel = process.env.MFCP_BROWSER_CHANNEL || (process.platform === 'win32' ? 'msedge' : undefined);
let browser;
try {
  browser = await chromium.launch({channel: requestedChannel, headless: true});
} catch (error) {
  if (!requestedChannel) throw error;
  console.warn(`Browser channel "${requestedChannel}" unavailable, falling back to bundled Chromium.`);
  browser = await chromium.launch({headless: true});
}

const {server, port} = await serveStatic(site, {fallback404: true});
const base = `http://127.0.0.1:${port}/mfcp`;
const failures = [];
let screenshots = 0;

/** Scroll to the bottom in steps to trigger lazy loading; height changes as images load, so loop on the live height. */
async function revealLazyContent(page) {
  await page.evaluate(async ({step, settle, limit}) => {
    for (let index = 0; index < limit; index++) {
      const height = document.documentElement.scrollHeight;
      const next = window.scrollY + step;
      window.scrollTo(0, Math.min(next, height));
      await new Promise(done => setTimeout(done, settle));
      if (window.scrollY + window.innerHeight >= height - 2) break;
    }
    window.scrollTo(0, 0);
    await new Promise(done => setTimeout(done, 50));
  }, {step: SCROLL_STEP, settle: SCROLL_SETTLE_MS, limit: SCROLL_LIMIT});
  await page.waitForTimeout(IMAGE_SETTLE_MS);
  await page.evaluate(async timeout => {
    const images = [...document.images].filter(image => image.src.startsWith(location.origin));
    for (const image of images) image.loading = 'eager';   // force loading after returning to the top, so lazy images always finish
    await Promise.race([
      Promise.all(images.map(image => image.decode().catch(() => {}))),
      new Promise(done => setTimeout(done, timeout)),
    ]);
    await document.fonts?.ready;
  }, IMAGE_DECODE_TIMEOUT_MS);
}

/** Same-origin images on the page must decode successfully; external avatars are excluded to avoid false failures offline. */
async function brokenImages(page) {
  return page.evaluate(() => [...document.images]
    .filter(image => image.src.startsWith(location.origin))
    .filter(image => !image.complete || image.naturalWidth === 0)
    .map(image => image.getAttribute('src')));
}

for (const brand of BRANDS) {
  for (const theme of THEMES) {
    for (const [viewportName, viewport] of Object.entries(VIEWPORTS)) {
      const context = await browser.newContext({viewport, reducedMotion: 'reduce', serviceWorkers: 'block'});
      await context.addInitScript(({theme}) => {
        try {
          localStorage.setItem('ef-theme', theme);
          localStorage.setItem('mfcp.language', 'zh');
        } catch {}
      }, {theme});
      const page = await context.newPage();

      for (const route of routes) {
        const label = `${brand}-${theme}-${viewportName}-${route.name}`;
        const errors = [];
        const badResponses = [];
        const failedRequests = [];

        const onPageError = error => errors.push(error.message);
        const onConsole = message => {
          if (message.type() === 'error' && !message.text().includes('Failed to load resource')) {
            errors.push(message.text());
          }
        };
        const onResponse = response => {
          if (response.status() < 400) return;
          if (!response.url().startsWith(base)) return;
          // The 404 page's own document 404 and the /api/* probes made during hydration against the current URL are both expected
          if (route.status === 404 && new URL(response.url()).pathname === new URL(`${base}${route.path}`).pathname) return;
          if (route.status === 404 && new URL(response.url()).pathname.startsWith('/mfcp/api/')) return;
          badResponses.push(`${response.status()} ${new URL(response.url()).pathname}`);
        };
        const onRequestFailed = request => {
          if (!request.url().startsWith(base)) return;
          if (request.failure()?.errorText === 'net::ERR_ABORTED') return;   // navigation/build probes cancelled by a new document, not a missing asset
          failedRequests.push(`${request.url()} ${request.failure()?.errorText ?? 'failed'}`);
        };

        page.on('pageerror', onPageError);
        page.on('console', onConsole);
        page.on('response', onResponse);
        page.on('requestfailed', onRequestFailed);

        const response = await page.goto(`${base}${route.path}`, {waitUntil: 'domcontentloaded'});
        const status = response?.status() ?? 0;
        const sameDocument = status === 0 && route.path.includes('#');   // same-page hash navigation produces no new document
        if (status !== route.status && !sameDocument) failures.push(`${label}: HTTP ${status}, expected ${route.status}`);

        // wait for Vue hydration before scrolling, so restoring the route hash does not destroy the execution context
        await page.waitForFunction(
          () => Boolean(document.querySelector('#__nuxt')?.__vue_app__),
          null,
          {timeout: 15000},
        ).catch(() => {});
        try {
          await revealLazyContent(page);
        } catch (error) {
          if (!String(error.message).includes('Execution context was destroyed')) throw error;
          await page.waitForLoadState('domcontentloaded');
          await revealLazyContent(page);
        }
        const info = await page.evaluate(() => ({
          brand: document.documentElement.dataset.brand,
          theme: document.documentElement.dataset.theme,
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        }));
        const missingImages = await brokenImages(page);

        await page.screenshot({path: join(output, `${label}.png`), fullPage: true, animations: 'disabled'});
        screenshots += 1;

        if (info.brand !== brand) failures.push(`${label}: brand=${info.brand}`);
        if (info.theme !== theme) failures.push(`${label}: theme=${info.theme}`);
        if (info.overflow > 1) failures.push(`${label}: horizontal overflow ${info.overflow}px`);
        if (missingImages.length) failures.push(`${label}: ${missingImages.length} image(s) not loaded: ${missingImages.slice(0, 3).join(', ')}`);
        if (badResponses.length) failures.push(`${label}: ${badResponses.slice(0, 3).join(' | ')}`);
        if (failedRequests.length) failures.push(`${label}: ${failedRequests.slice(0, 3).join(' | ')}`);
        if (errors.length) failures.push(`${label}: ${errors.slice(0, 3).join(' | ')}`);

        page.off('pageerror', onPageError);
        page.off('console', onConsole);
        page.off('response', onResponse);
        page.off('requestfailed', onRequestFailed);
      }

      await context.close();
    }
  }
}

await browser.close();
server.close();

const expected = routes.length * BRANDS.length * THEMES.length * Object.keys(VIEWPORTS).length;
if (screenshots !== expected) failures.push(`captured ${screenshots} screenshots, expected ${expected}`);

if (failures.length) {
  console.error(`endfield visual check: ${failures.length} failure(s)`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log(`endfield visual check passed: ${screenshots} screenshots in ${output}`);
}
