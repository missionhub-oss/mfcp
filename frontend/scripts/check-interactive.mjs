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
  if (options.now) await context.clock.setFixedTime(new Date(options.now));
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
  // A link that names only the status covers every year
  const {page} = await openPage({path: '/tasks/?status=needs-review'});
  const selected = () => document.querySelector('#status-filter-group [data-status="needs-review"]')?.getAttribute('aria-selected') === 'true';
  await wait(page, selected);
  await page.reload();
  await wait(page, selected);
  const expected = siteData.program.taskCatalog.items.filter(task => task.state === 'open' && task.labels.includes('status/needs-review'));
  assert.equal(Number(await page.locator('#status-filter-group [data-status="needs-review"] .ef-tab__count').innerText()), expected.length);
});

// --- Default scope: available tasks of the visitor's current program year (Beijing time) ---
await test('tasks default to available tasks of the current year and follow the calendar', async () => {
  const available = year => tasks.items.filter(task => task.status === 'available' && task.year === year).length;
  for (const [now, year] of [['2026-12-31T15:59:00Z', 2026], ['2026-12-31T16:01:00Z', 2027]]) {
    const {page} = await openPage({path: '/tasks/', now});
    await wait(page, label => document.querySelector('#task-year-filter')?.textContent?.includes(label), String(year));
    assert.equal(Number(await page.locator('#tasks-visible-count').innerText()), available(year));
    assert.equal(Number(await page.locator('.app-header__tasks .ef-tag').first().innerText()), available(year), 'the header counts the same tasks');
    assert.equal(new URL(page.url()).search, '', 'the default view keeps a clean URL');
  }
});

await test('task conditions are removable and stay in the URL', async () => {
  const project = tasks.facets.projects[0];
  const {page} = await openPage({path: `/tasks/?project=${project.id}`});
  const chip = page.locator('.ef-filter-bar__item[data-key="project"]');
  await chip.waitFor();
  const expected = tasks.items.filter(task => task.projects.includes(project.id)).length;
  assert.equal(Number(await page.locator('#tasks-visible-count').innerText()), expected, 'a project link covers every status and year');
  await page.locator('#status-filter-group [data-status="completed"]').click();
  await wait(page, () => new URL(location.href).searchParams.get('status') === 'completed');
  await chip.click();
  await wait(page, () => !new URL(location.href).searchParams.has('project'));
  assert.equal(new URL(page.url()).searchParams.get('status'), 'completed', 'removing a condition keeps the status tab');
});

await test('task spotlight lets visitors pick projects and active groups directly', async () => {
  const {page} = await openPage({path: '/tasks/'});
  await page.locator('#tasks-project-shelf [data-project-chip="zephyr"]').waitFor();
  await page.locator('#tasks-project-shelf [data-project-chip="zephyr"]').click();
  await wait(page, () => new URL(location.href).searchParams.get('project') === 'zephyr');
  assert.equal(await page.locator('#tasks-project-banner-link').count(), 1, 'selecting a project shows its roadmap shortcut');

  // Clear project filter by clicking the active chip again, then open an active group card
  await page.locator('#tasks-project-shelf [data-project-chip="zephyr"]').click();
  await wait(page, () => !new URL(location.href).searchParams.has('project'));

  const firstGroup = tasks.groups.find(group => group.state === 'open' && group.stats.total > 0);
  if (firstGroup) {
    await page.locator(`[data-group-card="${firstGroup.number}"] .spotlight-card__select`).click();
    await wait(page, num => new URL(location.href).searchParams.get('group') === String(num), firstGroup.number);
    assert.ok(Number(await page.locator('#tasks-visible-count').innerText()) > 0, 'picking an active group always shows its tasks');
    await page.locator(`[data-group-brief="${firstGroup.number}"]`).click();
    await wait(page, num => location.hash === `#group-${num}`, firstGroup.number);
  }
});

