// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {
  claimActivity, cleanupReminderComments, isCleanupTargetComment, linkedPullRequests, meetingReminderMarker,
  openPrerequisiteBlockers, patrolDue, pruneReminderHistory, releaseDue, releaseNotice, reminderDue,
  reminderKey, reminderMarker, reminderNotice, resolveMode, staleNotice, unassignedSince,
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

test('biweekly Tuesday reminders tolerate cron jitter and Saturday releases after two missed check-ins', () => {
  const {issue, timeline} = evidence.i2c;
  const assignee = issue.assignees[0];
  const baseTimeline = timeline.filter(event => event.event === 'assigned');
  const activity = claimActivity(issue, baseTimeline, assignee);
  const before = new Date('2026-11-22T14:52:27Z');
  const due = new Date('2026-11-22T14:52:28Z');
  assert.equal(reminderDue(issue, baseTimeline, assignee, activity, before, 'mfcp-progress[bot]'), false);
  assert.equal(reminderDue(issue, baseTimeline, assignee, activity, due, 'mfcp-progress[bot]'), true);

  // Patrol receipt deduplicates to every two weeks so off-week Tuesdays are skipped while delayed biweekly runs still fire.
  const tuesdayLate = {lastPatrolAt: '2026-11-24T06:00:00Z'};
  assert.equal(patrolDue(tuesdayLate, new Date('2026-11-25T02:17:00Z')), false);
  assert.equal(patrolDue(tuesdayLate, new Date('2026-12-01T02:17:00Z')), false);
  assert.equal(patrolDue(tuesdayLate, new Date('2026-12-08T02:17:00Z')), true);
  assert.throws(() => patrolDue(tuesdayLate, new Date('2026-11-23T00:00:00Z')), /future/);

  // First reminder posted on Week 2 Tuesday (delayed 4 hours); Week 3 Tuesday is skipped and Week 4 Tuesday still reminds.
  const marker = reminderMarker(issue, assignee, activity.assignment);
  const oneReminder = [
    ...baseTimeline,
    {id: 1, event: 'commented', created_at: '2026-11-24T06:17:00Z', user: {login: 'mfcp-progress[bot]', type: 'Bot'}, body: marker},
  ];
  assert.equal(releaseDue(issue, oneReminder, assignee, activity, activity.lastActivity, new Date('2026-11-28T02:17:00Z'), 'mfcp-progress[bot]'), false);
  assert.equal(reminderDue(issue, oneReminder, assignee, activity, new Date('2026-12-01T02:17:00Z'), 'mfcp-progress[bot]'), false);
  assert.equal(reminderDue(issue, oneReminder, assignee, activity, new Date('2026-12-08T02:17:00Z'), 'mfcp-progress[bot]'), true);

  // After the second biweekly Tuesday reminder, Tuesday stops reminding and Saturday (4 days later) triggers release.
  const twoReminders = [
    ...oneReminder,
    {id: 2, event: 'commented', created_at: '2026-12-08T02:17:00Z', user: {login: 'mfcp-progress[bot]', type: 'Bot'}, body: marker},
  ];
  assert.equal(reminderDue(issue, twoReminders, assignee, activity, new Date('2026-12-22T02:17:00Z'), 'mfcp-progress[bot]'), false);
  assert.equal(releaseDue(issue, twoReminders, assignee, activity, activity.lastActivity, new Date('2026-12-10T02:17:00Z'), 'mfcp-progress[bot]'), false);
  assert.equal(releaseDue(issue, twoReminders, assignee, activity, activity.lastActivity, new Date('2026-12-12T02:17:00Z'), 'mfcp-progress[bot]'), true);

  // A follow-up comment after the second reminder resets the missed check-in count.
  assert.equal(releaseDue(issue, twoReminders, assignee, activity, '2026-12-10T10:00:00Z', new Date('2026-12-12T02:17:00Z'), 'mfcp-progress[bot]'), false);
  assert.equal(reminderDue(issue, twoReminders, assignee, {...activity, lastActivity: '2026-12-10T10:00:00Z'}, new Date('2026-12-22T02:17:00Z'), 'mfcp-progress[bot]'), false);

  assert.equal(resolveMode(['--mode', 'remind', '--write']), 'remind');
  assert.equal(resolveMode(['--mode=enforce']), 'enforce');
  assert.equal(resolveMode(['--cleanup-only']), 'cleanup');
  assert.throws(() => resolveMode(['--mode', 'unknown']), /Invalid mode/);
});

