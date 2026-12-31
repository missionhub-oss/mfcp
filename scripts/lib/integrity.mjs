// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT
import { validatePullRequest, validatePullRequestJson } from '../membership.mjs';
import { verifyReview } from './progression.mjs';
import {validatePullRequestCommits} from './commit-policy.mjs';

export async function verifyIntegrity(client, number) {
  await validatePullRequestCommits(client, number);
  const pr = await client.request(`${client.root}/pulls/${number}`);
  if (process.env.MFCP_APP_SLUG && pr.user.login === `${process.env.MFCP_APP_SLUG}[bot]`) {
    await verifyReview(client, pr);
  } else {
    const files = await client.list(`${client.root}/pulls/${number}/files`);
    if (files.length !== pr.changed_files) throw new Error('Incomplete PR file list.');
    for (const file of files) {
      if (/^programs\/\d{4}\/rules\/v\d+\.json$/.test(file.filename) && file.status !== 'added' ||
          /^programs\/\d{4}\/rules\/v\d+\.json$/.test(file.previous_filename ?? '')) {
        throw new Error('Published rule versions are immutable; add a new version.');
      }
    }
    await validatePullRequestJson(client, number);
    await validatePullRequest(client, number);
  }
  return {status: 'verified', pr: number};
}
