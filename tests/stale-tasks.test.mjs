// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {claimActivity, linkedPullRequests, patrolDue, releaseDue, releaseNotice, reminderDue, reminderMarker,
  reminderNotice, staleNotice, unassignedSince} from '../scripts/stale-tasks.mjs';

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

test('weekly boundaries use elapsed time and release after more than two missed check-ins', () => {
  const {issue, timeline} = evidence.i2c;
  const assignee = issue.assignees[0];
  const baseTimeline = timeline.filter(event => event.event === 'assigned');
  const activity = claimActivity(issue, baseTimeline, assignee);
  const before = new Date('2026-11-15T14:52:27Z');
  const due = new Date('2026-11-15T14:52:28Z');
  assert.equal(reminderDue(issue, baseTimeline, assignee, activity, before, 'mfcp-progress[bot]'), false);
  assert.equal(reminderDue(issue, baseTimeline, assignee, activity, due, 'mfcp-progress[bot]'), true);
  const receipt = {lastPatrolAt: activity.assignment.created_at};
  assert.equal(patrolDue(receipt, before), false);
  assert.equal(patrolDue(receipt, due), true);
  assert.throws(() => patrolDue(receipt, new Date(issue.created_at)), /future/);

  const marker = reminderMarker(issue, assignee, activity.assignment);
  const oneReminder = [
    ...baseTimeline,
    {id: 1, event: 'commented', created_at: '2026-11-15T15:00:00Z', user: {login: 'mfcp-progress[bot]', type: 'Bot'}, body: marker},
  ];
  assert.equal(releaseDue(issue, oneReminder, assignee, activity, activity.lastActivity, new Date('2026-11-22T15:00:00Z'), 'mfcp-progress[bot]'), false);
  assert.equal(reminderDue(issue, oneReminder, assignee, activity, new Date('2026-11-22T15:00:00Z'), 'mfcp-progress[bot]'), true);

  const twoReminders = [
    ...oneReminder,
    {id: 2, event: 'commented', created_at: '2026-11-22T15:00:00Z', user: {login: 'mfcp-progress[bot]', type: 'Bot'}, body: marker},
  ];
  assert.equal(releaseDue(issue, twoReminders, assignee, activity, activity.lastActivity, new Date('2026-11-29T14:59:59Z'), 'mfcp-progress[bot]'), false);
  assert.equal(releaseDue(issue, twoReminders, assignee, activity, activity.lastActivity, new Date('2026-11-29T15:00:00Z'), 'mfcp-progress[bot]'), true);

  // A follow-up comment after the second reminder resets the missed check-in count.
  assert.equal(releaseDue(issue, twoReminders, assignee, activity, '2026-11-25T10:00:00Z', new Date('2026-11-29T15:00:00Z'), 'mfcp-progress[bot]'), false);
  assert.equal(reminderDue(issue, twoReminders, assignee, {...activity, lastActivity: '2026-11-25T10:00:00Z'}, new Date('2026-11-29T15:00:00Z'), 'mfcp-progress[bot]'), false);
});

test('patrol reminder and release comments use bilingual Chinese-first text and preserve tracking markers', () => {
  const {issue, timeline} = evidence.i2c;
  const assignee = issue.assignees[0];
  const activity = claimActivity(issue, timeline, assignee);
  const reminder = reminderNotice(issue, assignee, activity.assignment);
  assert.ok(reminder.startsWith(`${reminderMarker(issue, assignee, activity.assignment)}\n@${assignee.login}，`));
  assert.match(reminder, /每 7 天巡检一次/);
  assert.match(reminder, /every 7 days/);
  assert.match(reminder, /2 consecutive check-ins/);
  assert.ok(reminder.indexOf('每 7 天巡检一次') < reminder.indexOf('every 7 days'));

  const releasedAll = releaseNotice(issue, [assignee], true, new Date('2026-12-03T02:00:00Z'));
  assert.ok(releasedAll.startsWith(`<!-- mfcp-task-released:${issue.number}:2026-12-03T02:00:00.000Z -->\n@${assignee.login}：`));
  assert.match(releasedAll, /超过 2 次每周巡检/);
  assert.match(releasedAll, /more than 2 weekly check-ins/);
  assert.match(releasedAll, /open for claiming again/);
  assert.ok(releasedAll.indexOf('超过 2 次每周巡检') < releasedAll.indexOf('more than 2 weekly check-ins'));

  const releasedPartial = releaseNotice(issue, [assignee], false, new Date('2026-12-03T02:00:00Z'));
  assert.match(releasedPartial, /其他负责人分配仍然有效/);
  assert.match(releasedPartial, /Other assignments on this task remain active/);
});
