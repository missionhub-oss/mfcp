// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Interactive regression: uses a real browser to verify the endfield-ui shell, brand, theme, filters, deep links and account flows.
Depends only on the generated .output/public; no backend or GitHub network needed.
Usage:
  npm --prefix frontend run check:interactive
  MFCP_BROWSER_CHANNEL=chrome npm --prefix frontend run check:interactive
*/

import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {chromium} from 'playwright-core';
import {serveStatic} from './static-server.mjs';

const site = resolve(process.argv[2] ?? '.output/public');
const frontendRoot = resolve(import.meta.dirname, '..');
if (!existsSync(join(site, 'index.html'))) throw new Error(`Static output not found: ${site}`);

// --- Samples come from generated data, so content changes do not require updating the test ---
const siteData = JSON.parse(readFileSync(join(frontendRoot, '.data/site.json'), 'utf8'));
const profiles = JSON.parse(readFileSync(join(frontendRoot, 'public/data/profile-index.json'), 'utf8'));
const tasks = JSON.parse(readFileSync(join(frontendRoot, 'public/data/tasks-data.json'), 'utf8'));
const openJob = siteData.jobs.find(job => job.status === 'open') ?? siteData.jobs[0];
const jobCompany = openJob.company;
const jobQuery = openJob.tags?.[0] ?? '';
const contributor = siteData.program.leaderboard.find(person => /^[a-z0-9-]+$/.test(person.login)) ?? siteData.program.leaderboard[0];
const mixedCase = profiles.participants.find(person => person.login !== person.login.toLowerCase()) ?? contributor;
const englishBlog = siteData.blogs.find(blog => blog.en?.html && blog.en?.toc?.length) ?? siteData.blogs[0];
const openTask = tasks.items.find(task => task.state === 'open') ?? tasks.items[0];
const galleryCount = (() => {
  // Gallery = shared demos with canvasOrder + primitives canvas items.
  const walk = directory => readdirSync(directory, {withFileTypes: true})
    .flatMap(entry => entry.isDirectory() ? walk(join(directory, entry.name)) : [join(directory, entry.name)]);
  const sharedCanvas = walk(join(frontendRoot, 'app/components'))
    .filter(file => file.endsWith('.demo.ts'))
    .filter(file => {
      const source = readFileSync(file, 'utf8');
      return /shared:\s*true/.test(source) && /canvasOrder\s*:/.test(source);
    });
  const primitives = readFileSync(join(frontendRoot, 'app/gallery/primitives.ts'), 'utf8');
  return sharedCanvas.length + (primitives.match(/canvasOrder\s*:/g) ?? []).length;
})();

const channel = process.env.MFCP_BROWSER_CHANNEL || (process.platform === 'win32' ? 'msedge' : undefined);
const {server, port} = await serveStatic(site, {fallback404: true});
const base = `http://127.0.0.1:${port}/mfcp`;
const browser = await chromium.launch({channel, headless: true});
const failures = [];
let contexts = [];

// --- Each scenario gets its own context so language, theme, brand and login state cannot leak ---
async function openPage(options = {}) {
  const context = await browser.newContext({
    viewport: options.viewport ?? {width: 1440, height: 1000},
    locale: options.locale === 'en' ? 'en-US' : 'zh-CN',
    colorScheme: 'dark',
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  });
  if (options.initStorage !== false) {
    await context.addInitScript(({locale, theme}) => {
      try {
        // Seed defaults only on first visit; reloads keep the user's theme/language.
        if (!localStorage.getItem('mfcp.language')) localStorage.setItem('mfcp.language', locale);
        if (!localStorage.getItem('ef-theme')) localStorage.setItem('ef-theme', theme);
      } catch {}
    }, {locale: options.locale ?? 'zh', theme: options.theme ?? 'dark'});
  }
  contexts.push(context);   // register first so goto failures still close it in finally
  const page = await context.newPage();
  const localOrigin = `http://127.0.0.1:${port}`;
  await page.route('**/*', async route => {
    const request = route.request();
    const url = request.url();
    if (url.startsWith(`${localOrigin}/`) || url === localOrigin || url.startsWith('data:') || url.startsWith('blob:')) {
      await route.continue();
      return;
    }
    if (options.api && url.startsWith('https://api.github.com/')) {
      const result = await options.api(request);
      if (result) await route.fulfill({headers: {'access-control-allow-origin': '*'}, ...result});
      else await route.abort();
      return;
    }
    // Block external third-party hosts (fonts, avatars, ghfind cards) so offline/slow third parties never stall CI.
    await route.abort();
  });
  await page.goto(`${base}${options.path ?? '/'}`, {waitUntil: 'domcontentloaded'});
  if (options.waitForApp !== false) {
    await page.waitForFunction(() => Boolean(document.querySelector('#__nuxt')?.__vue_app__), null, {timeout: 15000});
  }
  return {context, page};
}

