// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT
import {pathToFileURL} from 'node:url';
import {setOutput} from '@actions/core';
import {marked} from 'marked';
import {z} from 'zod';
import {createClient, DEFAULT_REPOSITORY, apiUsage} from './lib/github.mjs';
import {readProcessingState, saveProcessingState} from './lib/processing-state.mjs';
import {parseCommand} from './lib/commands.mjs';

export const PATROL_DAYS = 7;
export const MAX_MISSED_CHECKINS = 2;
export const STALE_DAYS = 30;
export const STALE_MARKER = '<!-- mfcp-stale-task -->';
const DAY = 86_400_000;
const stateSchema = z.object({version: z.literal(1).default(1), lastPatrolAt: z.iso.datetime().optional()});
const timestamp = value => Number.isFinite(Date.parse(value)) ? Date.parse(value) : null;
const human = user => user && user.type !== 'Bot' && !user.login?.endsWith('[bot]');
const age = (since, now) => Math.floor((now.getTime() - Date.parse(since)) / DAY);
const newest = dates => new Date(Math.max(...dates.map(timestamp).filter(value => value !== null))).toISOString();

export function patrolDue(state, now = new Date()) {
  const last = timestamp(state.lastPatrolAt);
  if (last !== null && last > now.getTime()) throw new Error('Task patrol receipt is in the future.');
  return last === null || now.getTime() - last >= PATROL_DAYS * DAY;
}

export function unassignedSince(issue, timeline) {
  return newest([issue.created_at, ...timeline.filter(event => ['unassigned', 'reopened'].includes(event.event)).map(event => event.created_at)]);
}

export function claimActivity(issue, timeline, assignee) {
  const assignment = timeline.filter(event => event.event === 'assigned' && event.assignee?.id === assignee.id && timestamp(event.created_at) !== null).at(-1);
  if (!assignment) return null;
  const reports = timeline.filter(event => event.event === 'commented' && event.user?.id === assignee.id && human(event.user) &&
    String(event.body ?? '').trim() && timestamp(event.created_at) >= timestamp(assignment.created_at));
  return {assignment, lastActivity: newest([assignment.created_at, ...reports.flatMap(event => [event.created_at, event.updated_at])])};
}

export function reminderMarker(issue, assignee, assignment) {
  return `<!-- mfcp-task-reminder:${issue.number}:${assignee.id}:${assignment.id} -->`;
}

export function remindersSince(issue, timeline, assignee, assignment, since, botLogin) {
  const marker = reminderMarker(issue, assignee, assignment);
  const cutoff = timestamp(since);
  return timeline.filter(event => event.event === 'commented' && event.user?.login === botLogin &&
    String(event.body ?? '').includes(marker) && (cutoff === null || timestamp(event.created_at) >= cutoff));
}

export function reminderDue(issue, timeline, assignee, activity, now, botLogin) {
  const notices = remindersSince(issue, timeline, assignee, activity.assignment, activity.assignment.created_at, botLogin);
  return age(newest([activity.lastActivity, ...notices.map(event => event.created_at)]), now) >= PATROL_DAYS;
}

export function releaseDue(issue, timeline, assignee, activity, last, now, botLogin) {
  if (age(last, now) >= STALE_DAYS) return true;
  const unanswered = remindersSince(issue, timeline, assignee, activity.assignment, last, botLogin);
  return unanswered.length >= MAX_MISSED_CHECKINS && age(newest(unanswered.map(event => event.created_at)), now) >= PATROL_DAYS;
}

export function staleNotice(issue, now = new Date(), since = issue.created_at) {
  const sinceDate = new Date(since).toISOString().slice(0, 10);
  const days = age(since, now);
  return `${STALE_MARKER}\n` +
    `本任务自 ${sinceDate} 起已连续 ${days} 天无人认领，现按「Not planned」状态关闭。\n` +
    `This task has remained unassigned since ${sinceDate} for ${days} days, so it is being closed as Not planned.\n\n` +
    '如需重新打开本任务，请在此评论，或另行提出新任务。\n' +
    'Comment here if you would like it reopened, or propose a new task.';
}

export function reminderNotice(issue, assignee, assignment) {
  return `${reminderMarker(issue, assignee, assignment)}\n` +
    `@${assignee.login}，本任务目前进展如何？过程中是否遇到需要导师协助的阻碍？请在本 Issue 下同步已完成的工作、验证结果或上游补丁链接。\n` +
    `@${assignee.login}, how is this task progressing, and have you run into any blockers where a mentor can help? Please post an update in this issue with your completed work, verification results, or upstream patch links.\n\n` +
    `机器人每 ${PATROL_DAYS} 天巡检一次。若连续 ${MAX_MISSED_CHECKINS} 次巡检均未记录到负责人评论或可验证的上游进展，系统将释放当前分配并重新开放任务认领。\n` +
    `The bot checks in every ${PATROL_DAYS} days. If there is no assignee comment or verifiable upstream activity after ${MAX_MISSED_CHECKINS} consecutive check-ins, the assignment will be released and the task reopened for claiming.`;
}

