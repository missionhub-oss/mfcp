// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {isParticipantRename} from '../scripts/lib/progression.mjs';
import {validatePullRequest} from '../scripts/membership.mjs';

const evidence = JSON.parse(await readFile(new URL('./fixtures/registration-rename-evidence.json', import.meta.url), 'utf8'));

test('a merged username rename needs no progression update', () => {
  const [file] = evidence.files;
  assert.equal(isParticipantRename(evidence.pr, evidence.files), true);
  assert.equal(isParticipantRename(evidence.pr, [{...file, status: 'added', previous_filename: undefined}]), false);
  assert.equal(isParticipantRename(evidence.pr, [{...file, status: 'modified'}]), false);
  assert.equal(isParticipantRename(evidence.pr, [{...file, previous_filename: 'docs/index.json'}]), false);
  assert.equal(isParticipantRename(evidence.pr, [{...file, filename: 'participants/other.json'}]), false);
  assert.equal(isParticipantRename({...evidence.pr, user: {...evidence.pr.user, login: 'other'}}, evidence.files), false);
  assert.equal(isParticipantRename(evidence.pr, [file, file]), false);
});

test('fork registration validation works without collaborator permission queries', async () => {
  const payload = Buffer.from(JSON.stringify({github_id: 162577283, github_login: 'musicandrap'})).toString('base64');
  const pr = {
    number: 612,
    changed_files: 1,
    author_association: 'FIRST_TIME_CONTRIBUTOR',
    user: {id: 162577283, login: 'musicandrap', type: 'User'},
    base: {ref: 'main', sha: 'base-sha'},
    head: {repo: {fork: true, full_name: 'musicandrap/mfcp'}},
  };
  const files = [{filename: 'participants/musicandrap.json', status: 'added', sha: 'blob-sha'}];
  const client = {
    root: 'repos/missionhub-oss/mfcp',
    request: async path => {
      assert.ok(!path.includes('/collaborators/'), `Unexpected collaborator query: ${path}`);
      if (path === 'repos/missionhub-oss/mfcp/pulls/612') return pr;
      if (path === 'repos/missionhub-oss/mfcp') return {default_branch: 'main', full_name: 'missionhub-oss/mfcp'};
      if (path === 'repos/missionhub-oss/mfcp/git/blobs/blob-sha') return {encoding: 'base64', size: 64, content: payload};
      if (path === 'users/musicandrap') return {id: 162577283, login: 'musicandrap', type: 'User'};
      throw new Error(`Unexpected request: ${path}`);
    },
    list: async path => {
      assert.equal(path, 'repos/missionhub-oss/mfcp/pulls/612/files');
      return files;
    },
  };
  const result = await validatePullRequest(client, 612);
  assert.match(result, /Registration identity verified/);
});
