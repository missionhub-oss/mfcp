// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir, mkdtemp, readFile, rm} from 'node:fs/promises';
import {join} from 'node:path';
import {notificationDelivered, notificationsFor, notificationStateSchema} from '../scripts/lib/notifications.mjs';
import {FEISHU_GROUP_URL, MEETINGS_URL, REGIONAL_QQ_GROUPS} from '../scripts/lib/community-links.mjs';
import {reusableCheck, validationFingerprint, prCheckStateSchema} from '../scripts/lib/pr-checks.mjs';
import {readProcessingState, saveProcessingState, isRateLimited, overlapSince} from '../scripts/lib/processing-state.mjs';
import {completedRegistrationPRs, reconciliationStateSchema, sourceKey, prepareReconciliationState,
  processReconciliationWork} from '../scripts/lib/reconciliation.mjs';
import {readProfileSnapshot} from '../scripts/lib/profile-snapshot.mjs';
import {isTrustedBotComment} from '../scripts/lib/bot-identity.mjs';

const evidence = JSON.parse(await readFile(new URL('./fixtures/incremental-evidence.json', import.meta.url), 'utf8'));
const profile = JSON.parse(await readFile(new URL('../participants/asymecat.json', import.meta.url), 'utf8'));

test('successful PR checks are reused only for their verified revision and update time', () => {
  const {pr, check, trusted_ref: ref} = evidence;
  const record = {fingerprint: validationFingerprint(pr, ref), updated_at: pr.updated_at,
    checks: {[check.name]: check.id}};
  assert.equal(reusableCheck(pr, ref, record, check), true);
  const {changed_files, ...listItem} = pr;
  assert.equal(reusableCheck(listItem, ref, record, check), false);
  assert.equal(reusableCheck(pr, ref, {...record, updated_at: pr.created_at}, check), false);
  assert.equal(reusableCheck(pr, pr.head.sha, record, check), false);
  assert.equal(reusableCheck(pr, ref, {...record, checks: {}}, check), false);
  assert.equal(reusableCheck(pr, ref, undefined, check), false);
  const withoutCheck = {...check, head_sha: pr.base.sha};
  assert.equal(reusableCheck(pr, ref, record, withoutCheck), false);
});

test('confirmed notification receipts survive new profile scans and leave pending messages eligible', async () => {
  const state = notificationStateSchema.parse({});
  const messages = notificationsFor(profile);
  const message = messages.find(message => message.kind === 'completion' && message.issue === 154);
  const promotion = messages.find(item => item.kind === 'promotion');
  for (const notice of [message, promotion]) {
    assert.ok(notice.body.includes(MEETINGS_URL));
    assert.ok(notice.body.includes(`[MFCP 飞书总群](${FEISHU_GROUP_URL})`));
    assert.ok(notice.body.includes(`[MFCP Feishu Main Group](${FEISHU_GROUP_URL})`));
    for (const group of REGIONAL_QQ_GROUPS) {
      assert.ok(notice.body.includes(`[${group.zh}](${group.url})`));
      assert.ok(notice.body.includes(`[${group.en}](${group.url})`));
    }
    assert.ok(!notice.body.includes('https://missionhub-oss.github.io/website/#join'));
  }
  assert.ok(isTrustedBotComment(evidence.notification, 5410846, 345823948));
  assert.ok(evidence.notification.body.includes(`<!-- mfcp-notification:${message.key} -->`));
  assert.equal(notificationDelivered(message, state), false);
  state.delivered[message.key] = {issue: message.issue, url: evidence.notification.html_url,
    verified_at: evidence.notification.created_at};
  await mkdir('.mfcp-runtime', {recursive: true});
  const directory = await mkdtemp('.mfcp-runtime/notification-receipts-');
  try {
    const path = join(directory, 'state.json');
    await saveProcessingState(path, state, notificationStateSchema);
    const restored = await readProcessingState(path, notificationStateSchema);
    assert.equal(notificationDelivered(message, restored), true);
    for (const pending of messages.filter(item => item.key !== message.key)) {
      assert.equal(notificationDelivered(pending, restored), false);
    }
    assert.deepEqual(await readProcessingState(join(directory, 'missing.json'), notificationStateSchema), notificationStateSchema.parse({}));
  } finally {await rm(directory, {recursive: true, force: true});}
});

test('update cursors overlap while unfinished sources remain explicit retry entries', async () => {
  const source = profile.contributions.find(task => task.issue === 154).settlements[0].proof.source;
  const state = reconciliationStateSchema.parse({since: evidence.notification.created_at,
    pending: {[sourceKey(source)]: {source, fingerprint: evidence.notification.html_url}}});
  assert.equal(Date.parse(state.since) - Date.parse(overlapSince(state.since)), 60_000);
  assert.deepEqual(state.pending[sourceKey(source)].source, source);
  prepareReconciliationState(state, evidence.trusted_ref);
  state.completed[sourceKey(source)] = evidence.notification.html_url;
  prepareReconciliationState(state, evidence.pr.head.sha);
  assert.equal(state.since, null);
  assert.equal(state.revalidate, true);
  assert.deepEqual(state.completed, {});
  assert.deepEqual(state.pending[sourceKey(source)].source, source);
  assert.equal(overlapSince(null), null);
  const snapshot = readProfileSnapshot();
  const registered = completedRegistrationPRs(snapshot.profiles);
  for (const {profile} of snapshot.profiles) {
    for (const promotion of profile.promotions.filter(p => p.proof.source.kind === 'registration')) {
      assert.ok(registered.has(promotion.proof.source.pr));
    }
  }
  assert.equal(isRateLimited(evidence.rate_limit), true);
  assert.equal(isRateLimited({cause: evidence.rate_limit}), true);
  assert.equal(isRateLimited(null), false);
  assert.deepEqual(prCheckStateSchema.parse({}).prs, {});
});

test('terminal command failures are recorded while retryable sources remain pending', async () => {
  const command = {kind: 'comment', issue: 210, comment: 6967288844};
  const registration = {kind: 'registration', pr: 264};
  const work = [{source: command, fingerprint: 'command-digest'}, {source: registration, fingerprint: 'merge-digest'}];
  const state = reconciliationStateSchema.parse({pending: Object.fromEntries(work.map(item => [sourceKey(item.source), item]))});
  const failures = new Map([[sourceKey(command), new Error('Post a new settlement command after the latest reopen event.')],
    [sourceKey(registration), new Error('Registration evidence is unavailable.')]]);
  const reports = await processReconciliationWork({}, work, state, async (client, source) => {
    throw failures.get(sourceKey(source));
  }, {write: true});
  assert.deepEqual(reports.map(report => report.status), ['failed', 'pending']);
  assert.equal(state.completed[sourceKey(command)], 'command-digest');
  assert.equal(state.pending[sourceKey(command)], undefined);
  assert.equal(state.pending[sourceKey(registration)].fingerprint, 'merge-digest');
});