export function releaseNotice(issue, inactive, allReleased, now = new Date()) {
  const mentions = inactive.map(user => `@${user.login}`).join(' ');
  const availabilityZh = allReleased
    ? `本任务已重新开放认领；若连续 ${STALE_DAYS} 天无人认领，将按「Not planned」状态关闭。`
    : '本任务上的其他负责人分配仍然有效。';
  const availabilityEn = allReleased
    ? `This task is open for claiming again; if it remains unassigned for ${STALE_DAYS} days, it will be closed as Not planned.`
    : 'Other assignments on this task remain active.';
  return `<!-- mfcp-task-released:${issue.number}:${now.toISOString()} -->\n` +
    `${mentions}：连续超过 ${MAX_MISSED_CHECKINS} 次每周巡检均未记录到负责人评论或可验证的上游进展，你的任务分配已释放。${availabilityZh}\n` +
    `${mentions}: no assignee comment or verifiable upstream progress update was recorded after more than ${MAX_MISSED_CHECKINS} weekly check-ins, so your assignment has been released. ${availabilityEn}\n\n` +
    '如希望继续推进，请在本 Issue 下同步当前进展与遇到的阻碍，以申请重新分配。\n' +
    'If you would like to continue, share your progress and any blockers in this issue to request reassignment.';
}

export function linkedPullRequests(issue, timeline) {
  const targets = new Set();
  const add = href => {
    let url;
    try {url = new URL(href);} catch {return;}
    if (url.protocol !== 'https:' || url.hostname !== 'github.com') return;
    const match = /^\/([\w.-]+)\/([\w.-]+)\/pull\/(\d+)\/?$/.exec(url.pathname);
    if (match) targets.add(`repos/${match[1]}/${match[2]}/pulls/${match[3]}`);
  };
  for (const event of timeline) if (event.event === 'cross-referenced' && event.source?.issue?.pull_request) add(event.source.issue.html_url);
  const texts = [issue.body, ...timeline.filter(event => event.event === 'commented' && human(event.user)).map(event => event.body)];
  for (const text of texts) marked.walkTokens(marked.lexer(text || ''), token => {if (token.type === 'link') add(token.href);});
  return [...targets];
}

async function upstreamActivity(client, paths, assignee, cache) {
  const dates = [];
  for (const path of paths) {
    if (!cache.has(path)) cache.set(path, client.request(path));
    const pr = await cache.get(path);
    if (pr.user?.id !== assignee.id) continue;
    const key = `${path}:activity`;
    if (!cache.has(key)) cache.set(key, (async () => {
      const commits = await client.list(`${path}/commits`);
      const comments = await client.list(path.replace('/pulls/', '/issues/') + '/comments');
      const inlineComments = await client.list(`${path}/comments`);
      const reviews = await client.list(`${path}/reviews`);
      return {commits, comments: [...comments, ...inlineComments], reviews};
    })());
    const {commits, comments, reviews} = await cache.get(key);
    dates.push(pr.created_at, pr.merged_at);
    for (const commit of commits) if (commit.author?.type !== 'Bot' && !commit.commit?.author?.name?.endsWith('[bot]')) dates.push(commit.commit?.author?.date, commit.commit?.committer?.date);
    for (const comment of comments) if (comment.user?.id === assignee.id && human(comment.user)) dates.push(comment.created_at, comment.updated_at);
    for (const review of reviews) if (human(review.user)) dates.push(review.submitted_at);
  }
  return dates.filter(value => timestamp(value) !== null);
}

async function currentTask(client, snapshot) {
  const issue = await client.request(`${client.root}/issues/${snapshot.number}`);
  if (issue.state !== 'open' || issue.type?.name !== 'Task' || issue.updated_at !== snapshot.updated_at ||
    JSON.stringify((issue.assignees ?? []).map(user => user.id).sort()) !== JSON.stringify((snapshot.assignees ?? []).map(user => user.id).sort())) {
    console.log(`Skipped #${snapshot.number}: task changed during inspection.`);
    return null;
  }
  return issue;
}

async function settlementInProgress(client, timeline, botLogin) {
  const reopened = Math.max(0, ...timeline.filter(event => event.event === 'reopened').map(event => timestamp(event.created_at) ?? 0));
  for (const event of timeline) {
    if (event.event !== 'commented' || !human(event.user) || timestamp(event.created_at) < reopened) continue;
    let command;
    try {command = parseCommand(event.body, process.env.MFCP_APP_SLUG || 'mfcp-progress');} catch {continue;}
    if (command?.action !== 'settle') continue;
    const reactions = await client.list(`${client.root}/issues/comments/${event.id}/reactions`);
    if (reactions.some(reaction => reaction.user?.type === 'Bot' && reaction.user.login === botLogin && ['eyes', '+1'].includes(reaction.content))) return true;
  }
  return false;
}

