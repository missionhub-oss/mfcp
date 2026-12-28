// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT
import {pathToFileURL} from 'node:url';
import {setTimeout as sleep} from 'node:timers/promises';
import {setOutput} from '@actions/core';
import {marked} from 'marked';
import {z} from 'zod';
import {createClient, DEFAULT_REPOSITORY, apiUsage} from './lib/github.mjs';
import {isRateLimited, readProcessingState, saveProcessingState} from './lib/processing-state.mjs';
import {parseCommand} from './lib/commands.mjs';

export const MEETING_REMINDER_MARKER_RE = /<!-- mfcp-meeting-reminder:\d+:\d{4}-W\d{2} -->/;

export function beijingWeekKey(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Shanghai',
  }).formatToParts(now);
  const year = Number(parts.find(p => p.type === 'year').value);
  const month = Number(parts.find(p => p.type === 'month').value);
  const day = Number(parts.find(p => p.type === 'day').value);
  const date = new Date(Date.UTC(year, month - 1, day));
  const weekday = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - weekday);
  const isoYear = date.getUTCFullYear();
  const yearStart = new Date(Date.UTC(isoYear, 0, 1));
  const week = Math.ceil((((date - yearStart) / 86_400_000) + 1) / 7);
  return `${isoYear}-W${String(week).padStart(2, '0')}`;
}

export function meetingReminderMarker(issueNumber, weekKey) {
  return `<!-- mfcp-meeting-reminder:${issueNumber}:${weekKey} -->`;
}

export function isMeetingReminderComment(comment, botLogin) {
  return comment?.user?.login === botLogin && MEETING_REMINDER_MARKER_RE.test(String(comment.body ?? ''));
}

export const PATROL_DAYS = 14;
export const REMINDER_MIN_GAP_DAYS = 12;
export const RELEASE_GRACE_DAYS = 3;
export const MAX_MISSED_CHECKINS = 2;
export const STALE_DAYS = 30;
export const INACTIVE_RELEASE_DAYS = 60;
export const DEFAULT_CLEANUP_DELAY_MS = 1000;
export const STALE_MARKER = '<!-- mfcp-stale-task -->';
export const TASK_REMINDER_MARKER_RE = /<!-- mfcp-task-reminder:(\d+):(\d+):([^>\s]+) -->/;
const DAY = 86_400_000;
const stateSchema = z.object({
  version: z.literal(1).default(1),
  lastPatrolAt: z.iso.datetime().optional(),
  reminders: z.record(z.string(), z.array(z.iso.datetime())).default({}),
});
const timestamp = value => Number.isFinite(Date.parse(value)) ? Date.parse(value) : null;
const human = user => user && user.type !== 'Bot' && !user.login?.endsWith('[bot]');
const age = (since, now) => Math.floor((now.getTime() - Date.parse(since)) / DAY);
const newest = dates => new Date(Math.max(...dates.map(timestamp).filter(value => value !== null))).toISOString();

