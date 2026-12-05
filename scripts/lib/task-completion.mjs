// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT
import {activeSettlement, digest, equal} from './profile.mjs';
import {readProfiles} from './progression.mjs';
import {parseCommand, taskSettings} from './commands.mjs';

export function completionPatch(issue, profiles, source, events, comment) {
  if (issue.state !== 'open' || !profiles.length) return null;
  const recordedIds = profiles.map(p => p.github_id).sort((a, b) => a - b);
  for (const profile of profiles) {
    const task = profile.contributions.find(record => record.issue === issue.number);
    const settlement = task && activeSettlement(profile, task);
    if (!settlement || !equal(settlement.proof.source, source)) return null;
    if (comment.created_at !== comment.updated_at || settlement.proof.digest !== digest(comment.body)) {
      throw new Error('The settlement command changed after publication.');
    }
    if (events.some(event => event.event === 'reopened' && Date.parse(event.created_at) >= Date.parse(settlement.proof.at))) return null;
    const settings = taskSettings(issue, {at: settlement.proof.at, recordedYear: Number(task.policy.id.split('.')[0])});
    const recipients = settlement.participant_ids ?? [profile.github_id];
    if (!equal(settings.participant_ids, recipients) || settings.difficulty !== task.difficulty || settings.year !== Number(task.policy.id.split('.')[0])) {
      throw new Error('Task fields changed after settlement; inspect the issue before closing it.');
    }
    if (!equal(recordedIds, recipients)) return null;
  }
  return {state: 'closed', state_reason: 'completed'};
}

export async function completeSettledTask(client, source, slug) {
  if (source.kind !== 'comment') return null;
  const comment = await client.request(`${client.root}/issues/comments/${source.comment}`);
  if (parseCommand(comment.body, slug)?.action !== 'settle') return null;
  const issue = await client.request(`${client.root}/issues/${source.issue}`);
  if (issue.state !== 'open') return null;
  try {
    const records = await readProfiles(client, await client.head());
    const profiles = records.map(record => record.profile).filter(p => p.contributions.some(task =>
      task.issue === source.issue && equal(activeSettlement(p, task)?.proof.source, source)));
    if (!profiles.length) return null;
    const events = await client.list(`${client.root}/issues/${source.issue}/events`);
    const patch = completionPatch(issue, profiles, source, events, comment);
    if (!patch) return null;
    const updated = await client.request(`${client.root}/issues/${source.issue}`, 'PATCH', patch);
    if (updated.state !== 'closed' || updated.state_reason !== 'completed') throw new Error('GitHub did not confirm completion.');
    return {issue: issue.number, url: updated.html_url, status: 'completed'};
  } catch (error) {
    throw new Error(`Settlement is recorded; automatic closure is pending. ${error.message}`, {cause: error});
  }
}