async function inspectTask(client, issue, now, write, botLogin, cache) {
  const timeline = await client.list(`${client.root}/issues/${issue.number}/timeline`);
  const assignees = issue.assignees ?? [];
  if (!assignees.length) {
    const since = unassignedSince(issue, timeline);
    if (age(since, now) < STALE_DAYS) return;
    if (write) {
      if (!await currentTask(client, issue)) return;
      const marker = `<!-- mfcp-task-expiry:${issue.number}:${since} -->`;
      if (!timeline.some(event => event.user?.login === botLogin && String(event.body ?? '').includes(marker))) {
        await client.request(`${client.root}/issues/${issue.number}/comments`, 'POST', {body: `${marker}\n${staleNotice(issue, now, since)}`});
      }
      await client.request(`${client.root}/issues/${issue.number}`, 'PATCH', {state: 'closed', state_reason: 'not_planned'});
    }
    console.log(`${write ? 'closed' : 'would close'} #${issue.number}: unassigned since ${since}.`);
    return;
  }
  const inactive = [];
  const reminders = [];
  for (const assignee of assignees) {
    const activity = claimActivity(issue, timeline, assignee);
    if (!activity) {console.log(`Skipped #${issue.number} @${assignee.login}: assignment history is unavailable.`); continue;}
    let last = activity.lastActivity;
    if (releaseDue(issue, timeline, assignee, activity, last, now, botLogin)) {
      last = newest([last, ...await upstreamActivity(client, linkedPullRequests(issue, timeline), assignee, cache)]);
    }
    if (releaseDue(issue, timeline, assignee, activity, last, now, botLogin)) inactive.push(assignee);
    else if (reminderDue(issue, timeline, assignee, {...activity, lastActivity: last}, now, botLogin)) reminders.push({assignee, activity});
  }
  if (inactive.length) {
    if (await settlementInProgress(client, timeline, botLogin)) {
      console.log(`Skipped #${issue.number}: settlement is being processed or task completion is pending.`);
      return;
    }
    if (write) {
      if (!await currentTask(client, issue)) return;
      await client.request(`${client.root}/issues/${issue.number}/assignees`, 'DELETE', {assignees: inactive.map(user => user.login)});
      await client.request(`${client.root}/issues/${issue.number}/comments`, 'POST', {body:
        releaseNotice(issue, inactive, inactive.length === assignees.length, now)});
    }
    console.log(`${write ? 'released' : 'would release'} #${issue.number}: ${inactive.map(user => user.login).join(', ')}.`);
    return;
  }
  if (reminders.length && write && !await currentTask(client, issue)) return;
  for (const {assignee, activity} of reminders) {
    if (write) await client.request(`${client.root}/issues/${issue.number}/comments`, 'POST', {body:
      reminderNotice(issue, assignee, activity.assignment)});
    console.log(`${write ? 'reminded' : 'would remind'} #${issue.number} @${assignee.login}.`);
  }
}

export async function main(argv = process.argv.slice(2), now = new Date()) {
  const write = argv.includes('--write');
  const statePath = process.env.MFCP_TASK_PATROL_STATE;
  const state = await readProcessingState(statePath, stateSchema);
  const due = argv.includes('--force') || patrolDue(state, now);
  if (argv.includes('--check-due')) {setOutput('due', String(due)); return 0;}
  if (!due) {console.log('Task patrol is not due; no GitHub API requests made.'); return 0;}
  const client = createClient(process.env.GITHUB_TOKEN, process.env.GITHUB_REPOSITORY || DEFAULT_REPOSITORY);
  const issues = await client.list(`${client.root}/issues?state=open&type=Task&sort=created&direction=asc`);
  const tasks = issues.filter(issue => !issue.pull_request && issue.type?.name === 'Task');
  const botLogin = `${process.env.MFCP_APP_SLUG || 'mfcp-progress'}[bot]`;
  const cache = new Map();
  let failures = 0;
  for (const issue of tasks) {
    if (!(issue.assignees ?? []).length && age(issue.created_at, now) < STALE_DAYS) continue;
    try {await inspectTask(client, issue, now, write, botLogin, cache);}
    catch (error) {failures++; console.error(`#${issue.number}: ${error.message}`);}
  }
  console.log(JSON.stringify({tasks: tasks.length, failures, api: apiUsage()}));
  if (failures) throw new Error(`Task patrol could not verify ${failures} task(s); receipt was not advanced.`);
  if (write) await saveProcessingState(statePath, {version: 1, lastPatrolAt: now.toISOString()}, stateSchema);
  return tasks.length;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