export function patrolDue(state, now = new Date()) {
  const last = timestamp(state.lastPatrolAt);
  if (last !== null && last > now.getTime()) throw new Error('Task patrol receipt is in the future.');
  return last === null || (beijingWeekKey(new Date(last)) !== beijingWeekKey(now) && age(state.lastPatrolAt, now) >= REMINDER_MIN_GAP_DAYS);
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

export function reminderKey(issueNumber, assigneeId, assignmentId) {
  return `${issueNumber}:${assigneeId}:${assignmentId}`;
}

export function reminderMarker(issue, assignee, assignment) {
  return `<!-- mfcp-task-reminder:${reminderKey(issue.number, assignee.id, assignment.id)} -->`;
}

export function parseReminderMarker(body) {
  const match = TASK_REMINDER_MARKER_RE.exec(String(body ?? ''));
  if (!match) return null;
  return {
    key: `${match[1]}:${match[2]}:${match[3]}`,
    issueNumber: Number(match[1]),
    assigneeId: Number(match[2]),
    assignmentId: match[3],
  };
}

export function isCleanupTargetComment(comment, botLogin) {
  if (comment?.user?.login !== botLogin) return false;
  return Boolean(parseReminderMarker(comment.body)) || isMeetingReminderComment(comment, botLogin);
}

export function recordReminderTimestamp(state, key, createdAt) {
  const ms = timestamp(createdAt);
  if (ms === null) return false;
  const iso = new Date(ms).toISOString();
  state.reminders ??= {};
  const existing = state.reminders[key] ?? [];
  if (existing.some(value => timestamp(value) === ms)) return false;
  state.reminders[key] = [...existing, iso].sort((a, b) => timestamp(a) - timestamp(b));
  return true;
}

export function pruneReminderHistory(state, openIssueNumbers) {
  if (!state.reminders) return false;
  let removed = false;
  for (const key of Object.keys(state.reminders)) {
    const issueNumber = Number(key.split(':')[0]);
    if (!openIssueNumbers.has(issueNumber)) {
      delete state.reminders[key];
      removed = true;
    }
  }
  return removed;
}

export function remindersSince(issue, timeline, assignee, assignment, since, botLogin, recordedReminders = {}) {
  const marker = reminderMarker(issue, assignee, assignment);
  const key = reminderKey(issue.number, assignee.id, assignment.id);
  const cutoff = timestamp(since);
  const seen = new Map();
  for (const event of timeline) {
    if (event.event !== 'commented' || event.user?.login !== botLogin || !String(event.body ?? '').includes(marker)) continue;
    const ms = timestamp(event.created_at);
    if (ms !== null && (cutoff === null || ms >= cutoff)) seen.set(ms, event);
  }
  for (const value of recordedReminders[key] ?? []) {
    const ms = timestamp(value);
    if (ms !== null && (cutoff === null || ms >= cutoff) && !seen.has(ms)) {
      seen.set(ms, {created_at: new Date(ms).toISOString()});
    }
  }
  return [...seen.entries()].sort((a, b) => a[0] - b[0]).map(([, entry]) => entry);
}

export function reminderDue(issue, timeline, assignee, activity, now, botLogin, recordedReminders = {}) {
  if (age(activity.lastActivity, now) < PATROL_DAYS) return false;
  const unanswered = remindersSince(issue, timeline, assignee, activity.assignment, activity.lastActivity, botLogin, recordedReminders);
  if (unanswered.length >= MAX_MISSED_CHECKINS) return false;
  const notices = remindersSince(issue, timeline, assignee, activity.assignment, activity.assignment.created_at, botLogin, recordedReminders);
  if (!notices.length) return true;
  const lastNotice = newest(notices.map(event => event.created_at));
  return beijingWeekKey(new Date(lastNotice)) !== beijingWeekKey(now) && age(lastNotice, now) >= REMINDER_MIN_GAP_DAYS;
}

export function releaseDue(issue, timeline, assignee, activity, last, now, botLogin, recordedReminders = {}) {
  if (age(last, now) >= INACTIVE_RELEASE_DAYS) return true;
  const unanswered = remindersSince(issue, timeline, assignee, activity.assignment, last, botLogin, recordedReminders);
  return unanswered.length >= MAX_MISSED_CHECKINS && age(newest(unanswered.map(event => event.created_at)), now) >= RELEASE_GRACE_DAYS;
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
    `机器人每两周周二巡检进展、每周六执行超期释放。若连续 ${MAX_MISSED_CHECKINS} 次双周巡检均未记录到负责人评论或可验证的上游进展，系统将在周六释放当前分配并重新开放任务认领。\n` +
    `The bot checks in every two weeks on Tuesdays and handles overdue releases on Saturdays. If there is no assignee comment or verifiable upstream activity after ${MAX_MISSED_CHECKINS} consecutive biweekly check-ins, the assignment will be released on Saturday and the task reopened for claiming.\n\n` +
    '注：为避免评论区堆积，本提醒回复将在每周六自动清除。\n' +
    'Note: To keep this issue thread tidy, this reminder will be automatically deleted on Saturday.';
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
    `${mentions}：连续超过 ${MAX_MISSED_CHECKINS} 次双周巡检均未记录到负责人评论或可验证的上游进展，你的任务分配已释放。${availabilityZh}\n` +
    `${mentions}: no assignee comment or verifiable upstream progress update was recorded after more than ${MAX_MISSED_CHECKINS} biweekly check-ins, so your assignment has been released. ${availabilityEn}\n\n` +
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
    try {command = parseCommand(event.body, process.env.MFCP_APP_SLUG || 'mfcp-bot');} catch {continue;}
    if (command?.action !== 'settle') continue;
    const reactions = await client.list(`${client.root}/issues/comments/${event.id}/reactions`);
    if (reactions.some(reaction => reaction.user?.type === 'Bot' && reaction.user.login === botLogin && ['eyes', '+1'].includes(reaction.content))) return true;
  }
  return false;
}

