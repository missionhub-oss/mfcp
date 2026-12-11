// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT
import {pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {setTimeout as sleep} from 'node:timers/promises';
import {createClient, DEFAULT_REPOSITORY, apiUsage} from './lib/github.mjs';
import {isTaskIssue} from './lib/issue-types.mjs';
import {isRateLimited} from './lib/processing-state.mjs';
import {
  FEISHU_GROUP_URL,
  OFFICE_HOURS_URL,
  REGIONAL_QQ_GROUPS,
  communityLinksMarkdownEn,
  communityLinksMarkdownZh,
} from './lib/community-links.mjs';

export const MEETINGS_URL = OFFICE_HOURS_URL;
export {FEISHU_GROUP_URL, OFFICE_HOURS_URL, REGIONAL_QQ_GROUPS};
export const DEFAULT_DELAY_MS = 4000;
export const DEFAULT_CLEANUP_DELAY_MS = 1000;
export const MEETING_REMINDER_MARKER_RE = /<!-- mfcp-meeting-reminder:\d+:\d{4}-W\d{2} -->/;

const human = user => user && user.type !== 'Bot' && !user.login?.endsWith('[bot]');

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

export function activeHumanAssignees(issue) {
  const seen = new Set();
  const assignees = [];
  for (const user of issue.assignees ?? []) {
    if (!human(user) || !/^[a-z0-9-]{1,39}$/i.test(user.login ?? '')) continue;
    const key = user.login.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    assignees.push(user);
  }
  return assignees;
}

export function eligibleMeetingReminderTasks(issues) {
  return issues
    .filter(issue => !issue.pull_request && issue.state === 'open' && isTaskIssue(issue) && activeHumanAssignees(issue).length > 0)
    .sort((a, b) => a.number - b.number);
}

export function formatMeetingReminder(issue, assignees, weekKey) {
  const mentions = assignees.map(user => `@${user.login}`).join(' ');
  return `${meetingReminderMarker(issue.number, weekKey)}\n` +
    `${mentions}\n\n` +
    '欢迎大家参加本周的 MFCP 进展答疑周会（每周五 14:00 - 15:00，北京时间）！如果你在推进当前任务的过程中遇到了任何阻碍、环境或设计问题，' +
    '或者在 Issue 中暂时还没有得到回复，欢迎来到线上进展答疑周会同步进度和提问，现场会有对应的 Mentor 为大家集中答疑解惑。' +
    `会议日程与入口请查看 [MFCP 进展答疑周会页面](${MEETINGS_URL})。\n` +
    "Welcome to this week's MFCP Progress & Q&A Sync (Fridays 14:00 - 15:00, GMT+8)! If you have run into any blockers, setup issues, or design questions " +
    'while working on this task—or if your questions in this issue have not received a reply yet—please join our weekly progress and Q&A session ' +
    'to share updates and ask questions. Mentors will be there for dedicated Q&A. ' +
    `Find the schedule and links on the [MFCP Progress & Q&A Sync](${MEETINGS_URL}) page.\n\n` +
    `PS：也可以直接加入 ${communityLinksMarkdownZh()}，随时同步进度与交流问题。\n` +
    `P.S. You can also join the ${communityLinksMarkdownEn()} directly to share updates and discuss questions anytime.\n\n` +
    '注：为避免评论区堆积，本提醒回复将在每周五 20:00（北京时间）自动清除。\n' +
    'Note: To keep this issue thread tidy, this reminder will be automatically deleted on Friday at 20:00 (UTC+8).';
}

export function isMeetingReminderComment(comment, botLogin) {
  return comment?.user?.login === botLogin && MEETING_REMINDER_MARKER_RE.test(String(comment.body ?? ''));
}

export function alreadyReminded(comments, marker, botLogin) {
  return comments.some(comment =>
    comment.user?.login === botLogin && String(comment.body ?? '').includes(marker));
}

export async function cleanupMeetingReminders(client, {
  write = false,
  botLogin = `${process.env.MFCP_APP_SLUG || 'mfcp-progress'}[bot]`,
  delayMs = DEFAULT_CLEANUP_DELAY_MS,
  wait = sleep,
} = {}) {
  const comments = await client.list(`${client.root}/issues/comments`);
  const targets = comments
    .filter(comment => isMeetingReminderComment(comment, botLogin))
    .sort((a, b) => a.id - b.id);
  const results = [];
  let deletedCount = 0;

  for (const comment of targets) {
    if (!write) {
      results.push({
        comment: comment.id,
        issue_url: comment.issue_url,
        created_at: comment.created_at,
        status: 'would-delete',
      });
      continue;
    }
    try {
      if (deletedCount > 0 && delayMs > 0) await wait(delayMs);
      await client.request(`${client.root}/issues/comments/${comment.id}`, 'DELETE');
      deletedCount += 1;
      results.push({
        comment: comment.id,
        issue_url: comment.issue_url,
        created_at: comment.created_at,
        status: 'deleted',
      });
    } catch (error) {
      results.push({comment: comment.id, issue_url: comment.issue_url, status: 'failed', reason: error.message});
      if (isRateLimited(error)) break;
    }
  }

  return {total: targets.length, deleted: deletedCount, results};
}

export async function runMeetingReminders(client, {
  write = false,
  now = new Date(),
  botLogin = `${process.env.MFCP_APP_SLUG || 'mfcp-progress'}[bot]`,
  delayMs = DEFAULT_DELAY_MS,
  wait = sleep,
} = {}) {
  const weekKey = beijingWeekKey(now);
  const openIssues = await client.list(`${client.root}/issues?state=open`);
  const tasks = eligibleMeetingReminderTasks(openIssues);
  const results = [];
  let postedCount = 0;

  for (const snapshot of tasks) {
    const marker = meetingReminderMarker(snapshot.number, weekKey);
    try {
      const comments = await client.list(`${client.root}/issues/${snapshot.number}/comments`);
      if (alreadyReminded(comments, marker, botLogin)) {
        results.push({issue: snapshot.number, status: 'already-reminded'});
        continue;
      }
      if (!write) {
        const assignees = activeHumanAssignees(snapshot);
        results.push({
          issue: snapshot.number,
          assignees: assignees.map(user => user.login),
          status: 'would-comment',
        });
        continue;
      }
      const current = await client.request(`${client.root}/issues/${snapshot.number}`);
      const assignees = activeHumanAssignees(current);
      if (current.state !== 'open' || !isTaskIssue(current) || !assignees.length) {
        results.push({issue: snapshot.number, status: 'skipped-changed'});
        continue;
      }
      if (postedCount > 0 && delayMs > 0) await wait(delayMs);
      const body = formatMeetingReminder(current, assignees, weekKey);
      const comment = await client.request(`${client.root}/issues/${snapshot.number}/comments`, 'POST', {body});
      postedCount += 1;
      results.push({
        issue: snapshot.number,
        assignees: assignees.map(user => user.login),
        status: 'commented',
        url: comment.html_url,
      });
    } catch (error) {
      results.push({issue: snapshot.number, status: 'failed', reason: error.message});
      if (isRateLimited(error)) break;
    }
  }

  return {week: weekKey, total: tasks.length, posted: postedCount, results};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const {values} = parseArgs({
    options: {
      write: {type: 'boolean', default: false},
      cleanup: {type: 'boolean', default: false},
      'delay-ms': {type: 'string'},
    },
  });
  const envDelay = values.cleanup
    ? process.env.MFCP_MEETING_REMINDER_CLEANUP_DELAY_MS
    : process.env.MFCP_MEETING_REMINDER_DELAY_MS;
  const parsedDelay = values['delay-ms'] ?? envDelay;
  const fallbackDelay = values.cleanup ? DEFAULT_CLEANUP_DELAY_MS : DEFAULT_DELAY_MS;
  const delayMs = parsedDelay !== undefined ? Number(parsedDelay) : fallbackDelay;
  if (!Number.isFinite(delayMs) || delayMs < 0) throw new Error('Invalid delay-ms value.');
  const client = createClient(process.env.GITHUB_TOKEN, process.env.GITHUB_REPOSITORY || DEFAULT_REPOSITORY);
  const summary = values.cleanup
    ? await cleanupMeetingReminders(client, {write: values.write, delayMs})
    : await runMeetingReminders(client, {write: values.write, delayMs});
  console.log(JSON.stringify({...summary, api: apiUsage()}, null, 2));
  if (summary.results.some(item => item.status === 'failed')) process.exitCode = 1;
}
