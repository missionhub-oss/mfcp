// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir, mkdtemp, readFile, rm, access} from 'node:fs/promises';
import {join} from 'node:path';
import {load} from 'cheerio';
import {buildPages} from '../scripts/build-pages.mjs';
import {loadTaskIssues} from '../scripts/lib/task-stats.mjs';
import {buildTaskCatalog, classifyTaskStatus, extractProjects, extractMentors, renderTaskBody} from '../scripts/lib/tasks.mjs';
import {extractSummary, parseGroupIssue, parseGroupMetaComment} from '../shared/task-issue.mjs';

test('task parser classifies status, resolves project and mentor fallbacks, and sanitizes issue HTML', () => {
  assert.equal(classifyTaskStatus({state: 'open', state_reason: null, assignees: []}), 'available');
  assert.equal(classifyTaskStatus({state: 'open', state_reason: null, assignees: [{id: 1}]}), 'claimed');
  assert.equal(classifyTaskStatus({state: 'closed', state_reason: 'completed', assignees: [{id: 1}]}), 'completed');
  assert.equal(classifyTaskStatus({state: 'closed', state_reason: 'not_planned', assignees: []}), 'closed');

  assert.deepEqual(extractProjects({
    labels: [{name: 'difficulty/level1'}, {name: '2026'}],
    body: '### Project / 实践项目\n\nZephyr\n\n### Background / 问题背景\n\nDetails.',
  }), ['zephyr']);

  assert.deepEqual(extractMentors(
    '### Mentor / 导师\n\n<!-- mfcp-mentor:start -->\n\nMentor: [@zevorn](https://github.com/zevorn)\n\n<!-- mfcp-mentor-command: "https://example.com" -->\n\n<!-- mfcp-mentor:end -->',
  ), ['zevorn']);

  const safe = renderTaskBody('Hello [link](https://example.com) <script>alert(1)</script><a href="javascript:alert(2)" onclick="evil()">bad</a>');
  assert.doesNotMatch(safe, /<script|onclick|javascript:/i);
  assert.match(safe, /target="_blank"/);
  assert.match(safe, /rel="noopener noreferrer"/);
});

