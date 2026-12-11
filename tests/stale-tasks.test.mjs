// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {
  claimActivity, cleanupExpiredReminders, isExpiredReminderComment, linkedPullRequests, patrolDue,
  pruneReminderHistory, releaseDue, releaseNotice, reminderDue, reminderKey, reminderMarker,
  reminderNotice, staleNotice, unassignedSince,
} from '../scripts/stale-tasks.mjs';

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
  const zhAutoDelete = reminder.indexOf('24 小时后自动清除');
  const enAutoDelete = reminder.indexOf('automatically deleted 24 hours after posting');
  assert.ok(zhAutoDelete > 0 && enAutoDelete > zhAutoDelete);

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

test('expired progress reminders are deleted after 24 hours while preserving missed check-in counts', async () => {
  const {issue, timeline} = evidence.i2c;
  const assignee = issue.assignees[0];
  const baseTimeline = timeline.filter(event => event.event === 'assigned');
  const activity = claimActivity(issue, baseTimeline, assignee);
  const marker = reminderMarker(issue, assignee, activity.assignment);
  const key = reminderKey(issue.number, assignee.id, activity.assignment.id);

  const deleted = [];
  const waits = [];
  const comments = [
    {
      id: 501,
      created_at: '2026-11-15T15:00:00Z',
      user: {login: 'mfcp-progress[bot]', type: 'Bot'},
      body: `${marker}\nfirst check-in`,
    },
    {
      id: 502,
      created_at: '2026-11-22T15:00:00Z',
      user: {login: 'mfcp-progress[bot]', type: 'Bot'},
      body: `${marker}\nsecond check-in`,
    },
    {
      id: 503,
      created_at: '2026-11-23T14:59:59Z',
      user: {login: 'mfcp-progress[bot]', type: 'Bot'},
      body: `${marker}\nwithin 24h window`,
    },
    {
      id: 504,
      created_at: '2026-11-10T00:00:00Z',
      user: {login: 'mfcp-progress[bot]', type: 'Bot'},
      body: `<!-- mfcp-task-released:${issue.number}:2026-11-10T00:00:00Z -->\nrelease stays`,
    },
    {
      id: 505,
      created_at: '2026-11-10T00:00:00Z',
      user: {login: 'alice', type: 'User'},
      body: `${marker}\nhuman quote stays`,
    },
  ];
  const cleanupNow = new Date('2026-11-23T15:00:00Z');
  assert.equal(isExpiredReminderComment(comments[0], cleanupNow, 'mfcp-progress[bot]'), true);
  assert.equal(isExpiredReminderComment(comments[1], cleanupNow, 'mfcp-progress[bot]'), true);
  assert.equal(isExpiredReminderComment(comments[2], cleanupNow, 'mfcp-progress[bot]'), false);
  assert.equal(isExpiredReminderComment(comments[3], cleanupNow, 'mfcp-progress[bot]'), false);
  assert.equal(isExpiredReminderComment(comments[4], cleanupNow, 'mfcp-progress[bot]'), false);

  const client = {
    root: 'repos/missionhub-oss/mfcp',
    async list(path) {
      assert.equal(path, 'repos/missionhub-oss/mfcp/issues/comments');
      return comments;
    },
    async request(path, method) {
      assert.equal(method, 'DELETE');
      deleted.push(path);
      return null;
    },
  };

  const state = {version: 1, reminders: {}};
  const summary = await cleanupExpiredReminders(client, {
    write: true,
    now: cleanupNow,
    botLogin: 'mfcp-progress[bot]',
    state,
    delayMs: 500,
    wait: async ms => { waits.push(ms); },
  });
  assert.equal(summary.total, 2);
  assert.equal(summary.deleted, 2);
  assert.equal(summary.stateChanged, true);
  assert.deepEqual(waits, [500]);
  assert.deepEqual(deleted, [
    'repos/missionhub-oss/mfcp/issues/comments/501',
    'repos/missionhub-oss/mfcp/issues/comments/502',
  ]);
  assert.deepEqual(state.reminders[key], ['2026-11-15T15:00:00.000Z', '2026-11-22T15:00:00.000Z']);

  // Even with both reminder comments absent from the timeline, persisted state preserves release timing.
  assert.equal(releaseDue(issue, baseTimeline, assignee, activity, activity.lastActivity, new Date('2026-11-29T14:59:59Z'), 'mfcp-progress[bot]', state.reminders), false);
  assert.equal(releaseDue(issue, baseTimeline, assignee, activity, activity.lastActivity, new Date('2026-11-29T15:00:00Z'), 'mfcp-progress[bot]', state.reminders), true);
  assert.equal(releaseDue(issue, baseTimeline, assignee, activity, '2026-11-25T10:00:00Z', new Date('2026-11-29T15:00:00Z'), 'mfcp-progress[bot]', state.reminders), false);
  assert.equal(reminderDue(issue, baseTimeline, assignee, {...activity, lastActivity: '2026-11-25T10:00:00Z'}, new Date('2026-11-29T15:00:00Z'), 'mfcp-progress[bot]', state.reminders), false);

  assert.equal(pruneReminderHistory(state, new Set([999999])), true);
  assert.deepEqual(state.reminders, {});
});
