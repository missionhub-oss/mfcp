// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  REGISTRATION_REQUIRED_MARKER,
  hasRegistrationNotice,
  registrationRequiredComment,
} from '../scripts/membership.mjs';

test('registration-required reply guides human authors to register first', () => {
  const body = registrationRequiredComment({type: 'User', login: 'new-contributor'});
  assert.ok(body.startsWith(REGISTRATION_REQUIRED_MARKER));
  assert.ok(body.includes('@new-contributor'));
  assert.ok(body.includes('https://github.com/missionhub-oss/mfcp/blob/main/participants/README.md'));
  assert.ok(body.includes('https://github.com/missionhub-oss/mfcp/blob/main/CONTRIBUTING.md'));

  const botBody = registrationRequiredComment({type: 'Bot', login: 'external-bot[bot]'});
  assert.ok(botBody.startsWith(REGISTRATION_REQUIRED_MARKER));
  assert.ok(!botBody.includes('@external-bot'));
});

test('hasRegistrationNotice only matches bot comments carrying the marker', () => {
  const userComment = {
    user: {type: 'User', login: 'someone'},
    body: `${REGISTRATION_REQUIRED_MARKER}\nfake notice`,
  };
  const unrelatedBotComment = {
    user: {type: 'Bot', login: 'mfcp-bot[bot]'},
    body: 'regular feedback',
  };
  const botNotice = {
    user: {type: 'Bot', login: 'mfcp-bot[bot]'},
    body: registrationRequiredComment({type: 'User', login: 'someone'}),
  };

  assert.equal(hasRegistrationNotice([]), false);
  assert.equal(hasRegistrationNotice([userComment, unrelatedBotComment]), false);
  assert.equal(hasRegistrationNotice([userComment, botNotice]), true);
});