async function test(name, run) {
  contexts = [];
  try {
    await run();
    console.log(`PASS ${name}`);
  } catch (error) {
    failures.push({name, error});
    console.error(`FAIL ${name}\n  ${error.message.split('\n').slice(0, 5).join('\n  ')}`);
  } finally {
    await Promise.all(contexts.map(context => context.close().catch(() => {})));
    contexts = [];
  }
}

const text = async (page, selector) => (await page.locator(selector).first().textContent())?.trim() ?? '';
const wait = (page, fn, arg) => page.waitForFunction(fn, arg, {timeout: 8000});

// --- Shell: MFCP red is the only brand token set ---
await test('shell uses the MFCP red action token', async () => {
  const {page} = await openPage({path: '/'});
  assert.equal(await page.evaluate(() => document.documentElement.dataset.brand), 'mfcp');
  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ef-action').trim()), '#e84c22');
});

// --- Theme: endfield useTheme persists ef-theme ---
await test('theme switch changes endfield theme and persists', async () => {
  const {page} = await openPage({path: '/'});
  await wait(page, () => document.querySelector('.theme-switch') !== null);
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
  await page.locator('.theme-switch').click();
  await wait(page, () => document.documentElement.dataset.theme === 'light');
  await page.reload({waitUntil: 'domcontentloaded'});
  await wait(page, () => document.documentElement.dataset.theme === 'light');
});

// --- Narrow-screen menu: endfield NavMenu opens, Escape closes ---
await test('mobile navigation opens and closes with Escape', async () => {
  const {page} = await openPage({path: '/', viewport: {width: 390, height: 844}});
  const trigger = page.locator('button[aria-label="展开或收起导航"]');
  await trigger.click();
  await wait(page, () => [...document.querySelectorAll('[role="dialog"]')].some(dialog => getComputedStyle(dialog).display !== 'none'));
  await page.keyboard.press('Escape');
  await wait(page, () => ![...document.querySelectorAll('[role="dialog"]')].some(dialog => dialog.getAttribute('data-state') === 'open'));
});

// --- Account dialog: opens, focuses the input, closes with Escape ---
await test('account dialog opens, focuses the input and closes with Escape', async () => {
  const {page} = await openPage({path: '/'});
  await page.locator('#account-trigger').click();
  await wait(page, () => document.querySelector('#github-username-input') !== null);
  await wait(page, () => document.activeElement?.id === 'github-username-input');
  await page.keyboard.press('Escape');
  await wait(page, () => document.querySelector('#github-username-input') === null);
});

// --- Account error: shows the Alert, focus returns to the input ---
await test('account error keeps the input focused', async () => {
  const api = () => ({status: 404, contentType: 'application/json', body: '{"message":"Not Found"}'});
  const {page} = await openPage({path: '/', api});
  await page.locator('#account-trigger').click();
  await wait(page, () => document.querySelector('#github-username-input') !== null);
  await page.locator('#github-username-input').fill('definitely-not-a-user');
  await page.locator('#account-login-submit').click();
  await wait(page, () => document.querySelector('#account-login-error') !== null);
  await wait(page, () => document.activeElement?.id === 'github-username-input');
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'github-username-input');
});

// --- Jobs URL params: read on first load, cleared on reset ---
await test('jobs filters apply from the URL and reset cleanly', async () => {
  const query = new URLSearchParams({company: jobCompany});
  if (jobQuery) query.set('q', jobQuery);
  const {page} = await openPage({path: `/jobs/?${query.toString()}`});
  await wait(page, company => document.querySelector(`[data-job-company="${company}"]`)?.getAttribute('aria-pressed') === 'true', jobCompany);
  assert.equal(await page.locator(`[data-job-company="${jobCompany}"]`).getAttribute('aria-pressed'), 'true');
  await page.locator('#jobs-reset-filters').click();
  await wait(page, () => document.querySelector('[data-job-company="all"]')?.getAttribute('aria-pressed') === 'true');
  assert.equal(new URL(page.url()).search, '');
});

// --- Leaderboard deep link: jump to the page and expand the person card ---
await test('leaderboard contributor hash opens the person details', async () => {
  const hash = `#contributor-${contributor.login}`;
  const {page} = await openPage({path: `/leaderboard/${hash}`});
  await wait(page, id => document.querySelector(`${id} [aria-expanded="true"]`) !== null, hash);
  assert.equal(await page.evaluate(id => document.querySelector(id)?.getAttribute('data-state'), hash), 'open');
});

// --- Blog English anchor: switch to English and highlight the matching TOC entry ---
await test('blog English anchor switches language and TOC', async () => {
  const {page} = await openPage({path: `/blogs/${encodeURIComponent(englishBlog.slug)}/#en-section-1`});
  await wait(page, () => document.documentElement.lang === 'en');
  await page.evaluate(() => window.scrollBy(0, 200));   // TOC highlighting is driven by the scroll observer
  await wait(page, () => document.querySelector('a[href="#en-section-1"][aria-current="location"]') !== null);
  assert.equal(await page.locator('a[href="#en-section-1"][aria-current="location"]').count(), 1);
});

