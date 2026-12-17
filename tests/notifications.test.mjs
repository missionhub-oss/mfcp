// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { notificationDelivered, notificationsFor } from '../scripts/lib/notifications.mjs';

test('policy promotion targets the latest task settled on or before promotion time', () => {
  const profile = JSON.parse(fs.readFileSync('participants/yydawx.json', 'utf8'));
  const messages = notificationsFor(profile);
  const policyPromo = messages.find(m => m.kind === 'promotion' && m.body.includes('L1 晋级到 L2'));
  assert.ok(policyPromo, 'expected L1 -> L2 policy promotion notification');
  assert.equal(policyPromo.issue, 163);
});

test('notificationDelivered deduplicates promotion notices across issues by key', () => {
  const key = '20760429ca9d478a21053f341d2d9b671bbac74d2e40d79ef2bf5d9c5dd0c093';
  const state = {
    version: 1,
    delivered: {
      [key]: {
        issue: 163,
        url: 'https://github.com/missionhub-oss/mfcp/issues/163#issuecomment-7365620420',
        verified_at: '2026-12-03T02:34:38Z',
      },
    },
  };
  assert.equal(notificationDelivered({kind: 'promotion', issue: 248, key}, state), true);
  assert.equal(notificationDelivered({kind: 'completion', issue: 248, key}, state), false);
  assert.equal(notificationDelivered({kind: 'completion', issue: 163, key}, state), true);
});
