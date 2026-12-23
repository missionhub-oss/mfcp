// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {reviewRequest} from '../scripts/task-review.mjs';

// Relevant fields from the public conversation on missionhub-oss/mfcp#87.
const participant = {id: 35210535, login: '451846939', type: 'User'};
const mentors = JSON.parse(await readFile(new URL('./fixtures/mentor-commands.json', import.meta.url))).map(c => c.mentor);
const comment = (id, user, body) => ({id, user, body, html_url: `https://github.com/missionhub-oss/mfcp/issues/87#issuecomment-${id}`});
const request = comment(6469695209, participant, '### Participation request / 参与申请');
const reply = comment(6469927231, {id: 81150281, login: 'hongquan-prog', type: 'User'}, '> ### Participation request / 参与申请');
const progress = comment(6489647880, participant, '### Progress and upstream submission / 进展与上游提交');
const command = comment(7611083567, reply.user, '@mfcp-progress configure mentor @hongquan-prog');
const registered = new Set([participant.id, ...mentors.map(m => m.id)]);
const review = comments => reviewRequest(comments, mentors, registered, 'mfcp-bot', request.id);

test('review reminders follow the latest participant update and stop on a mentor reply', () => {
  assert.ok(review([request]).includes(request.html_url));
  assert.equal(review([request, reply]), null);
  const body = review([request, reply, progress, command]);
  for (const mentor of mentors) assert.ok(body.includes('@' + mentor.login));
  assert.ok(body.includes(progress.html_url));
  assert.ok(!body.includes(request.html_url));
  assert.equal(review([command]), undefined);
});
