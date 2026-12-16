// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {execFileSync} from 'node:child_process';
import {cp, mkdir, mkdtemp, readdir, readFile, rm, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createClient, REPOSITORY_ID} from '../scripts/lib/github.mjs';
import {activeSettlement, eligible, equal, normalizeProfile, rulesSchema, totals, validateProfile} from '../scripts/lib/profile.mjs';
import {buildProposal} from '../scripts/lib/progression.mjs';
import {collectReconciliationWork, reconciliationStateSchema} from '../scripts/lib/reconciliation.mjs';
import {notificationsFor} from '../scripts/lib/notifications.mjs';
import {loadProgram} from '../scripts/lib/pages.mjs';
import {cleanupProgressionBranches} from '../scripts/lib/branch-cleanup.mjs';
import {gitBlobSha} from '../scripts/read-pr-input.mjs';

const v7 = rulesSchema.parse(JSON.parse(await readFile(new URL('../programs/2026/rules/v7.json', import.meta.url), 'utf8')));
const v8 = rulesSchema.parse(JSON.parse(await readFile(new URL('../programs/2026/rules/v8.json', import.meta.url), 'utf8')));
const yydawxRaw = JSON.parse(await readFile(new URL('../participants/yydawx.json', import.meta.url), 'utf8'));
const wzxzhuxiRaw = JSON.parse(await readFile(new URL('../participants/wzxzhuxi.json', import.meta.url), 'utf8'));

function l1Snapshot(record, path) {
  const clone = normalizeProfile(structuredClone(record), path);
  const v8Promo = clone.promotions.find(event => event.policy?.id === '2026.v8');
  if (v8Promo?.proof?.at) {
    const cutoff = Date.parse(v8Promo.proof.at);
    clone.contributions = clone.contributions
      .map(task => ({
        ...task,
        settlements: task.settlements.filter(settlement => Date.parse(settlement.proof.at) <= cutoff),
      }))
      .filter(task => task.settlements.length > 0);
  }
  clone.promotions = clone.promotions.filter(event => event.to <= 1);
  clone.level = clone.promotions.length ? 1 : 0;
  clone.experience = totals(clone).experience;
  const proofs = [
    ...clone.promotions.map(event => event.proof),
    ...clone.contributions.flatMap(task => task.settlements.map(settlement => settlement.proof)),
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  clone.last_event = proofs[0]?.source ?? null;
  clone.updated_at = proofs[0]?.at ?? null;
  return clone;
}

function startServer(handler) {
  return new Promise(resolve => {
    const server = http.createServer(handler);
    server.listen(0, '127.0.0.1', () => {
      const {port} = server.address();
      resolve({server, baseUrl: `http://127.0.0.1:${port}`});
    });
  });
}

async function createRepoServer({profiles, openPulls = [], branches = [], bot = {id: 345823948, login: 'mfcp-progress[bot]', type: 'Bot'}}) {
  const ref = execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim();
  const ruleNames = (await readdir('programs/2026/rules')).filter(name => /^v\d+\.json$/.test(name)).sort();
  const files = new Map();
  for (const name of ruleNames) {
    const path = `programs/2026/rules/${name}`;
    const raw = await readFile(path);
    files.set(path, {raw, sha: gitBlobSha(raw)});
  }
  const govRaw = await readFile('programs/2026/governance.json');
  files.set('programs/2026/governance.json', {raw: govRaw, sha: gitBlobSha(govRaw)});
  for (const {path, profile} of profiles) {
    const raw = Buffer.from(JSON.stringify(profile, null, 2) + '\n');
    files.set(path, {raw, sha: gitBlobSha(raw)});
  }
  const tree = [...files.entries()].map(([path, entry]) => ({path, mode: '100644', type: 'blob', sha: entry.sha}));
  const {server, baseUrl} = await startServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    const json = (body, status = 200) => {
      res.writeHead(status, {'Content-Type': 'application/json'});
      res.end(JSON.stringify(body));
    };
    if (url.pathname === '/repos/missionhub-oss/mfcp') {
      return json({id: REPOSITORY_ID, full_name: 'missionhub-oss/mfcp', default_branch: 'main'});
    }
    if (url.pathname === '/repos/missionhub-oss/mfcp/git/ref/heads/main') {
      return json({object: {sha: ref}});
    }
    if (url.pathname === `/repos/missionhub-oss/mfcp/git/trees/${ref}`) {
      return json({truncated: false, tree});
    }
    if (url.pathname === '/repos/missionhub-oss/mfcp/contents/programs/2026/rules') {
      return json(ruleNames.map(name => ({type: 'file', name, path: `programs/2026/rules/${name}`})));
    }
    if (url.pathname.startsWith('/repos/missionhub-oss/mfcp/contents/')) {
      const path = decodeURIComponent(url.pathname.slice('/repos/missionhub-oss/mfcp/contents/'.length));
      const entry = files.get(path);
      if (!entry) return json({message: 'Not Found'}, 404);
      return json({type: 'file', encoding: 'base64', sha: entry.sha, content: entry.raw.toString('base64')});
    }
    if (url.pathname === '/repos/missionhub-oss/mfcp/pulls') {
      return json(openPulls);
    }
    if (url.pathname === '/repos/missionhub-oss/mfcp/issues') {
      return json([]);
    }
    if (url.pathname === `/users/${encodeURIComponent(bot.login)}`) {
      return json(bot);
    }
    if (url.pathname === '/repos/missionhub-oss/mfcp/branches') {
      return json(branches);
    }
    if (url.pathname.startsWith('/repos/missionhub-oss/mfcp/commits/')) {
      return json({author: {id: bot.id}, committer: {id: bot.id}});
    }
    if (url.pathname.startsWith('/repos/missionhub-oss/mfcp/compare/')) {
      const head = url.pathname.split('/').pop().split('...')[0];
      return json({merge_base_commit: {sha: head}});
    }
    return json({message: `Unexpected path: ${url.pathname}`}, 404);
  });
  const client = createClient('test-token', 'missionhub-oss/mfcp', {apiBaseUrl: baseUrl, retryDelayMs: 10});
  return {server, client, ref};
}