// --- Profile redirects and 404 ---
await test('mixed-case profile redirects and unknown profile shows 404', async () => {
  const {page} = await openPage({path: `/${encodeURIComponent(mixedCase.login.toUpperCase())}/`, waitForApp: false});
  await page.waitForURL(`**/mfcp/${mixedCase.login.toLowerCase()}/`, {waitUntil: 'domcontentloaded', timeout: 8000});
  await wait(page, () => document.querySelector('#profile-page-content') !== null);
  await page.goto(`${base}/definitely-not-a-user-zz/`, {waitUntil: 'domcontentloaded'});
  await wait(page, () => document.querySelector('#not-found-box')?.hidden === false);
  assert.equal(await page.locator('#link-home').count(), 1);
  assert.equal(await page.locator('.mfcp-skip-link').count(), 1);   // the error page must also allow skipping to content

  // after returning home from a 404, the header task count must not stay pinned to 0 by the error page
  await page.locator('#link-home').click();
  await page.waitForURL(`${base}/`, {waitUntil: 'domcontentloaded', timeout: 8000});
  await wait(page, () => {
    const badge = document.querySelector('.app-header__tasks .ef-tag');
    return badge !== null && badge.textContent?.trim() !== '0';
  });
});

await test('task review filter reflects the published review labels and survives reload', async () => {
  const {page} = await openPage({path: '/tasks/'});
  const filter = page.locator('#status-filter-group [data-status="needs-review"]');
  await filter.click();
  await wait(page, () => new URL(location.href).searchParams.get('status') === 'needs-review');
  await page.reload();
  await wait(page, () => document.querySelector('[data-status="needs-review"]')?.getAttribute('aria-pressed') === 'true');
  const expected = siteData.program.taskCatalog.items.filter(task => task.state === 'open' && task.labels.includes('status/needs-review'));
  assert.equal(Number(await filter.locator('.task-filter-row__count').innerText()), expected.length);
});

// --- Task deep link and page param ---
await test('tasks ignores page query and opens task hashes', async () => {
  const {page} = await openPage({path: '/tasks/?page=2'});
  await wait(page, () => document.querySelectorAll('#tasks-grid .task-entry, #tasks-grid .ef-panel').length > 0);
  await wait(page, () => !new URL(location.href).searchParams.has('page'));
  await page.goto(`${base}/tasks/#task-${openTask.number}`, {waitUntil: 'domcontentloaded'});
  await wait(page, number => document.querySelector('#task-detail-badges')?.textContent?.includes(`#${number}`), openTask.number);
  assert.ok(await page.locator('#task-detail-title').textContent(), 'task dialog title should not be empty');
});

// --- Contribution guide entry in Task Plaza & breadcrumb back-navigation on project guides ---
await test('task plaza links to contribution guides and project breadcrumb navigates back to overview', async () => {
  const {page} = await openPage({path: '/tasks/'});
  await wait(page, () => document.querySelector('#tasks-guide-overview-link') !== null);
  assert.equal(await page.locator('#tasks-sync-status').count(), 0);
  assert.ok(await page.locator('#tasks-guide-entry [data-guide-project]').count() >= siteData.roadmaps.length);

  // Navigate to the overall Open Source Contribution Guide from Task Plaza
  await page.locator('#tasks-guide-overview-link').click();
  await page.waitForURL(`${base}/projects/`, {waitUntil: 'domcontentloaded', timeout: 8000});
  await wait(page, () => document.querySelector('.projects-grid .project-card') !== null);

  // Open a project contribution guide, then click the parent breadcrumb path to return to /projects/
  const firstId = siteData.roadmaps[0].id;
  await page.goto(`${base}/projects/${encodeURIComponent(firstId)}/`, {waitUntil: 'domcontentloaded'});
  await wait(page, () => document.querySelector('.roadmap-detail__header .ef-breadcrumb__link[href$="/projects/"]') !== null);
  await page.locator('.roadmap-detail__header .ef-breadcrumb__link[href$="/projects/"]').click();
  await page.waitForURL(`${base}/projects/`, {waitUntil: 'domcontentloaded', timeout: 8000});
  await wait(page, () => document.querySelector('.projects-grid .project-card') !== null);
});

// --- Gallery: bare component canvas, no card frames ---
await test('gallery is a bare endfield component canvas', async () => {
  const {page} = await openPage({path: '/gallery/'});
  await wait(page, count => document.querySelectorAll('.gallery-item').length === count, galleryCount);
  assert.equal(await page.locator('.gallery-card').count(), 0);
  assert.equal(await page.locator('.gallery-preview-shell').count(), 0);
  assert.equal(await page.locator('.gallery-toolbar').count(), 0);
  const keys = await page.locator('.gallery-item').evaluateAll(items => items.map(item => item.getAttribute('data-demo')));
  assert.equal(new Set(keys).size, keys.length, 'gallery demo keys should be unique');
  assert.ok(await page.locator('.gallery-item[data-demo="profile/ProfileHero"] .dossier-hero').count() > 0);
});

await browser.close();
server.close();

if (failures.length) {
  console.error(`\n${failures.length} interactive check(s) failed.`);
  process.exitCode = 1;
} else {
  console.log('\nAll interactive checks passed.');
}
