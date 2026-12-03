// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {claimActivity, linkedPullRequests, patrolDue, releaseNotice, reminderDue, reminderMarker, reminderNotice,
  staleNotice, unassignedSince} from '../scripts/stale-tasks.mjs';

const evidence = JSON.parse(await readFile(new URL('./fixtures/task-patrol-evidence.json', import.meta.url), 'utf8'));

test('real claimant reports advance activity while automation and body edits do not', () => {
  const {issue, timeline} = evidence.i2c;
  assert.equal(claimActivity(issue, timeline, issue.assignees[0]).lastActivity, '2026-11-30T14:37:02.000Z');
  const pinmux = evidence.pinmux;
  assert.equal(claimActivity(pinmux.issue, pinmux.timeline, pinmux.issue.assignees[0]).lastActivity, '2026-11-10T15:40:10.000Z');
  assert.deepEqual(linkedPullRequests(issue, timeline), ['repos/processmission/qemu/pulls/57']);
});

test('an actual reopening supersedes creation for the next unclaimed period', () => {
  const {issue, timeline} = evidence.reopened;
  assert.equal(unassignedSince(issue, timeline), '2026-11-29T11:56:14.000Z');
  assert.match(staleNotice(issue, new Date('2026-12-29T11:56:14Z'), unassignedSince(issue, timeline)), /30 days/);
});

test('fifteen-day boundaries use elapsed time and the actual claim anchor', () => {
  const {issue, timeline} = evidence.i2c;
  const activity = claimActivity(issue, timeline, issue.assignees[0]);
  const before = new Date('2026-11-23T14:52:27Z');
  const due = new Date('2026-11-23T14:52:28Z');
  assert.equal(reminderDue(issue, timeline, issue.assignees[0], activity, before, 'mfcp-progress[bot]'), false);
  assert.equal(reminderDue(issue, timeline, issue.assignees[0], activity, due, 'mfcp-progress[bot]'), true);
  const receipt = {lastPatrolAt: activity.assignment.created_at};
  assert.equal(patrolDue(receipt, before), false);
  assert.equal(patrolDue(receipt, due), true);
  assert.throws(() => patrolDue(receipt, new Date(issue.created_at)), /future/);
});

test('patrol reminder and release comments use English text and preserve tracking markers', () => {
  const {issue, timeline} = evidence.i2c;
  const assignee = issue.assignees[0];
  const activity = claimActivity(issue, timeline, assignee);
  const reminder = reminderNotice(issue, assignee, activity.assignment);
  assert.ok(reminder.startsWith(`${reminderMarker(issue, assignee, activity.assignment)}\n@${assignee.login}, `));
  assert.match(reminder, /every 15 days/);
  assert.match(reminder, /30 days/);
  assert.doesNotMatch(reminder, /[\u4e00-\u9fff]/);

  const releasedAll = releaseNotice(issue, [assignee], true, new Date('2026-12-03T02:00:00Z'));
  assert.ok(releasedAll.startsWith(`<!-- mfcp-task-released:${issue.number}:2026-12-03T02:00:00.000Z -->\n@${assignee.login}: `));
  assert.match(releasedAll, /open for claiming again/);
  assert.doesNotMatch(releasedAll, /[\u4e00-\u9fff]/);

  const releasedPartial = releaseNotice(issue, [assignee], false, new Date('2026-12-03T02:00:00Z'));
  assert.match(releasedPartial, /Other assignments on this task remain active/);
});
