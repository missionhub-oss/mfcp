// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir, mkdtemp, readFile, rm, access, writeFile, cp} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {pathToFileURL, fileURLToPath} from 'node:url';
import {load} from 'cheerio';
import {buildPages} from '../scripts/build-pages.mjs';
import {loadRoadmaps} from '../scripts/lib/roadmaps.mjs';
import {projects} from '../site/content.mjs';

test('project roadmaps build standalone bilingual pages, raw Markdown exports, and Task Plaza tag linkage', async () => {
  await mkdir('.mfcp-runtime', {recursive: true});
  const output = await mkdtemp('.mfcp-runtime/roadmaps-');
  try {
    const {html, roadmaps} = await buildPages('.', {output});
    const home = load(html);

    assert.deepEqual(roadmaps.map(item => item.id), projects.map(p => p.id));

    // Homepage project cards navigate to dedicated roadmap pages in the same tab
    for (const project of projects) {
      const card = home(`.project-card.project-${project.id}`);
      assert.equal(card.length, 1);
      assert.equal(card.attr('href'), `projects/${project.id}/`);
      assert.equal(card.attr('target'), undefined);
    }

    // Roadmaps are accessed via homepage project cards rather than adding a header nav item
    assert.equal(home('#main-nav a[href="projects/"]').length, 0);

    // Reserved route guard in 404.html
    const notFound = await readFile(join(output, '404.html'), 'utf8');
    assert.match(notFound, /'projects'/);

    // Projects overview page
    const indexPath = resolve(output, 'projects/index.html');
    const index = load(await readFile(indexPath, 'utf8'));
    assert.equal(index('h1').length, 1);
    assert.equal(index('.roadmap-index-card').length, projects.length);
    assert.equal(index('link[rel="canonical"]').attr('href'), 'https://missionhub-oss.github.io/mfcp/projects/');

    const indexCopy = JSON.parse(index('#page-data').text()).copy;
    for (const attribute of ['data-i18n', 'data-i18n-aria-label']) {
      index(`[${attribute}]`).each((_, element) => {
        const key = index(element).attr(attribute);
        assert.ok(indexCopy[key]?.en && indexCopy[key]?.zh, `Missing projects index translation: ${key}`);
        const rendered = attribute === 'data-i18n' ? index(element).text() : index(element).attr(attribute.slice('data-i18n-'.length));
        assert.equal(rendered, indexCopy[key].zh);
      });
    }

    // Individual project roadmap pages
    for (const item of roadmaps) {
      const pagePath = resolve(output, 'projects', item.id, 'index.html');
      const page = load(await readFile(pagePath, 'utf8'));
      assert.equal(page('h1').length, 1);
      assert.equal(page('h1 [data-zh]').attr('data-zh'), item.title);
      assert.ok(page('h1 [data-en]').attr('data-en').length > 0);
      assert.equal(page('.roadmap-body[lang="zh-CN"]').length, 1);
      assert.equal(page('.roadmap-body[lang="en"]').length, 1);
      assert.equal(page('.roadmap-toc-sidebar, .roadmap-toc-mobile').length, 0);
      assert.equal(page('link[rel="canonical"]').attr('href'), `https://missionhub-oss.github.io/mfcp/projects/${item.id}/`);
      assert.equal(page('#project-tasks').length, 0);
      assert.equal(page('.roadmap-links').length, 0);
      assert.equal(page('.roadmap-subtitle, .roadmap-meta-bar, #roadmap-raw-link').length, 0);
      assert.equal(page('.roadmap-body script, .roadmap-body iframe, .roadmap-body [onclick]').length, 0);

      // Unique heading IDs across zh and en blocks
      const headingIds = page('.roadmap-body [id]').map((_, el) => page(el).attr('id')).get();
      assert.equal(new Set(headingIds).size, headingIds.length);

      // Raw Markdown files copied alongside HTML for coding agents
      const rawZh = await readFile(join(output, 'projects', item.id, 'roadmap.md'), 'utf8');
      const rawEn = await readFile(join(output, 'projects', item.id, 'roadmap.en.md'), 'utf8');
      assert.ok(rawZh.includes(item.title));
      assert.ok(rawEn.includes(item.en.title));

      // All linked assets and scripts exist
      for (const element of page('script[src], link[rel="stylesheet"]').toArray()) {
        const path = page(element).attr('src') ?? page(element).attr('href');
        const url = new URL(path, pathToFileURL(pagePath));
        assert.equal(url.protocol, 'file:');
        await access(fileURLToPath(url));
      }

      // Verify all i18n keys exist in both languages
      const {copy} = JSON.parse(page('#page-data').text());
      for (const attribute of ['data-i18n', 'data-i18n-aria-label']) {
        page(`[${attribute}]`).each((_, element) => {
          const key = page(element).attr(attribute);
          assert.ok(copy[key]?.en && copy[key]?.zh, `Missing roadmap translation (${item.id}): ${key}`);
          const rendered = attribute === 'data-i18n' ? page(element).text() : page(element).attr(attribute.slice('data-i18n-'.length));
          assert.equal(rendered, copy[key].zh);
        });
      }

      // Ensure no unresolved raw relative .md links remain in rendered HTML
      page('.roadmap-body a[href]').each((_, el) => {
        const href = page(el).attr('href');
        assert.doesNotMatch(href, /^(?!https?:\/\/|mailto:|#).*\.md(?:#|$)/i, `Unresolved relative Markdown href in ${item.id}: ${href}`);
      });
    }

    // Verify Task Plaza exposes tag filter chips, static task anchors, and same-tab contextual roadmap banner
    const tasksHtml = await readFile(join(output, 'tasks/index.html'), 'utf8');
    const tasksPage = load(tasksHtml);
    assert.ok(tasksPage('#tag-filter-group [data-tag]').length > 1);
    assert.equal(tasksPage('#tasks-project-banner').length, 1);
    assert.equal(tasksPage('#tasks-project-banner-link').attr('target'), undefined);
    const tasksData = JSON.parse(await readFile(join(output, 'tasks/tasks-data.json'), 'utf8'));
    assert.ok(Array.isArray(tasksData.facets.tags) && tasksData.facets.tags.length > 0);
    assert.ok(tasksData.items.every(item => Array.isArray(item.labels) && Array.isArray(item.tags)));
    if (tasksData.items.length > 0) {
      assert.equal(tasksPage(`#task-${tasksData.items[0].number}`).length, 1);
    }
  } finally {
    await rm(output, {recursive: true, force: true});
  }
});

test('loadRoadmaps rejects malformed front matter, H1 headings, mismatched ids and unsafe URLs', async () => {
  await mkdir('.mfcp-runtime', {recursive: true});
  const base = await mkdtemp('.mfcp-runtime/roadmaps-invalid-');
  try {
    const valid = `---
id: "zephyr"
title: "Zephyr"
subtitle: "Sub"
summary: "Sum"
updated_at: "2026-11-29"
upstream_repos:
  - label: "zephyrproject-rtos/zephyr"
    url: "https://github.com/zephyrproject-rtos/zephyr"
quick_links:
  - label: "Docs"
    url: "https://docs.zephyrproject.org/"
stages:
  - level: "L0"
    name: "S0"
    focus: "F0"
  - level: "L1–L2"
    name: "S1"
    focus: "F1"
  - level: "L3"
    name: "S2"
    focus: "F2"
  - level: "L4"
    name: "S3"
    focus: "F3"
---

## Section

Body text.
`;

    async function makeDirWithZephyr(name, content) {
      const dir = join(base, name);
      await cp('projects', dir, {recursive: true});
      await writeFile(join(dir, 'zephyr/roadmap.md'), content);
      return dir;
    }

    const h1Dir = await makeDirWithZephyr('h1', valid.replace('## Section', '# Top Heading'));
    await assert.rejects(() => loadRoadmaps(h1Dir), /Put the roadmap title in front matter/);

    const mismatchDir = await makeDirWithZephyr('mismatch', valid.replace('id: "zephyr"', 'id: "linux"'));
    await assert.rejects(() => loadRoadmaps(mismatchDir), /Roadmap id mismatch/);

    const jsDir = await makeDirWithZephyr('js-fm', '---js\n{id: "zephyr"}\n---\n\n## Section\n');
    await assert.rejects(() => loadRoadmaps(jsDir), /Roadmap front matter must use YAML/);

    const badUrlDir = await makeDirWithZephyr('bad-url', valid.replace('https://docs.zephyrproject.org/', 'javascript:alert(1)'));
    await assert.rejects(() => loadRoadmaps(badUrlDir), /Roadmap links must use http or https/);

    // Arbitrary raw HTML heading id (e.g. id="page-data") must be stripped to prevent DOM clobbering
    const clobberDir = await makeDirWithZephyr('clobber', `${valid}\n<h2 id="page-data">Clobber</h2>\n<h3 id="tasks-grid">Sub</h3>\n`);
    const clobberLoaded = await loadRoadmaps(clobberDir);
    const zephyrClobber = clobberLoaded.find(item => item.id === 'zephyr');
    assert.doesNotMatch(zephyrClobber.html, /id="page-data"/);
    assert.doesNotMatch(zephyrClobber.html, /id="tasks-grid"/);

    // Unreferenced or unsafe files under assets/ must never be copied, and SVG images must be rejected
    const svgDir = await makeDirWithZephyr('svg-img', `${valid}\n![bad](assets/evil.svg)\n`);
    await mkdir(join(svgDir, 'zephyr/assets'), {recursive: true});
    await writeFile(join(svgDir, 'zephyr/assets/evil.svg'), '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><script>alert(1)</script></svg>');
    await assert.rejects(() => loadRoadmaps(svgDir), /Unsupported or invalid roadmap image/);

    const extraAssetDir = await makeDirWithZephyr('extra-asset', valid);
    await mkdir(join(extraAssetDir, 'zephyr/assets'), {recursive: true});
    await writeFile(join(extraAssetDir, 'zephyr/assets/unreferenced.html'), '<script>alert(1)</script>');
    const extraOutput = join(base, 'extra-dist');
    await buildPages('.', {output: extraOutput, projectsDirectory: extraAssetDir, issues: []});
    await assert.rejects(() => access(join(extraOutput, 'projects/zephyr/assets/unreferenced.html')), {code: 'ENOENT'});
  } finally {
    await rm(base, {recursive: true, force: true});
  }
});