test('patrol reminder and release comments use bilingual Chinese-first text and preserve tracking markers', () => {
  const {issue, timeline} = evidence.i2c;
  const assignee = issue.assignees[0];
  const activity = claimActivity(issue, timeline, assignee);
  const reminder = reminderNotice(issue, assignee, activity.assignment);
  assert.ok(reminder.startsWith(`${reminderMarker(issue, assignee, activity.assignment)}\n@${assignee.login}，`));
  assert.match(reminder, /每两周周二巡检进展、每周六执行超期释放/);
  assert.match(reminder, /checks in every two weeks on Tuesdays and handles overdue releases on Saturdays/);
  assert.match(reminder, /2 consecutive biweekly check-ins/);
  assert.ok(reminder.indexOf('每两周周二巡检进展') < reminder.indexOf('checks in every two weeks on Tuesdays'));
  const zhAutoDelete = reminder.indexOf('每周六自动清除');
  const enAutoDelete = reminder.indexOf('automatically deleted on Saturday');
  assert.ok(zhAutoDelete > 0 && enAutoDelete > zhAutoDelete);

  const releasedAll = releaseNotice(issue, [assignee], true, new Date('2026-12-03T02:00:00Z'));
  assert.ok(releasedAll.startsWith(`<!-- mfcp-task-released:${issue.number}:2026-12-03T02:00:00.000Z -->\n@${assignee.login}：`));
  assert.match(releasedAll, /超过 2 次双周巡检/);
  assert.match(releasedAll, /more than 2 biweekly check-ins/);
  assert.match(releasedAll, /连续 30 天无人认领/);
  assert.match(releasedAll, /unassigned for 30 days/);
  assert.match(releasedAll, /open for claiming again/);
  assert.ok(releasedAll.indexOf('超过 2 次双周巡检') < releasedAll.indexOf('more than 2 biweekly check-ins'));

  const releasedPartial = releaseNotice(issue, [assignee], false, new Date('2026-12-03T02:00:00Z'));
  assert.match(releasedPartial, /其他负责人分配仍然有效/);
  assert.match(releasedPartial, /Other assignments on this task remain active/);
});

test('Saturday cleanup deletes both progress and meeting reminders while preserving missed check-in counts', async () => {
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
      created_at: '2026-11-17T02:17:00Z',
      user: {login: 'mfcp-progress[bot]', type: 'Bot'},
      body: `${marker}\nfirst check-in`,
    },
    {
      id: 502,
      created_at: '2026-11-24T02:17:00Z',
      user: {login: 'mfcp-progress[bot]', type: 'Bot'},
      body: `${marker}\nsecond check-in`,
    },
    {
      id: 503,
      created_at: '2026-11-26T06:37:00Z',
      user: {login: 'mfcp-progress[bot]', type: 'Bot'},
      body: `${meetingReminderMarker(issue.number, '2026-W48')}\nmeeting reminder`,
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
  assert.equal(isCleanupTargetComment(comments[0], 'mfcp-progress[bot]'), true);
  assert.equal(isCleanupTargetComment(comments[1], 'mfcp-progress[bot]'), true);
  assert.equal(isCleanupTargetComment(comments[2], 'mfcp-progress[bot]'), true);
  assert.equal(isCleanupTargetComment(comments[3], 'mfcp-progress[bot]'), false);
  assert.equal(isCleanupTargetComment(comments[4], 'mfcp-progress[bot]'), false);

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
  const summary = await cleanupReminderComments(client, {
    write: true,
    botLogin: 'mfcp-progress[bot]',
    state,
    delayMs: 500,
    wait: async ms => { waits.push(ms); },
  });
  assert.equal(summary.total, 3);
  assert.equal(summary.deleted, 3);
  assert.equal(summary.stateChanged, true);
  assert.deepEqual(waits, [500, 500]);
  assert.deepEqual(deleted, [
    'repos/missionhub-oss/mfcp/issues/comments/501',
    'repos/missionhub-oss/mfcp/issues/comments/502',
    'repos/missionhub-oss/mfcp/issues/comments/503',
  ]);
  assert.deepEqual(state.reminders[key], ['2026-11-17T02:17:00.000Z', '2026-11-24T02:17:00.000Z']);

  // Even with both reminder comments deleted before Saturday enforcement, persisted state triggers Saturday release.
  assert.equal(releaseDue(issue, baseTimeline, assignee, activity, activity.lastActivity, new Date('2026-11-26T02:17:00Z'), 'mfcp-progress[bot]', state.reminders), false);
  assert.equal(releaseDue(issue, baseTimeline, assignee, activity, activity.lastActivity, new Date('2026-11-28T02:17:00Z'), 'mfcp-progress[bot]', state.reminders), true);
  assert.equal(releaseDue(issue, baseTimeline, assignee, activity, '2026-11-26T10:00:00Z', new Date('2026-11-28T02:17:00Z'), 'mfcp-progress[bot]', state.reminders), false);

  assert.equal(pruneReminderHistory(state, new Set([999999])), true);
  assert.deepEqual(state.reminders, {});
});

test('openPrerequisiteBlockers exempts unassigned tasks waiting on incomplete prerequisites', async () => {
  const client = {
    root: 'repos/missionhub-oss/mfcp',
    async list(path) {
      if (path.endsWith('/issues/601/dependencies/blocked_by')) {
        return [{number: 600, state: 'open', state_reason: null}];
      }
      if (path.endsWith('/issues/602/dependencies/blocked_by')) {
        return [{number: 600, state: 'closed', state_reason: 'completed'}];
      }
      return [];
    },
  };
  const blocked = await openPrerequisiteBlockers(client, {number: 601});
  assert.equal(blocked.length, 1);
  assert.equal(blocked[0].number, 600);

  const unlocked = await openPrerequisiteBlockers(client, {number: 602});
  assert.equal(unlocked.length, 0);
});