test('buildTaskCatalog links Group sub-issues, prerequisite dependencies, and rejects dependency cycles', () => {
  const base = {
    state: 'open',
    state_reason: null,
    assignees: [],
    labels: [{name: '2026'}],
    created_at: '2026-12-01T00:00:00Z',
    updated_at: '2026-12-02T00:00:00Z',
    comments: 0,
  };
  const groupIssue = {
    ...base,
    number: 500,
    title: '[Group] QEMU: MusePi Pro platform support',
    type: {name: 'Group'},
    labels: [{name: 'project/qemu'}, {name: '2026'}],
    body: '### Background / 问题背景\n\nEnd-to-end QEMU machine bringup.\n\n### Mentor / 导师\n\n@zevorn',
    sub_issue_numbers: [501, 502, 503],
  };
  const task1 = {
    ...base,
    number: 501,
    title: '[Task] QEMU: add MusePi Pro machine core',
    type: {name: 'Task'},
    state: 'closed',
    state_reason: 'completed',
    labels: [{name: 'project/qemu'}, {name: 'difficulty/level2'}, {name: '2026'}],
    parent_number: 500,
  };
  const task2 = {
    ...base,
    number: 502,
    title: '[Task] QEMU: add MusePi Pro SDHCI model',
    type: {name: 'Task'},
    // Intentionally omit project label to verify inheritance from parent Group.
    labels: [{name: 'difficulty/level2'}, {name: '2026'}],
    parent_number: 500,
    blocked_by: [{number: 501, state: 'closed', state_reason: 'completed'}],
  };
  const task3 = {
    ...base,
    number: 503,
    title: '[Task] QEMU: add MusePi Pro Linux functional test',
    type: {name: 'Task'},
    labels: [{name: 'project/qemu'}, {name: 'difficulty/level3'}, {name: '2026'}],
    parent_number: 500,
    blocked_by: [{number: 502, state: 'open', state_reason: null}],
  };
  const standalone = {
    ...base,
    number: 504,
    title: '[Task] Zephyr: fix board docs typo',
    type: {name: 'Task'},
    labels: [{name: 'project/zephyr'}, {name: 'difficulty/level1'}, {name: '2026'}],
  };

  const catalog = buildTaskCatalog([groupIssue, task1, task2, task3, standalone]);
  assert.equal(catalog.items.length, 4);
  assert.equal(catalog.groups.length, 1);

  const [group] = catalog.groups;
  assert.equal(group.displayTitle, 'QEMU: MusePi Pro platform support');
  assert.deepEqual(group.taskNumbers, [501, 502, 503]);
  assert.deepEqual(group.levelRange, [2, 3]);
  assert.deepEqual(group.stats, {total: 3, ready: 1, blocked: 1, claimed: 0, completed: 1, closed: 0});

  const byNum = new Map(catalog.items.map(item => [item.number, item]));
  assert.deepEqual(byNum.get(502).projects, ['qemu']);
  assert.equal(byNum.get(502).groupNumber, 500);
  assert.equal(byNum.get(502).groupOrder, 1);
  assert.equal(byNum.get(502).isBlocked, false);
  assert.deepEqual(byNum.get(502).blocking.map(dep => dep.number), [503]);

  assert.equal(byNum.get(503).isBlocked, true);
  assert.deepEqual(byNum.get(503).blockedBy, [{
    number: 502,
    title: 'QEMU: add MusePi Pro SDHCI model',
    titleI18n: {zh: 'QEMU: add MusePi Pro SDHCI model', en: 'QEMU: add MusePi Pro SDHCI model'},
    status: 'available',
  }]);
  assert.equal(byNum.get(504).groupNumber, null);

  // Cross-project Group without explicit project labels derives projects from its sub-issues.
  const crossGroup = {
    ...base,
    number: 600,
    title: '[Group] ROCK 5B platform enablement',
    type: {name: 'Group'},
    labels: [{name: '2026'}],
    body: [
      '### Category',
      '',
      'Joint program / 专项合作与联合培养',
      '',
      '### Chinese title',
      '',
      'ROCK 5B 平台支持',
      '',
      '### Short label',
      '',
      '华科联合培养 | HUST Joint Program',
      '',
      '### Host and partners',
      '',
      '华中科技大学开放原子开源俱乐部主办 · MissionHub 协作',
      '',
      '### Background and milestone goal',
      '',
      'Pair QEMU modeling with Zephyr drivers.',
      '',
      '### Mentor',
      '',
      '@zevorn',
    ].join('\n'),
    sub_issue_numbers: [601, 602],
  };
  const crossQemu = {
    ...base,
    number: 601,
    title: '[Task] QEMU: model RK3588 I2C',
    type: {name: 'Task'},
    labels: [{name: 'project/qemu'}, {name: 'difficulty/level2'}, {name: '2026'}],
    parent_number: 600,
  };
  const crossZephyr = {
    ...base,
    number: 602,
    title: '[Task] Zephyr: implement RK3588 I2C driver',
    type: {name: 'Task'},
    labels: [{name: 'project/zephyr'}, {name: 'difficulty/level2'}, {name: '2026'}],
    parent_number: 600,
    blocked_by: [{number: 601, state: 'open', state_reason: null}],
  };
  const crossCatalog = buildTaskCatalog([crossGroup, crossQemu, crossZephyr]);
  assert.deepEqual(crossCatalog.groups[0].projects, ['zephyr', 'qemu']);
  assert.deepEqual(crossCatalog.groups[0].titleI18n, {zh: 'ROCK 5B 平台支持', en: 'ROCK 5B platform enablement'});
  assert.deepEqual(crossCatalog.groups[0].shortLabelI18n, {zh: '华科联合培养', en: 'HUST Joint Program'});
  assert.equal(crossCatalog.groups[0].category, 'partner');
  assert.equal(crossCatalog.groups[0].host, '华中科技大学开放原子开源俱乐部主办 · MissionHub 协作');
  assert.equal(crossCatalog.groups[0].audience, null);
  assert.equal(crossCatalog.groups[0].hardware, null);
  assert.deepEqual(crossCatalog.groups[0].communityLinks, []);
  assert.doesNotMatch(crossCatalog.groups[0].bodyHtml, /Chinese title|Short label|Host and partners/);
  assert.deepEqual(crossCatalog.items.find(item => item.number === 602).groupTitleI18n, {zh: 'ROCK 5B 平台支持', en: 'ROCK 5B platform enablement'});
  assert.deepEqual(crossCatalog.items.find(item => item.number === 602).groupShortLabelI18n, {zh: '华科联合培养', en: 'HUST Joint Program'});
  assert.equal(crossCatalog.items.find(item => item.number === 602).groupCategory, 'partner');
  assert.equal(crossCatalog.items.find(item => item.number === 602).isBlocked, true);
  assert.deepEqual(group.titleI18n, {zh: 'QEMU: MusePi Pro platform support', en: 'QEMU: MusePi Pro platform support'});
  assert.equal(group.category, 'track');

  // Circular dependencies must fail validation cleanly.
  const cyclicA = {...task2, blocked_by: [{number: 503, state: 'open', state_reason: null}]};
  assert.throws(
    () => buildTaskCatalog([groupIssue, cyclicA, task3]),
    /Circular task dependency detected: #502 -> #503 -> #502|#503 -> #502 -> #503/,
  );
});