test('2026.v8 drops accepted task and PR count gates for L2 and L3 while keeping XP and difficulty requirements', () => {
  assert.deepEqual(v8.level2, {experience: 100, tasks: 0, pull_requests: 0, level2_tasks: 2, level3_tasks: 0});
  assert.deepEqual(v8.level3, {experience: 300, tasks: 0, pull_requests: 0, level2_tasks: 6, level3_tasks: 2});
  assert.throws(() => rulesSchema.parse({...v8, level2: {...v8.level2, tasks: -1}}));
  assert.throws(() => rulesSchema.parse({...v8, level2: {...v8.level2, pull_requests: -1}}));
  assert.throws(() => rulesSchema.parse({...v8, level3: {...v8.level3, tasks: -1}}));
  assert.throws(() => rulesSchema.parse({...v8, level3: {...v8.level3, pull_requests: -1}}));

  const yydawx = l1Snapshot(yydawxRaw, 'participants/yydawx.json');
  const wzxzhuxi = l1Snapshot(wzxzhuxiRaw, 'participants/wzxzhuxi.json');
  assert.ok(totals(yydawx).experience >= 100 && totals(yydawx).level2_tasks >= 2);
  assert.equal(eligible(yydawx, v7.level2), false);
  assert.equal(eligible(yydawx, v8.level2), true);
  assert.equal(eligible(wzxzhuxi, v8.level2), false);
});

