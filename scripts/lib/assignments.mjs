// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT
import {isTaskIssue} from './issue-types.mjs';

export function validateAssignment(issue, participant, profiles, comments) {
  if (!isTaskIssue(issue)) throw new Error('Set the native issue type to Task before assigning a contributor.');
  if (participant.type !== 'User' || !profiles.some(record => record.profile.github_id === participant.id &&
      record.profile.github_login.toLowerCase() === participant.login.toLowerCase())) throw new Error('The assignee must have a matching registration.');
  if (issue.user.id !== participant.id && !comments.some(comment => comment.user.type === 'User' && comment.user.id === participant.id)) {
    throw new Error('The assignee must be the issue author or have commented on this issue.');
  }
  const recorded = profiles.filter(record => record.profile.contributions.some(task => task.issue === issue.number && task.settlements.length));
  if (recorded.length && !recorded.some(record => record.profile.github_id === participant.id)) throw new Error('Recorded task ownership cannot be reassigned.');
}

export function assignmentSuperseded(events, at, id) {
  return events.some(event => ['assigned', 'unassigned'].includes(event.event) && event.assignee?.id === id && Date.parse(event.created_at) >= Date.parse(at));
}

export async function planAssignment(client, issue, profiles, logins, proof) {
  if (issue.state !== 'open') return null;
  const comments = await client.list(`${client.root}/issues/${issue.number}/comments`);
  const events = await client.list(`${client.root}/issues/${issue.number}/events`);
  const assignees = [];
  for (const login of logins) {
    const user = await client.request(`users/${encodeURIComponent(login)}`);
    if (assignmentSuperseded(events, proof.at, user.id) || issue.assignees.some(current => current.id === user.id)) continue;
    validateAssignment(issue, user, profiles, comments);
    assignees.push({id: user.id, login: user.login});
  }
  if (!assignees.length) return null;
  if (issue.assignees.length + assignees.length > 10) throw new Error('GitHub supports up to ten assignees per issue.');
  return {mode: 'native', action: 'assign', issue: issue.number, assignees, source: proof.source};
}