test('parseGroupMetaComment and parseGroupIssue resolve comment metadata, group/partner label, and legacy fallback', () => {
  const commentBody = [
    '<!-- mfcp:group',
    'title_zh: 华科开源俱乐部 × MFCP 联合培养专题',
    'short_zh: 华科联合培养',
    'short_en: HUST Joint Program',
    'category: partner',
    'host: 华中科技大学开放原子开源俱乐部主办 · MissionHub 协作',
    'audience: 在校本科生、研究生及开源新手',
    'hardware: 进群后按说明申请 ROCK 5B / MusePi Pro 开发板借用',
    'links:',
    '  - 华科联合培养 QQ 群 | https://qm.qq.com/q/example123',
    '  - MFCP 飞书交流群 | http://example.org/feishu',
    '  - 恶意链接 | javascript:alert(1)',
    '  - 缺少地址',
    '-->',
    '',
    '### Background and milestone goal',
    '',
    '通过真实开源社区任务培养系统软件贡献者。',
    '',
    '### Scope and task categories',
    '',
    '- QEMU modeling',
    '- Zephyr drivers',
    '',
    '### Mentor',
    '',
    '@zevorn',
  ].join('\n');

  const meta = parseGroupMetaComment(commentBody);
  assert.equal(meta.title_zh, '华科开源俱乐部 × MFCP 联合培养专题');
  assert.equal(meta.short_zh, '华科联合培养');
  assert.equal(meta.short_en, 'HUST Joint Program');
  assert.equal(meta.category, 'partner');
  assert.equal(meta.host, '华中科技大学开放原子开源俱乐部主办 · MissionHub 协作');
  assert.equal(meta.audience, '在校本科生、研究生及开源新手');
  assert.equal(meta.hardware, '进群后按说明申请 ROCK 5B / MusePi Pro 开发板借用');
  assert.deepEqual(meta.links, [
    {label: '华科联合培养 QQ 群', href: 'https://qm.qq.com/q/example123'},
    {label: 'MFCP 飞书交流群', href: 'http://example.org/feishu'},
  ]);

  const parsedFromComment = parseGroupIssue({
    number: 700,
    title: '[Group] HUST OpenAtom x MFCP Joint Program',
    state: 'open',
    labels: [{name: '2026'}],
    body: commentBody,
    sub_issue_numbers: [],
  });
  assert.deepEqual(parsedFromComment.titleI18n, {
    zh: '华科开源俱乐部 × MFCP 联合培养专题',
    en: 'HUST OpenAtom x MFCP Joint Program',
  });
  assert.deepEqual(parsedFromComment.shortLabelI18n, {
    zh: '华科联合培养',
    en: 'HUST Joint Program',
  });
  assert.equal(parsedFromComment.category, 'partner');
  assert.equal(parsedFromComment.host, '华中科技大学开放原子开源俱乐部主办 · MissionHub 协作');
  assert.equal(parsedFromComment.audience, '在校本科生、研究生及开源新手');
  assert.equal(parsedFromComment.hardware, '进群后按说明申请 ROCK 5B / MusePi Pro 开发板借用');
  assert.deepEqual(parsedFromComment.communityLinks, [
    {label: '华科联合培养 QQ 群', href: 'https://qm.qq.com/q/example123'},
    {label: 'MFCP 飞书交流群', href: 'http://example.org/feishu'},
  ]);
  assert.equal(parsedFromComment.summary, '通过真实开源社区任务培养系统软件贡献者。');

  // group/partner label sets category=partner when comment omits category.
  const parsedFromLabel = parseGroupIssue({
    number: 701,
    title: '[Group] Partner track via label',
    state: 'open',
    labels: [{name: '2026'}, {name: 'group/partner'}],
    body: '<!-- mfcp:group\ntitle_zh: 标签识别合作专题\n-->\n\n### Background and milestone goal\n\n面向高校联合培养。',
    sub_issue_numbers: [],
  });
  assert.equal(parsedFromLabel.category, 'partner');
  assert.deepEqual(parsedFromLabel.titleI18n, {zh: '标签识别合作专题', en: 'Partner track via label'});
  assert.equal(parsedFromLabel.summary, '面向高校联合培养。');

  // Comment metadata overrides both group/partner label and legacy heading sections.
  const parsedOverride = parseGroupIssue({
    number: 702,
    title: '[Group] Comment override priority',
    state: 'open',
    labels: [{name: '2026'}, {name: 'group/partner'}],
    body: [
      '<!-- mfcp:group',
      'title_zh: 注释优先标题',
      'category: track',
      'badge: 🔥',
      'host: 注释主办方',
      '-->',
      '',
      '### Chinese title',
      '',
      '旧版标题',
      '',
      '### Host and partners',
      '',
      '旧版主办方',
      '',
      '### Background and milestone goal',
      '',
      '正文首段内容。',
    ].join('\n'),
    sub_issue_numbers: [],
  });
  assert.equal(parsedOverride.category, 'track');
  assert.equal(parsedOverride.badge, '🔥');
  assert.equal(parsedOverride.titleI18n.zh, '注释优先标题');
  assert.equal(parsedOverride.host, '注释主办方');
  assert.equal(extractSummary(parsedOverride.summary), '正文首段内容。');
  assert.equal(extractSummary(
    '<!-- mfcp:group\ntitle_zh: 忽略注释\n-->\n\n### Chinese title\n\n忽略旧元数据\n\n### Background and milestone goal\n\n干净提取首段。',
  ), '干净提取首段。');
});