export async function cleanupReminderComments(client, {
  write = false,
  botLogin = `${process.env.MFCP_APP_SLUG || 'mfcp-bot'}[bot]`,
  state = {version: 1, reminders: {}},
  delayMs = DEFAULT_CLEANUP_DELAY_MS,
  wait = sleep,
} = {}) {
  const comments = await client.list(`${client.root}/issues/comments`);
  const targets = comments
    .filter(comment => isCleanupTargetComment(comment, botLogin))
    .sort((a, b) => a.id - b.id);
  const results = [];
  let deleted = 0;
  let stateChanged = false;

  for (const comment of targets) {
    const parsed = parseReminderMarker(comment.body);
    const kind = parsed ? 'progress' : 'meeting';
    if (!write) {
      results.push({comment: comment.id, kind, key: parsed?.key ?? null, created_at: comment.created_at, status: 'would-delete'});
      continue;
    }
    if (parsed && recordReminderTimestamp(state, parsed.key, comment.created_at)) stateChanged = true;
    try {
      if (deleted > 0 && delayMs > 0) await wait(delayMs);
      await client.request(`${client.root}/issues/comments/${comment.id}`, 'DELETE');
      deleted += 1;
      results.push({comment: comment.id, kind, key: parsed?.key ?? null, created_at: comment.created_at, status: 'deleted'});
    } catch (error) {
      results.push({comment: comment.id, kind, key: parsed?.key ?? null, created_at: comment.created_at, status: 'failed', reason: error.message});
      if (isRateLimited(error)) break;
    }
  }

  return {total: targets.length, deleted, stateChanged, results};
}

export async function openPrerequisiteBlockers(client, issue) {
  if (Array.isArray(issue.blocked_by)) {
    return issue.blocked_by.filter(dep => !(dep.state === 'closed' && dep.state_reason === 'completed'));
  }
  try {
    const blockers = await client.list(`${client.root}/issues/${issue.number}/dependencies/blocked_by`);
    return blockers.filter(dep => !(dep.state === 'closed' && dep.state_reason === 'completed'));
  } catch (error) {
    if (error?.status === 404 || error?.status === 410) return [];
    throw error;
  }
}