test('policy re-evaluation promotes eligible L1 contributors, notifies on latest task, and hides zero-threshold criteria', async () => {
  const yydawx = l1Snapshot(yydawxRaw, 'participants/yydawx.json');
  const wzxzhuxi = l1Snapshot(wzxzhuxiRaw, 'participants/wzxzhuxi.json');
  const profiles = [
    {path: 'participants/yydawx.json', profile: yydawx},
    {path: 'participants/wzxzhuxi.json', profile: wzxzhuxi},
  ];
  const {server, client, ref} = await createRepoServer({profiles});
  try {
    const state = reconciliationStateSchema.parse({});
    const batch = await collectReconciliationWork(client, state, {
      slug: 'mfcp-progress',
      botId: 345823948,
      now: '2026-12-03T10:00:00+08:00',
    });
    assert.deepEqual(batch.work.map(item => item.source), [
      {kind: 'policy', participant: yydawx.github_id, policy: '2026.v8'},
    ]);

    const source = batch.work[0].source;
    const first = await buildProposal(client, source, ref, {
      slug: 'mfcp-progress',
      now: '2026-12-03T10:00:00+08:00',
    });
    const second = await buildProposal(client, source, ref, {
      slug: 'mfcp-progress',
      now: '2026-12-03T10:05:00+08:00',
    });
    assert.ok(first);
    const [{after}] = first.changes;
    assert.equal(first.mode, 'auto');
    assert.equal(first.action, 'reevaluate');
    assert.equal(first.branch, `progress/auto/reevaluate-${yydawx.github_id}-policy-2026.v8`);
    assert.equal(after.level, 2);
    assert.equal(after.experience, yydawx.experience);
    assert.equal(after.promotions.at(-1).policy.id, '2026.v8');
    assert.equal(after.promotions.at(-1).reason, 'Annual experience and L2+ tasks thresholds met.');
    assert.equal(equal(after, second.changes[0].after), true);
    validateProfile(after, 'participants/yydawx.json');

    // Before v8 takes effect, policy 2026.v8 must not trigger.
    const tooEarly = await buildProposal(client, source, ref, {
      slug: 'mfcp-progress',
      now: '2026-12-03T09:00:00+08:00',
    });
    assert.equal(tooEarly, null);

    // Promotion notification targets the latest settled task issue after task completion.
    const latestSettled = [...after.contributions]
      .filter(task => activeSettlement(after, task))
      .sort((a, b) => Date.parse(activeSettlement(after, b).proof.at) - Date.parse(activeSettlement(after, a).proof.at))[0];
    const notices = notificationsFor(after);
    const l2Notice = notices.find(item => item.kind === 'promotion' && item.body.includes('L1 to L2'));
    assert.ok(l2Notice);
    assert.equal(l2Notice.issue, latestSettled.issue);
    assert.equal(l2Notice.afterCompletion, true);

    // Public site model omits zero-threshold criteria for L1 and links policy promotions to the rule file.
    await mkdir('.mfcp-runtime', {recursive: true});
    const sandbox = await mkdtemp('.mfcp-runtime/rules-pages-');
    try {
      await cp('programs', join(sandbox, 'programs'), {recursive: true});
      await mkdir(join(sandbox, 'participants'), {recursive: true});
      await writeFile(join(sandbox, 'participants/yydawx.json'), JSON.stringify(after, null, 2) + '\n');
      await writeFile(join(sandbox, 'participants/wzxzhuxi.json'), JSON.stringify(wzxzhuxi, null, 2) + '\n');
      const program = await loadProgram(sandbox, {
        now: new Date('2026-12-03T10:00:00+08:00'),
        sha: ref,
        issues: [],
        repoStats: {stars: 0},
      });
      assert.equal(program.rules.id, '2026.v8');
      const l1View = program.participants.find(person => person.login === 'wzxzhuxi');
      assert.deepEqual(l1View.criteria.map(criterion => [criterion.key, criterion.required]), [
        ['experience', 100],
        ['level2_tasks', 2],
      ]);
      const l2View = program.participants.find(person => person.login === 'yydawx');
      assert.equal(l2View.level, 2);
      assert.deepEqual(l2View.criteria.map(criterion => [criterion.key, criterion.required]), [
        ['experience', 300],
        ['level2_tasks', 6],
        ['level3_tasks', 2],
      ]);
      const promotionEvent = l2View.history.find(event => event.policy === '2026.v8');
      assert.equal(promotionEvent.href, 'https://github.com/missionhub-oss/mfcp/blob/main/programs/2026/rules/v8.json');
    } finally {
      await rm(sandbox, {recursive: true, force: true});
    }
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});

test('pending reversals defer policy re-evaluation and merged policy branches are eligible for cleanup', async () => {
  const yydawx = l1Snapshot(yydawxRaw, 'participants/yydawx.json');
  const candidateBranch = `progress/auto/reevaluate-${yydawx.github_id}-policy-2026.v8`;
  const {server, client, ref} = await createRepoServer({
    profiles: [{path: 'participants/yydawx.json', profile: yydawx}],
    openPulls: [{
      user: {login: 'mfcp-progress[bot]'},
      head: {ref: `progress/review/reopened-${yydawx.github_id}-reopened-1`, repo: {id: REPOSITORY_ID}},
      state: 'open',
    }],
    branches: [{name: candidateBranch, protected: false, commit: {sha: 'a'.repeat(40)}}],
  });
  const previousSlug = process.env.MFCP_APP_SLUG;
  process.env.MFCP_APP_SLUG = 'mfcp-progress';
  try {
    const state = reconciliationStateSchema.parse({});
    const batch = await collectReconciliationWork(client, state, {
      slug: 'mfcp-progress',
      botId: 345823948,
      now: '2026-12-03T10:00:00+08:00',
    });
    assert.deepEqual(batch.work, []);
    const blocked = await buildProposal(client, {kind: 'policy', participant: yydawx.github_id, policy: '2026.v8'}, ref, {
      slug: 'mfcp-progress',
      now: '2026-12-03T10:00:00+08:00',
    });
    assert.equal(blocked, null);

    const reports = await cleanupProgressionBranches(client, {write: false});
    assert.deepEqual(reports, [{branch: candidateBranch, head: 'a'.repeat(40), status: 'ready-to-delete'}]);
  } finally {
    if (previousSlug === undefined) delete process.env.MFCP_APP_SLUG;
    else process.env.MFCP_APP_SLUG = previousSlug;
    await new Promise(resolve => server.close(resolve));
  }
});
