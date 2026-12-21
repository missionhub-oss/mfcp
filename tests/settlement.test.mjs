// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {acceptanceCriteria, issueProjectLabel, recordTaskSettlement, signoffs, verifySettlementSignoffs} from '../scripts/lib/progression.mjs';
import {assertUniqueUpstreamCredits, normalizeProfile, participantPath, totals, validateProfile} from '../scripts/lib/profile.mjs';
import {taskSettings} from '../scripts/lib/commands.mjs';
import {completionPatch} from '../scripts/lib/task-completion.mjs';
import {withMentorSignoffs} from '../scripts/lib/mentors.mjs';
import {errorOutcome} from '../scripts/lib/command-feedback.mjs';

const evidence = JSON.parse(await readFile(new URL('./fixtures/settlement-evidence.json', import.meta.url), 'utf8'));
const qemu = JSON.parse(await readFile(new URL('./fixtures/qemu-settlement-evidence.json', import.meta.url), 'utf8'));
const governance = JSON.parse(await readFile(new URL('../programs/2026/governance.json', import.meta.url), 'utf8'));
const mentors = governance.mentors.map(record => withMentorSignoffs({id: record.github_id, login: record.github_login}, governance));

test('merged Sashiko patches retain eligible mentors in configuration order', () => {
  assert.equal(evidence.profile.contributions.length, 0);
  const selected = verifySettlementSignoffs(evidence.commits, [evidence.profile.github_id], mentors);
  assert.deepEqual(selected, mentors);
  for (const commit of evidence.commits) {
    assert.deepEqual(verifySettlementSignoffs([commit], [evidence.profile.github_id], selected), selected);
  }
  const otherMentors = mentors.filter(mentor => mentor.login !== 'zevorn');
  assert.deepEqual(verifySettlementSignoffs(evidence.commits, [evidence.profile.github_id], otherMentors), otherMentors);
  assert.throws(() => verifySettlementSignoffs(evidence.commits, [selected[0].id], mentors), /attributable author/);
  assert.throws(() => verifySettlementSignoffs([], [evidence.profile.github_id], mentors), /no patch commits/);
});

test('merged QEMU author-only patches can settle with a configured independent mentor', () => {
  const configured = mentors.filter(mentor => mentor.login === 'zevorn');
  assert.deepEqual(signoffs(qemu.commits[0].commit.message), ['zifeng su <2859049527@qq.com>']);
  assert.deepEqual(verifySettlementSignoffs(qemu.commits, [qemu.participant.github_id], configured), configured);
  const reversed = [...mentors].reverse();
  assert.deepEqual(verifySettlementSignoffs(qemu.commits, [qemu.participant.github_id], reversed), reversed);
});

test('each signed commit in a shared task can come from a different assignee', () => {
  const commits = [evidence.commits[0], qemu.commits[0]];
  const ids = commits.map(commit => commit.author.id);
  assert.equal(new Set(ids).size, 2);
  assert.deepEqual(verifySettlementSignoffs(commits, ids, mentors), mentors);
  assert.throws(() => verifySettlementSignoffs(commits, ids.slice(1), mentors), /attributable author/);
});

test('settlement requires an independent mentor and the actual patch author signature', () => {
  assert.throws(() => verifySettlementSignoffs(qemu.commits, [qemu.participant.github_id], []), /configured independent mentor/);
  const contributor = {id: qemu.participant.github_id, login: qemu.participant.github_login};
  assert.throws(() => verifySettlementSignoffs(qemu.commits, [qemu.participant.github_id], [contributor]), /configured independent mentor/);
  assert.deepEqual(verifySettlementSignoffs(qemu.commits, [qemu.participant.github_id], [contributor, ...mentors]), mentors);
  assert.throws(() => verifySettlementSignoffs(qemu.commits, [evidence.profile.github_id], mentors), /attributable author/);
  const mergeAuthor = {github_id: qemu.unsigned_commit.author.id};
  assert.deepEqual(signoffs(qemu.unsigned_commit.commit.message), []);
  assert.throws(() => verifySettlementSignoffs([qemu.unsigned_commit], [mergeAuthor.github_id], mentors), /matching author DCO/);
});