// --- Issue language: titles, headings and text come from the matching version, original text without a translation ---
await test('task details follow the interface language', async () => {
  const task = tasks.items.find(item => item.bodyHtmlEn) ?? openTask;
  for (const locale of ['zh', 'en']) {
    const {page} = await openPage({path: `/tasks/#task-${task.number}`, locale});
    const body = page.locator('#task-detail-body');
    await body.waitFor();
    assert.equal((await page.locator('#task-detail-title').innerText()).trim(), task.titleI18n[locale]);
    const html = locale === 'en' && task.bodyHtmlEn ? task.bodyHtmlEn : task.bodyHtml;
    const expected = await page.evaluate(source => {
      const parsed = new DOMParser().parseFromString(source, 'text/html');
      return [...parsed.querySelectorAll('h3')].map(heading => heading.textContent.trim());
    }, html);
    assert.deepEqual((await body.locator('h3').allTextContents()).map(text => text.trim()), expected);
  }
});

// --- Mascot: speaks by herself, a tap brings another tip, and guide tips expose a clickable /projects/ link ---
await test('the mascot gives short tips and another one on tap', async () => {
  const {page} = await openPage({path: '/tasks/'});
  const bubble = page.locator('.mascot-bubble');
  await bubble.waitFor({timeout: 10000});
  const first = await bubble.first().innerText();
  await page.locator('.mh-pet-body').first().dispatchEvent('click');
  await wait(page, text => {
    const tips = [...document.querySelectorAll('.mascot-bubble')].map(node => node.textContent.trim());
    return tips.length > 0 && !tips.includes(text);
  }, first.trim());

  // Cycle through page tips until a contribution guide link appears, then verify clicking it navigates to /projects/
  for (let i = 0; i < 12; i++) {
    if (await page.locator('.mascot-bubble__link[href$="/projects/"]').count() > 0) break;
    await page.locator('.mh-pet-body').first().dispatchEvent('click');
    await page.waitForTimeout(80);
  }
  const guideLink = page.locator('.mascot-bubble__link[href$="/projects/"]').first();
  await guideLink.waitFor({timeout: 3000});
  await guideLink.click();
  await page.waitForURL(`${base}/projects/`, {waitUntil: 'domcontentloaded', timeout: 8000});
});

// --- Task deep link, page param and Back ---
await test('tasks keep the page in the URL and Back closes the detail', async () => {
  const {page} = await openPage({path: '/tasks/?status=all&page=2'});
  await wait(page, () => document.querySelector('#tasks-pagination')?.textContent?.includes('2'));
  await wait(page, () => new URL(location.href).searchParams.get('page') === '2');
  const card = page.locator('#tasks-grid .task-entry').last();
  const number = await card.getAttribute('data-number');
  await card.scrollIntoViewIfNeeded();
  const scrollY = await page.evaluate(() => window.scrollY);
  await card.click();
  await wait(page, value => location.hash === `#task-${value}` && Boolean(document.querySelector('#task-detail-badges')), number);
  await page.goBack();
  await wait(page, () => location.hash === '' && !document.querySelector('#task-detail-badges'));
  assert.equal(new URL(page.url()).searchParams.get('page'), '2', 'Back returns to the same list page');
  assert.equal(await page.evaluate(() => window.scrollY), scrollY, 'Back returns to the same scroll position');

  await page.goto(`${base}/tasks/#task-${openTask.number}`, {waitUntil: 'domcontentloaded'});
  await wait(page, value => document.querySelector('#task-detail-badges')?.textContent?.includes(`#${value}`), openTask.number);
  assert.ok(await page.locator('#task-detail-title').textContent(), 'task detail title should not be empty');
  await page.keyboard.press('Escape');
  await wait(page, () => location.hash === '' && !document.querySelector('#task-detail-badges'));
});

// --- Contribution guide entry in Task Plaza & breadcrumb back-navigation on project guides ---
await test('task plaza links to contribution guides and project breadcrumb navigates back to overview', async () => {
  const {page} = await openPage({path: '/tasks/'});
  await wait(page, () => document.querySelector('#tasks-guide-overview-link') !== null);
  assert.equal(await page.locator('#tasks-sync-status').count(), 0);
  assert.ok(await page.locator('#tasks-project-shelf [data-project-chip]').count() > siteData.roadmaps.length);

  // Navigate to the overall Open Source Contribution Guide from the prominent hero CTA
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