test('Chinese issues take their English version and metadata from comments', () => {
  const base = {
    state: 'open',
    state_reason: null,
    assignees: [],
    created_at: '2026-12-01T00:00:00Z',
    updated_at: '2026-12-02T00:00:00Z',
    comments: 0,
  };
  const task = {
    ...base,
    number: 801,
    title: '[Task] Zephyr：新增 RK3568 PWM 驱动',
    type: {name: 'Task'},
    labels: [{name: '2026'}, {name: 'difficulty/level2'}],
    parent_number: 800,
    body: [
      '<!-- mfcp:task', 'title_en: Zephyr: add RK3568 PWM driver', 'projects: zephyr, linux', 'difficulty: L2', '-->', '',
      '### 导师', '',
      '<!-- mfcp:section mentor', '### Mentor', '', 'Weekly reviews.', '-->', '',
      '<!-- mfcp-mentor:start -->', '', 'Mentor: [@zevorn](https://github.com/zevorn)', '', '<!-- mfcp-mentor:end -->', '',
      '每周评审。', '',
      '### 难度依据', '',
      '<!-- mfcp:section difficulty-rationale', '### Difficulty rationale', '', 'Independent driver work.', '-->', '',
      '独立驱动开发与验证。', '',
      '### 问题背景', '',
      '<!-- mfcp:section background', '### Background', '', 'The `a --&gt; b` path has no driver yet.', '-->', '',
      '上游尚未包含 PWM 驱动。', '',
      '### 目标与交付内容', '',
      '<!-- mfcp:section goals', '### Goals and deliverables', '', 'Implement PWM driver.', '-->', '',
      '实现 PWM 驱动。', '',
      '### 验收条件', '',
      '<!-- mfcp:section acceptance', '### Acceptance criteria', '', 'Pass twister.', '-->', '',
      '通过 twister 测试。',
    ].join('\n'),
  };
  const group = {
    ...base,
    number: 800,
    title: '[Group] RK3568 平台支持',
    type: {name: 'Group'},
    labels: [{name: '2026'}],
    sub_issue_numbers: [801],
    body: [
      '<!-- mfcp:group', 'title_en: RK3568 platform support', 'host: 主办方', 'host_en: Host',
      'links:', '  - 交流群 | Chat group | https://example.com/group', '-->', '',
      '### 背景与专题总目标', '',
      '<!-- mfcp:section background', '### Background and milestone goal', '', 'Bring up the board.', '-->', '',
      '完成开发板支持。',
    ].join('\n'),
  };
  const catalog = buildTaskCatalog([group, task]);
  const [item] = catalog.items;
  assert.deepEqual(item.titleI18n, {zh: 'Zephyr：新增 RK3568 PWM 驱动', en: 'Zephyr: add RK3568 PWM driver'});
  assert.deepEqual(item.projects, ['zephyr', 'linux']);
  assert.deepEqual(item.mentors, ['zevorn']);

  // Background, goals, then difficulty rationale come first in both languages, and the bot's mentor block appears in both.
  const zh = load(item.bodyHtml);
  const en = load(item.bodyHtmlEn);
  assert.deepEqual(zh('h3').toArray().map(node => zh(node).text()), ['问题背景', '目标与交付内容', '难度依据', '验收条件', '导师']);
  assert.deepEqual(en('h3').toArray().map(node => en(node).text()), ['Background', 'Goals and deliverables', 'Difficulty rationale', 'Acceptance criteria', 'Mentor']);
  assert.deepEqual(item.bodySections.map(section => section.kind), ['background', 'goals', 'requirements', 'acceptance', 'contact']);
  assert.deepEqual(item.bodySectionsEn.map(section => section.kind), ['background', 'goals', 'requirements', 'acceptance', 'contact']);
  assert.match(zh.text(), /上游尚未包含 PWM 驱动。[\s\S]*@zevorn[\s\S]*每周评审。/);
  assert.match(en.text(), /The a --> b path has no driver yet\.[\s\S]*@zevorn[\s\S]*Weekly reviews\./);
  assert.doesNotMatch(zh.text(), /driver yet|Weekly reviews/);
  assert.doesNotMatch(en.text(), /\p{Script=Han}/u);

  const [parent] = catalog.groups;
  assert.deepEqual(parent.titleI18n, {zh: 'RK3568 平台支持', en: 'RK3568 platform support'});
  assert.deepEqual(parent.hostI18n, {zh: '主办方', en: 'Host'});
  assert.deepEqual(parent.summaryI18n, {zh: '完成开发板支持。', en: 'Bring up the board.'});
  assert.deepEqual(parent.communityLinks, [{label: '交流群', labelEn: 'Chat group', href: 'https://example.com/group'}]);

  // Without English comments the Chinese text is the only version.
  const [untranslated] = buildTaskCatalog([{...task, parent_number: null, body: '### Background / 问题背景\n\n仅有中文。'}]).items;
  assert.equal(untranslated.bodyHtmlEn, null);
  assert.equal(load(untranslated.bodyHtml)('h3').text(), '问题背景');
});

