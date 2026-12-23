// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {createClient, REPOSITORY_ID} from './lib/github.mjs';
import {isTaskIssue} from './lib/issue-types.mjs';
import {isTrustedBotComment} from './lib/bot-identity.mjs';
import {isBotCommand} from './lib/commands.mjs';
import {readIssueMentors} from './lib/progression.mjs';
import {readProfileSnapshot} from './lib/profile-snapshot.mjs';
import {REVIEW_LABEL as label} from '../shared/task-issue.mjs';

const pending = '<!-- mfcp-review:pending -->';
const resolved = '<!-- mfcp-review:resolved -->';

export function reviewRequest(comments, mentors, registered, slug, triggerId) {
  const latest = comments.findLast(c => c.user.type === 'User' && registered.has(c.user.id) &&
    !isBotCommand(c.body, slug) && c.body.trim());
  if (!latest || latest.id < triggerId) return;
  if (mentors.some(m => m.id === latest.user.id)) return null;
  const mentions = mentors.map(m => '@' + m.login).join(' ');
  return `${pending}\n${mentions} 请评审 \`${latest.user.login}\` 的[最新评论](${latest.html_url})。\n\n` +
    `Please review the [latest comment](${latest.html_url}).`;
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
    if (event.comment?.user.type !== 'User' || isBotCommand(event.comment.body, slug)) return;
    const {profiles, ref} = readProfileSnapshot();
    const registered = new Set(profiles.map(p => p.profile.github_id));
    if (!registered.has(event.comment.user.id)) return;
    const configurations = await readIssueMentors(client, issue, profiles, ref, slug, {required: false});
    if (!configurations.length) return;
    comments = await client.list(path + '/comments');
    body = reviewRequest(comments, configurations.map(c => c.mentor), registered, slug, event.comment.id);
    if (body === undefined) return;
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
