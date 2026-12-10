// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FEISHU_GROUP_URL,
  MEETINGS_URL,
  REGIONAL_QQ_GROUPS,
  beijingWeekKey,
  eligibleMeetingReminderTasks,
  formatMeetingReminder,
  meetingReminderMarker,
  runMeetingReminders,
} from '../scripts/meeting-reminders.mjs';

test('weekly meeting reminder selects only open assigned native Task issues', () => {
  const issues = [
    {number: 10, state: 'open', type: {name: 'Task'}, assignees: [{login: 'alice', type: 'User'}]},
    {number: 11, state: 'open', type: {name: 'Task'}, assignees: []},
    {number: 12, state: 'closed', type: {name: 'Task'}, assignees: [{login: 'bob', type: 'User'}]},
    {number: 13, state: 'open', type: {name: 'Bug'}, assignees: [{login: 'carol', type: 'User'}]},
    {number: 14, state: 'open', type: {name: 'Task'}, pull_request: {}, assignees: [{login: 'dave', type: 'User'}]},
    {number: 15, state: 'open', type: {name: 'Task'}, assignees: [{login: 'mfcp-progress[bot]', type: 'Bot'}]},
    {number: 16, state: 'open', type: {name: 'Task'}, assignees: [{login: 'alice', type: 'User'}, {login: 'bob', type: 'User'}]},
  ];
  assert.deepEqual(eligibleMeetingReminderTasks(issues).map(issue => issue.number), [10, 16]);
});

test('weekly meeting reminder formats bilingual message with Chinese first, English second, PS notes, and all assignees', () => {
  const weekKey = beijingWeekKey(new Date('2026-12-10T06:30:00Z'));
  assert.equal(weekKey, '2026-W50');
  const body = formatMeetingReminder(
    {number: 42},
    [{login: 'alice', type: 'User'}, {login: 'bob', type: 'User'}],
    weekKey,
  );
  assert.ok(body.startsWith(`${meetingReminderMarker(42, '2026-W50')}\n@alice @bob\n\n`));
  const zhIndex = body.indexOf('欢迎大家参加本周的 MFCP 线上技术讨论会');
  const enIndex = body.indexOf("Welcome to this week's MFCP online technical discussion!");
  const zhPsIndex = body.indexOf('PS：');
  const enPsIndex = body.indexOf('P.S.');
  assert.ok(zhIndex > 0 && enIndex > zhIndex && zhPsIndex > enIndex && enPsIndex > zhPsIndex);
  assert.ok(body.includes(MEETINGS_URL));
  assert.ok(body.includes(`[MFCP 飞书总群](${FEISHU_GROUP_URL})`));
  assert.ok(body.includes(`[MFCP Feishu Main Group](${FEISHU_GROUP_URL})`));
  for (const group of REGIONAL_QQ_GROUPS) {
    assert.ok(body.includes(`[${group.zh}](${group.url})`));
    assert.ok(body.includes(`[${group.en}](${group.url})`));
  }
  assert.ok(!body.includes('https://missionhub-oss.github.io/website/#join'));
  assert.equal(body.match(/@alice @bob/g)?.length, 1);
});

test('weekly meeting reminder paces comments across issues and skips already-reminded tasks', async () => {
  const now = new Date('2026-12-10T06:30:00Z');
  const weekKey = beijingWeekKey(now);
  const posted = [];
  const waits = [];
  const openTasks = [
    {number: 101, state: 'open', type: {name: 'Task'}, assignees: [{login: 'alice', type: 'User'}]},
    {number: 102, state: 'open', type: {name: 'Task'}, assignees: [{login: 'bob', type: 'User'}]},
    {number: 103, state: 'open', type: {name: 'Task'}, assignees: [{login: 'carol', type: 'User'}, {login: 'dave', type: 'User'}]},
  ];
  const client = {
    root: 'repos/missionhub-oss/mfcp',
    async list(path) {
      if (path.endsWith('/issues?state=open')) return openTasks;
      if (path.endsWith('/issues/102/comments')) {
        return [{user: {login: 'mfcp-progress[bot]'}, body: `${meetingReminderMarker(102, weekKey)}\nalready sent`}];
      }
      return [];
    },
    async request(path, method = 'GET', payload) {
      if (method === 'GET') {
        const number = Number(path.split('/').at(-1));
        return openTasks.find(issue => issue.number === number);
      }
      posted.push({path, body: payload.body});
      return {html_url: `https://github.com/missionhub-oss/mfcp/issues/${posted.length}#comment`};
    },
  };
  const summary = await runMeetingReminders(client, {
    write: true,
    now,
    botLogin: 'mfcp-progress[bot]',
    delayMs: 3500,
    wait: async ms => { waits.push(ms); },
  });
  assert.equal(summary.week, '2026-W50');
  assert.equal(summary.posted, 2);
  assert.deepEqual(waits, [3500]);
  assert.deepEqual(summary.results.map(item => [item.issue, item.status]), [
    [101, 'commented'],
    [102, 'already-reminded'],
    [103, 'commented'],
  ]);
  assert.match(posted[1].body, /@carol @dave/);
});