test('project acceptance criteria from issue labels can relax DCO and collaborator commit checks', () => {
  const rules = {
    project_acceptance: {
      'project/humanize': {
        require_dco: false,
        require_pr_author: false,
        require_all_patch_authors: false,
      },
    },
  };
  assert.equal(issueProjectLabel({labels: [{name: 'project/humanize'}, {name: 'difficulty/level3'}]}), 'project/humanize');
  assert.equal(issueProjectLabel({labels: [{name: 'difficulty/level3'}]}), null);
  assert.throws(() => issueProjectLabel({labels: [{name: 'project/humanize'}, {name: 'project/zephyr'}]}), /at most one project label/);

  const humanizeCriteria = acceptanceCriteria(rules, 'project/humanize');
  assert.deepEqual(humanizeCriteria, {require_dco: false, require_pr_author: false, require_all_patch_authors: false});
  const defaultCriteria = acceptanceCriteria(rules, 'project/zephyr');
  assert.deepEqual(defaultCriteria, {require_dco: true, require_pr_author: true, require_all_patch_authors: true});

  const mergeAuthor = {github_id: qemu.unsigned_commit.author.id};
  assert.deepEqual(
    verifySettlementSignoffs([qemu.unsigned_commit, evidence.commits[0]], [mergeAuthor.github_id], mentors, humanizeCriteria),
    mentors.filter(mentor => mentor.id !== mergeAuthor.github_id),
  );
  assert.throws(
    () => verifySettlementSignoffs([evidence.commits[0]], [mergeAuthor.github_id], mentors, humanizeCriteria),
    /at least one patch commit/,
  );
});

test('an actual settlement request cannot close the task before its credit is published', () => {
  assert.equal(evidence.issue.state, 'open');
  assert.equal(completionPatch(evidence.issue, [evidence.profile], evidence.command_source, []), null);
  const outcome = errorOutcome(new Error('Settlement is recorded; automatic closure is pending. GitHub did not confirm completion.'));
  assert.equal(outcome.status, 'waiting');
});

test('shared settlement awards full XP to both assignees and closes only after both records are present', async () => {
  const published = JSON.parse(await readFile(new URL('../participants/wzxzhuxi.json', import.meta.url), 'utf8'));
  const contract = published.contributions.find(task => task.issue === evidence.issue.number);
  const [settled] = contract.settlements;
  const {source, at} = settled.proof;
  const comment = {body: `@mfcp-progress settle ${evidence.source}`, created_at: at, updated_at: at};
  const configuration = {mentor: {id: contract.mentor_id}, proof: contract.configuration};
  const settlement = {configuration, configurations: [configuration], policy: contract.policy,
    prs: settled.upstream, points: contract.points};
  const profiles = [evidence.profile, qemu.participant].map(p => normalizeProfile(p, participantPath(p.github_login)));
  const assignees = profiles.map(p => ({type: 'User', id: p.github_id, login: p.github_login}));
  const issue = {...evidence.issue, assignees: assignees.toReversed()};
  const settings = taskSettings(issue, {at});
  assert.deepEqual(settings.participant_ids, taskSettings({...issue, assignees}, {at}).participant_ids);
  assert.deepEqual(verifySettlementSignoffs(evidence.commits, settings.participant_ids, mentors), mentors);
  for (const profile of profiles) {
    const before = totals(profile);
    recordTaskSettlement(profile, issue, settings, settlement, settled.id, settled.proof);
    const after = totals(profile);
    assert.equal(after.experience - before.experience, 30);
    assert.equal(after.tasks - before.tasks, 1);
    assert.equal(after.pull_requests - before.pull_requests, Number(profile.github_id === settled.upstream[0].author));
    profile.experience = after.experience;
    validateProfile(profile, participantPath(profile.github_login));
    if (profile === profiles[0]) assert.equal(completionPatch(issue, profiles, source, [], comment), null);
  }
  assert.deepEqual(completionPatch(issue, profiles, source, [], comment), {state: 'closed', state_reason: 'completed'});
  assert.throws(() => completionPatch(evidence.issue, profiles.slice(0, 1), source, [], comment), /fields changed/);
  assert.doesNotThrow(() => assertUniqueUpstreamCredits(profiles));
  const duplicateTask = structuredClone(profiles[1]);
  duplicateTask.contributions[0].issue += 1;
  assert.throws(() => assertUniqueUpstreamCredits([profiles[0], duplicateTask]), /Upstream PR credited twice/);
});

test('signoffs accepts consecutive trailing DCO paragraphs while ignoring body prose', () => {
  const split = [
    'hw/i2c: fix RK3588 transfer semantics',
    '',
    'Fix register read and repeated START behavior.',
    '',
    'Signed-off-by: Shengyu Deng <dengsy0207@gmail.com>',
    '',
    'Signed-off-by: Chao Liu <chao.liu@processmission.com>',
  ].join('\n');
  assert.deepEqual(signoffs(split), [
    'shengyu deng <dengsy0207@gmail.com>',
    'chao liu <chao.liu@processmission.com>',
  ]);

  const buried = [
    'hw/i2c: example',
    '',
    'Signed-off-by: Not A Trailer <fake@example.com>',
    '',
    'Explanation text continues after the example.',
    '',
    'Signed-off-by: Shengyu Deng <dengsy0207@gmail.com>',
  ].join('\n');
  assert.deepEqual(signoffs(buried), ['shengyu deng <dengsy0207@gmail.com>']);
});