test('Task Plaza and profile index build from real GitHub Task issues and repository records', async () => {
  await mkdir('.mfcp-runtime', {recursive: true});
  const output = await mkdtemp('.mfcp-runtime/tasks-plaza-');
  try {
    const issues = await loadTaskIssues();
    const {program} = await buildPages('.', {output, issues});

    const taskHtml = await readFile(join(output, 'tasks/index.html'), 'utf8');
    const $ = load(taskHtml);
    const data = JSON.parse(await readFile(join(output, 'tasks/tasks-data.json'), 'utf8'));
    const profileIndex = JSON.parse(await readFile(join(output, 'profile-index.json'), 'utf8'));

    assert.equal($('h1').length, 1);
    assert.equal($('link[rel="canonical"]').attr('href'), 'https://missionhub-oss.github.io/mfcp/tasks/');
    assert.equal($('#main-nav a.nav-tasks-cta').attr('aria-current'), 'page');
    assert.equal($('#main-nav a.nav-tasks-cta').attr('href'), '../tasks/');
    assert.equal(Number($('#main-nav a.nav-tasks-cta .nav-tasks-count').text()), data.stats.available);

    assert.equal(data.items.length, program.stats.tasks);
    assert.equal(data.stats.claimed, program.stats.inProgressTasks);
    assert.equal(data.stats.completed, program.stats.completedTasks);
    assert.equal(data.stats.available + data.stats.claimed + data.stats.completed + data.stats.closed, data.stats.total);
    assert.equal($('.task-card').length, data.items.length);
    assert.deepEqual(data.facets.levels, [1, 2, 3, 4]);
    assert.deepEqual(
      $('#level-filter-group [data-level]').map((_, el) => $(el).text().trim()).get(),
      ['全部等级', 'L1', 'L2', 'L3', 'L4'],
    );
    $('.task-card .pill-level').each((_, el) => {
      assert.doesNotMatch($(el).text(), /XP/);
    });
    assert.equal($('.task-card-summary, .quest-objectives').length, 0);
    assert.ok($('.task-person-chip.is-mentor img[src]').length > 0);

    // Every real task issue should resolve at least one project (via label or body section)
    for (const item of data.items) {
      assert.ok(item.projects.length > 0, `Task #${item.number} is missing resolved project`);
      assert.ok(item.year !== null, `Task #${item.number} is missing year`);
      assert.equal(item.mentorDetails.length, item.mentors.length);
      for (const mentor of item.mentorDetails) assert.match(mentor.avatarUrl, /^https:\/\/(?:avatars\.githubusercontent\.com|github\.com)\//);
      assert.doesNotMatch(item.summary, /https?:\/\//i);
      assert.ok(Array.isArray(item.objectives) && item.objectives.length <= 2);
      for (const obj of item.objectives) assert.doesNotMatch(obj, /https?:\/\//i);
      assert.doesNotMatch(item.bodyHtml, /<script|<iframe|onclick=/i);
    }

    // Verify all i18n keys on tasks page exist in both languages and start in Chinese
    const {copy} = JSON.parse($('#page-data').text());
    for (const attribute of ['data-i18n', 'data-i18n-placeholder', 'data-i18n-aria-label', 'data-i18n-alt']) {
      $(`[${attribute}]`).each((_, element) => {
        const key = $(element).attr(attribute);
        assert.ok(copy[key]?.en && copy[key]?.zh, `Missing Task Plaza bilingual content: ${key}`);
        const rendered = attribute === 'data-i18n' ? $(element).text() : $(element).attr(attribute.slice('data-i18n-'.length));
        assert.equal(rendered, copy[key].zh, `Incorrect initial language on tasks page: ${key}`);
      });
    }

    // Verify all assets linked from tasks/index.html exist
    for (const element of $('script[src], link[rel="stylesheet"]').toArray()) {
      const path = $(element).attr('src') ?? $(element).attr('href');
      await access(join(output, 'tasks', path.split('?')[0]));
    }

    // Verify profile-index includes all registered participants (including L4) and governance roles
    assert.equal(profileIndex.participants.length, program.participants.length);
    const zevorn = profileIndex.participants.find(person => person.login.toLowerCase() === 'zevorn');
    assert.ok(zevorn, 'Expected L4 participant zevorn in profile-index.json');
    assert.equal(zevorn.level, 4);
    assert.ok(zevorn.roles.includes('maintainer'));
    assert.ok(zevorn.roles.includes('mentor'));
    assert.ok(zevorn.recognitions.length > 0);
    assert.ok(zevorn.mentoring.total >= zevorn.mentoring.completed);
    assert.ok(zevorn.mentoring.completed > 0);
    assert.ok(zevorn.mentoring.projectCount > 0);
    assert.ok(Array.isArray(zevorn.projects) && zevorn.projects.length > 0);
    assert.ok(Array.isArray(zevorn.contributionsList) && zevorn.contributionsList.length > 0);

    // Verify per-contributor static open-source resume pages (/<username>/)
    await access(join(output, '404.html'));
    for (const slug of ['zevorn', 'asymecat']) {
      const person = profileIndex.participants.find(item => item.login.toLowerCase() === slug);
      assert.ok(person, `Expected participant ${slug}`);
      const resumePage = load(await readFile(join(output, slug, 'index.html'), 'utf8'));
      assert.equal(resumePage('h1').text().trim(), '开源履历。');
      assert.equal(resumePage('link[rel="canonical"]').attr('href'), `https://missionhub-oss.github.io/mfcp/${slug}/`);
      assert.equal(resumePage('#profile-page-signin').is('[hidden]'), true);
      assert.equal(resumePage('#profile-page-dashboard').is('[hidden]'), false);
      const resumePayload = JSON.parse(resumePage('#page-data').text());
      assert.equal(resumePayload.profileLogin, person.login);
      assert.equal(resumePayload.profileData.id, person.id);
      assert.equal(resumePayload.leaderboardCount, program.leaderboard.length);
      for (const attribute of ['data-i18n', 'data-i18n-placeholder', 'data-i18n-aria-label', 'data-i18n-alt']) {
        resumePage(`[${attribute}]`).each((_, element) => {
          const key = resumePage(element).attr(attribute);
          assert.ok(resumePayload.copy[key]?.en && resumePayload.copy[key]?.zh, `Missing resume bilingual content: ${key}`);
          const rendered = attribute === 'data-i18n' ? resumePage(element).text() : resumePage(element).attr(attribute.slice('data-i18n-'.length));
          assert.equal(rendered, resumePayload.copy[key].zh, `Incorrect initial resume language: ${key}`);
        });
      }
      for (const element of resumePage('script[src], link[rel="stylesheet"]').toArray()) {
        const path = resumePage(element).attr('href') ?? resumePage(element).attr('src');
        await access(join(output, slug, path.split('?')[0]));
      }
    }

    // Verify dedicated profile page builds cleanly
    const profilePage = load(await readFile(join(output, 'profile/index.html'), 'utf8'));
    assert.equal(profilePage('h1').length, 1);
    assert.equal(profilePage('link[rel="canonical"]').attr('href'), 'https://missionhub-oss.github.io/mfcp/profile/');
    assert.equal(profilePage('#account-trigger').attr('aria-current'), 'page');
    assert.equal(profilePage('.header-actions .github-star-link').length, 0);
    const profileCopy = JSON.parse(profilePage('#page-data').text()).copy;
    for (const attribute of ['data-i18n', 'data-i18n-placeholder', 'data-i18n-aria-label', 'data-i18n-alt']) {
      profilePage(`[${attribute}]`).each((_, element) => {
        const key = profilePage(element).attr(attribute);
        assert.ok(profileCopy[key]?.en && profileCopy[key]?.zh, `Missing profile bilingual content: ${key}`);
        const rendered = attribute === 'data-i18n' ? profilePage(element).text() : profilePage(element).attr(attribute.slice('data-i18n-'.length));
        assert.equal(rendered, profileCopy[key].zh, `Incorrect initial profile language: ${key}`);
      });
    }
    for (const element of profilePage('script[src], link[rel="stylesheet"]').toArray()) {
      const path = profilePage(element).attr('href') ?? profilePage(element).attr('src');
      await access(join(output, 'profile', path.split('?')[0]));
    }
    assert.equal(profilePage('#profile-username-input').length, 1);
    assert.equal(profilePage('#github-username-input').length, 1);
  } finally {
    await rm(output, {recursive: true, force: true});
  }
});