async function inspectTask(client, issue, now, write, botLogin, cache, state, mode) {
  const timeline = await client.list(`${client.root}/issues/${issue.number}/timeline`);
  const assignees = issue.assignees ?? [];
  let stateChanged = false;

  if (mode === 'enforce') {
    if (!assignees.length) {
      const since = unassignedSince(issue, timeline);
      if (age(since, now) < STALE_DAYS) return stateChanged;
      const blockers = await openPrerequisiteBlockers(client, issue);
      if (blockers.length) {
        console.log(`Skipped #${issue.number}: blocked by open prerequisite(s) ${blockers.map(dep => `#${dep.number}`).join(', ')}.`);
        return stateChanged;
      }
      if (write) {
        if (!await currentTask(client, issue)) return stateChanged;
        const marker = `<!-- mfcp-task-expiry:${issue.number}:${since} -->`;
        if (!timeline.some(event => event.user?.login === botLogin && String(event.body ?? '').includes(marker))) {
          await client.request(`${client.root}/issues/${issue.number}/comments`, 'POST', {body: `${marker}\n${staleNotice(issue, now, since)}`});
        }
        await client.request(`${client.root}/issues/${issue.number}`, 'PATCH', {state: 'closed', state_reason: 'not_planned'});
      }
      console.log(`${write ? 'closed' : 'would close'} #${issue.number}: unassigned since ${since}.`);
      return stateChanged;
    }

    const inactive = [];
    for (const assignee of assignees) {
      const activity = claimActivity(issue, timeline, assignee);
      if (!activity) {console.log(`Skipped #${issue.number} @${assignee.login}: assignment history is unavailable.`); continue;}
      let last = activity.lastActivity;
      if (releaseDue(issue, timeline, assignee, activity, last, now, botLogin, state.reminders)) {
        last = newest([last, ...await upstreamActivity(client, linkedPullRequests(issue, timeline), assignee, cache)]);
      }
      if (releaseDue(issue, timeline, assignee, activity, last, now, botLogin, state.reminders)) inactive.push(assignee);
    }
    if (inactive.length) {
      if (await settlementInProgress(client, timeline, botLogin)) {
        console.log(`Skipped #${issue.number}: settlement is being processed or task completion is pending.`);
        return stateChanged;
      }
      if (write) {
        if (!await currentTask(client, issue)) return stateChanged;
        await client.request(`${client.root}/issues/${issue.number}/assignees`, 'DELETE', {assignees: inactive.map(user => user.login)});
        await client.request(`${client.root}/issues/${issue.number}/comments`, 'POST', {body:
          releaseNotice(issue, inactive, inactive.length === assignees.length, now)});
      }
      console.log(`${write ? 'released' : 'would release'} #${issue.number}: ${inactive.map(user => user.login).join(', ')}.`);
    }
    return stateChanged;
  }

  // mode === 'remind': Tuesday check-in reminders only (no releases or closures).
  if (!assignees.length) return stateChanged;
  const reminders = [];
  for (const assignee of assignees) {
    const activity = claimActivity(issue, timeline, assignee);
    if (!activity) {console.log(`Skipped #${issue.number} @${assignee.login}: assignment history is unavailable.`); continue;}
    let last = activity.lastActivity;
    if (reminderDue(issue, timeline, assignee, {...activity, lastActivity: last}, now, botLogin, state.reminders)) {
      last = newest([last, ...await upstreamActivity(client, linkedPullRequests(issue, timeline), assignee, cache)]);
    }
    if (reminderDue(issue, timeline, assignee, {...activity, lastActivity: last}, now, botLogin, state.reminders)) {
      reminders.push({assignee, activity});
    }
  }
  if (reminders.length && write && !await currentTask(client, issue)) return stateChanged;
  for (const {assignee, activity} of reminders) {
    if (write) {
      const posted = await client.request(`${client.root}/issues/${issue.number}/comments`, 'POST', {body:
        reminderNotice(issue, assignee, activity.assignment)});
      const key = reminderKey(issue.number, assignee.id, activity.assignment.id);
      if (recordReminderTimestamp(state, key, posted?.created_at ?? now.toISOString())) stateChanged = true;
    }
    console.log(`${write ? 'reminded' : 'would remind'} #${issue.number} @${assignee.login}.`);
  }
  return stateChanged;
}

export function resolveMode(argv) {
  if (argv.includes('--cleanup-only')) return 'cleanup';
  const eq = argv.find(arg => arg.startsWith('--mode='));
  const idx = argv.indexOf('--mode');
  const raw = eq ? eq.slice('--mode='.length) : (idx >= 0 ? argv[idx + 1] : 'enforce');
  if (!['remind', 'enforce', 'cleanup'].includes(raw)) {
    throw new Error(`Invalid mode "${raw}"; expected remind, enforce, or cleanup.`);
  }
  return raw;
}

export async function main(argv = process.argv.slice(2), now = new Date()) {
  const write = argv.includes('--write');
  const mode = resolveMode(argv);
  const statePath = process.env.MFCP_TASK_PATROL_STATE;
  const state = await readProcessingState(statePath, stateSchema);
  const due = mode === 'remind' ? (argv.includes('--force') || patrolDue(state, now)) : false;
  if (argv.includes('--check-due')) {setOutput('due', String(due)); return 0;}
  const parsedDelay = process.env.MFCP_REMINDER_CLEANUP_DELAY_MS;
  const delayMs = parsedDelay !== undefined ? Number(parsedDelay) : DEFAULT_CLEANUP_DELAY_MS;
  if (!Number.isFinite(delayMs) || delayMs < 0) throw new Error('Invalid MFCP_REMINDER_CLEANUP_DELAY_MS value.');
  const client = createClient(process.env.GITHUB_TOKEN, process.env.GITHUB_REPOSITORY || DEFAULT_REPOSITORY);
  const botLogin = `${process.env.MFCP_APP_SLUG || 'mfcp-bot'}[bot]`;
  let stateChanged = false;
  let cleanup = {total: 0, deleted: 0, stateChanged: false, results: []};
  let tasksCount = 0;
  let failures = 0;

  try {
    if (mode === 'cleanup' || mode === 'enforce') {
      cleanup = await cleanupReminderComments(client, {write, botLogin, state, delayMs});
      if (cleanup.stateChanged) stateChanged = true;
    }
    if (mode === 'enforce' || (mode === 'remind' && due)) {
      const issues = await client.list(`${client.root}/issues?state=open&type=Task&sort=created&direction=asc`);
      const tasks = issues.filter(issue => !issue.pull_request && issue.type?.name === 'Task');
      tasksCount = tasks.length;
      const cache = new Map();
      for (const issue of tasks) {
        const assigned = (issue.assignees ?? []).length > 0;
        if (mode === 'remind' && !assigned) continue;
        if (mode === 'enforce' && !assigned && age(issue.created_at, now) < STALE_DAYS) continue;
        try {
          if (await inspectTask(client, issue, now, write, botLogin, cache, state, mode)) stateChanged = true;
        } catch (error) {failures++; console.error(`#${issue.number}: ${error.message}`);}
      }
      if (!failures && write) {
        if (pruneReminderHistory(state, new Set(tasks.map(issue => issue.number)))) stateChanged = true;
        if (mode === 'remind') {
          state.lastPatrolAt = now.toISOString();
          stateChanged = true;
        }
      }
    } else if (mode === 'remind') {
      console.log('Weekly progress reminder already ran this Beijing week; skipped.');
    }
  } finally {
    if (write && stateChanged) await saveProcessingState(statePath, state, stateSchema);
    if (process.env.GITHUB_OUTPUT) setOutput('state_changed', String(Boolean(write && stateChanged)));
  }

  const cleanupFailures = cleanup.results.filter(item => item.status === 'failed').length;
  console.log(JSON.stringify({
    mode,
    patrolDue: due,
    tasks: tasksCount,
    failures,
    cleanup: {total: cleanup.total, deleted: cleanup.deleted, failures: cleanupFailures},
    api: apiUsage(),
  }));
  if (cleanupFailures) throw new Error(`Task patrol could not delete ${cleanupFailures} reminder comment(s).`);
  if (failures) throw new Error(`Task patrol could not verify ${failures} task(s); receipt was not advanced.`);
  return tasksCount;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
