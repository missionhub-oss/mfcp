// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {reviewActionResolves, reviewRequest} from '../scripts/task-review.mjs';

// Relevant fields from the public conversation on missionhub-oss/mfcp#87.
const participant = {id: 35210535, login: '451846939', type: 'User'};
const outsider = {id: 99999999, login: 'other-maintainer', type: 'User'};
const botUser = {id: 345823948, login: 'mfcp-bot[bot]', type: 'Bot'};
const mentors = JSON.parse(await readFile(new URL('./fixtures/mentor-commands.json', import.meta.url))).map(c => c.mentor);
const mentor = {id: mentors[0].id, login: mentors[0].login, type: 'User'};
const comment = (id, user, body, created_at = '2026-12-25T09:07:02Z') => ({
  id, user, body, created_at, html_url: `https://github.com/missionhub-oss/mfcp/issues/87#issuecomment-${id}`,
});
const request = comment(6469695209, participant, '### Participation request / 参与申请', '2026-12-25T09:07:02Z');
const reply = comment(6469927231, {id: 81150281, login: 'hongquan-prog', type: 'User'}, '> ### Participation request / 参与申请', '2026-12-25T10:00:00Z');
const progress = comment(6489647880, participant, '### Progress and upstream submission / 进展与上游提交', '2026-12-26T08:00:00Z');
const command = comment(7611083567, reply.user, '@mfcp-progress configure mentor @hongquan-prog', '2026-12-26T09:00:00Z');
const registered = new Set([participant.id, ...mentors.map(m => m.id)]);
const review = (comments, triggerId = request.id) => reviewRequest(comments, mentors, registered, 'mfcp-bot', triggerId);

test('review reminders follow the latest participant update and stop on a mentor reply', () => {
  assert.ok(review([request]).includes(request.html_url));
  assert.equal(review([request, reply]), null);
  const body = review([request, reply, progress, command]);
  for (const m of mentors) assert.ok(body.includes('@' + m.login));
  assert.ok(body.includes(progress.html_url));
  assert.ok(!body.includes(request.html_url));
  assert.equal(review([command]), undefined);
});

test('mentor action commands resolve pending review while configure and participant commands do not', () => {
  const assignCmd = comment(7611083600, mentor, '@mfcp-bot assigne @451846939', '2026-12-26T10:00:00Z');
  const settleCmd = comment(7611083601, mentor, '@mfcp-bot settle', '2026-12-26T10:05:00Z');
  const invalidCmd = comment(7611083602, mentor, '@mfcp-bot unknown-action', '2026-12-26T10:10:00Z');
  const participantCmd = comment(7611083603, participant, '@mfcp-bot assigne @451846939', '2026-12-26T10:15:00Z');

  assert.equal(review([request, assignCmd], assignCmd.id), null);
  assert.equal(review([request, settleCmd], settleCmd.id), null);
  assert.equal(review([request, invalidCmd], invalidCmd.id), undefined);
  assert.equal(review([request, participantCmd], participantCmd.id), undefined);
  assert.ok(review([request, invalidCmd], request.id).includes(request.html_url));
});

test('mentor assignee and label updates resolve pending review without false triggers', () => {
  const issueEvent = (action, overrides = {}) => ({
    action,
    sender: mentor,
    issue: {updated_at: '2026-12-27T04:00:43Z'},
    ...overrides,
  });

  // Mentor actions on assignee and business labels resolve the pending review.
  assert.equal(reviewActionResolves(issueEvent('assigned'), [request], mentors, registered, 'mfcp-bot'), true);
  assert.equal(reviewActionResolves(issueEvent('unassigned'), [request], mentors, registered, 'mfcp-bot'), true);
  assert.equal(reviewActionResolves(issueEvent('labeled', {label: {name: 'difficulty/level2'}}), [request], mentors, registered, 'mfcp-bot'), true);
  assert.equal(reviewActionResolves(issueEvent('unlabeled', {label: {name: 'difficulty/level1'}}), [request], mentors, registered, 'mfcp-bot'), true);
  assert.equal(reviewActionResolves(issueEvent('unlabeled', {label: {name: 'status/needs-review'}}), [request], mentors, registered, 'mfcp-bot'), true);

  // Adding status/needs-review manually, non-mentor/bot actors, and body/title edits must not clear it.
  assert.equal(reviewActionResolves(issueEvent('labeled', {label: {name: 'status/needs-review'}}), [request], mentors, registered, 'mfcp-bot'), false);
  assert.equal(reviewActionResolves(issueEvent('assigned', {sender: outsider}), [request], mentors, registered, 'mfcp-bot'), false);
  assert.equal(reviewActionResolves(issueEvent('assigned', {sender: botUser}), [request], mentors, registered, 'mfcp-bot'), false);
  assert.equal(reviewActionResolves(issueEvent('edited'), [request], mentors, registered, 'mfcp-bot'), false);
  assert.equal(reviewActionResolves(issueEvent('typed'), [request], mentors, registered, 'mfcp-bot'), false);

  // A newer participant comment posted after the mentor action keeps the review pending.
  const newerComment = comment(7611083700, participant, '还有个问题请教', '2026-12-27T04:01:00Z');
  assert.equal(reviewActionResolves(issueEvent('assigned'), [request, newerComment], mentors, registered, 'mfcp-bot'), false);
});
