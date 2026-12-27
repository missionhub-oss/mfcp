// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {createClient, REPOSITORY_ID} from './lib/github.mjs';
import {isTaskIssue} from './lib/issue-types.mjs';
import {isTrustedBotComment} from './lib/bot-identity.mjs';
import {isBotCommand, parseCommand} from './lib/commands.mjs';
import {readIssueMentors} from './lib/progression.mjs';
import {readProfileSnapshot} from './lib/profile-snapshot.mjs';
import {REVIEW_LABEL as label} from '../shared/task-issue.mjs';

const pending = '<!-- mfcp-review:pending -->';
const resolved = '<!-- mfcp-review:resolved -->';
const mentorActions = new Set(['assigned', 'unassigned', 'labeled', 'unlabeled']);

function isMentorActionCommand(comment, mentors, slug) {
  if (!mentors.some(m => m.id === comment.user?.id) || !isBotCommand(comment.body, slug)) return false;
  try {
    // Keep pending review intact when adding or refreshing mentor metadata.
    return parseCommand(comment.body, slug)?.action !== 'configure';
  } catch {
    return false;
  }
}

export function reviewRequest(comments, mentors, registered, slug, triggerId) {
  const latest = comments.findLast(c => c.user.type === 'User' && registered.has(c.user.id) &&
    c.body?.trim() && (!isBotCommand(c.body, slug) || isMentorActionCommand(c, mentors, slug)));
  if (!latest || latest.id < triggerId) return;
  if (mentors.some(m => m.id === latest.user.id)) return null;
  const mentions = mentors.map(m => '@' + m.login).join(' ');
  return `${pending}\n${mentions} 请评审 \`${latest.user.login}\` 的[最新评论](${latest.html_url})。\n\n` +
    `Please review the [latest comment](${latest.html_url}).`;
}

export function reviewActionResolves(event, comments, mentors, registered, slug) {
  if (!mentorActions.has(event.action)) return false;
  if (event.sender?.type !== 'User' || !mentors.some(m => m.id === event.sender.id)) return false;
  if (event.action === 'labeled' && event.label?.name === label) return false;
  const actionTime = Date.parse(event.issue?.updated_at ?? '');
  if (Number.isFinite(actionTime)) {
    const newerParticipantComment = comments.some(c =>
      c.user?.type === 'User' &&
      registered.has(c.user.id) &&
      !mentors.some(m => m.id === c.user.id) &&
      !isBotCommand(c.body, slug) &&
      Boolean(c.body?.trim()) &&
      Date.parse(c.created_at ?? '') > actionTime,
    );
    if (newerParticipantComment) return false;
  }
  return true;
}

async function syncReview(client, event) {
  if (event.repository.id !== REPOSITORY_ID || event.issue.pull_request) return;
  const path = `${client.root}/issues/${event.issue.number}`;
  const issue = await client.request(path);
  if (!isTaskIssue(issue)) return;
  const marked = issue.labels.some(item => item.name === label);
  let body = null;
  let comments;
  if (issue.state === 'open') {
    const slug = process.env.MFCP_APP_SLUG;
    if (event.comment) {
      if (event.comment.user?.type !== 'User' || !event.comment.body?.trim()) return;
      const {profiles, ref} = readProfileSnapshot();
      const registered = new Set(profiles.map(p => p.profile.github_id));
      if (!registered.has(event.comment.user.id)) return;
      const configurations = await readIssueMentors(client, issue, profiles, ref, slug, {required: false});
      if (!configurations.length) return;
      const mentors = configurations.map(c => c.mentor);
      if (isBotCommand(event.comment.body, slug) && !isMentorActionCommand(event.comment, mentors, slug)) return;
      comments = await client.list(path + '/comments');
      body = reviewRequest(comments, mentors, registered, slug, event.comment.id);
      if (body === undefined) return;
    } else if (mentorActions.has(event.action)) {
      if (event.sender?.type !== 'User') return;
      if (event.action === 'labeled' && event.label?.name === label) return;
      if (!marked && !(event.action === 'unlabeled' && event.label?.name === label)) return;
      const {profiles, ref} = readProfileSnapshot();
      const registered = new Set(profiles.map(p => p.profile.github_id));
      const configurations = await readIssueMentors(client, issue, profiles, ref, slug, {required: false});
      if (!configurations.length) return;
      const mentors = configurations.map(c => c.mentor);
      if (!mentors.some(m => m.id === event.sender.id)) return;
      comments = await client.list(path + '/comments');
      if (!reviewActionResolves(event, comments, mentors, registered, slug)) return;
    } else {
      return;
    }
  }
  comments ??= await client.list(path + '/comments');
  const previous = comments.findLast(c => isTrustedBotComment(c) && c.body?.startsWith(pending));
  if (body) {
    if (!previous) await client.request(path + '/comments', 'POST', {body});
    else if (previous.body !== body) await client.request(`${client.root}/issues/comments/${previous.id}`, 'PATCH', {body});
    if (!marked) await client.request(path + '/labels', 'POST', {labels: [label]});
  } else {
    if (previous) await client.request(`${client.root}/issues/comments/${previous.id}`, 'PATCH', {
      body: `${resolved}\n本轮评审提醒已结束。 / Review request closed.`,
    });
    if (marked) await client.request(path + '/labels/' + encodeURIComponent(label), 'DELETE');
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const event = JSON.parse(await readFile(process.env.GITHUB_EVENT_PATH, 'utf8'));
  await syncReview(createClient(process.env.GITHUB_TOKEN, process.env.GITHUB_REPOSITORY), event);
}
