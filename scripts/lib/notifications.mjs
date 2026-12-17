// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT
import { activeSettlement, digest, participantPath, validateProfile } from './profile.mjs';
import { isTrustedBotComment } from './bot-identity.mjs';
import {isTaskIssue} from './issue-types.mjs';
import {z} from 'zod';
import {isRateLimited} from './processing-state.mjs';
import {MEETINGS_URL, communityLinksMarkdownEn, communityLinksMarkdownZh} from './community-links.mjs';

export const notificationStateSchema = z.strictObject({
  version: z.literal(1).default(1),
  delivered: z.record(z.string().regex(/^[a-f0-9]{64}$/), z.strictObject({
    issue: z.number().int().positive(), url: z.url(), verified_at: z.iso.datetime(),
  })).default({}),
});

function latestSettledTaskIssue(profile, beforeTime = null) {
  const cutoff = beforeTime ? Date.parse(beforeTime) : Number.POSITIVE_INFINITY;
  let latest = null;
  for (const task of profile.contributions) {
    const settlement = activeSettlement(profile, task);
    if (!settlement) continue;
    const at = Date.parse(settlement.proof.at);
    if (Number.isFinite(cutoff) && at > cutoff) continue;
    if (!latest || at > latest.at || (at === latest.at && task.issue > latest.issue)) {
      latest = {issue: task.issue, at};
    }
  }
  return latest?.issue ?? null;
}

export function notificationsFor(profile) {
  const p = validateProfile(profile, participantPath(profile.github_login));
  const messages = [];
  const mention = `@${p.github_login}`;
  for (const task of p.contributions) {
    const settlement = activeSettlement(p, task);
    if (!settlement) continue;
    messages.push({
      kind: 'completion', issue: task.issue,
      key: digest({participant: p.github_id, kind: 'completion', record: settlement.id}),
      body: `🎉 恭喜 ${mention}！你已完成本任务，相关贡献已被接纳！\n` +
        `🎉 Congratulations, ${mention}! You've completed this task and your contribution has been accepted!\n\n` +
        '你将这项任务转化为了可供他人继续构建的上游贡献。感谢你一路推进评审与合并所投入的细致与坚持！\n' +
        'You turned this task into an upstream contribution that others can build on. Excellent work seeing it through review and merge — thank you for the care and persistence you brought to it!\n\n' +
        `**获得经验：+${settlement.points} XP** · **任务难度：L${task.difficulty}**\n` +
        `**Experience earned: +${settlement.points} XP** · **Task difficulty: L${task.difficulty}**\n\n` +
        '开源贡献者的成长正是这样一步步积累起来的：一次次真实的贡献。继续前进，期待你的下一项成果！\n' +
        'This is how an open-source contributor grows: one real contribution at a time. Keep going — we look forward to what you build next!\n\n' +
        `如需项目答疑或讨论下一个任务，欢迎访问 [MFCP 会议页面](${MEETINGS_URL}) 参加每周五 MFCP 进展答疑周会与每周四 MFCP Meetup，也可以直接加入 ${communityLinksMarkdownZh()}。\n` +
        `Need project Q&A or want to discuss your next task? Visit [MFCP Meetings](${MEETINGS_URL}) to join the Friday MFCP Progress & Q&A Sync and Thursday MFCP Meetup, or join the ${communityLinksMarkdownEn()}.`,
    });
  }
  for (const promotion of p.promotions) {
    const source = promotion.proof.source;
    let issue;
    let afterCompletion = false;
    if (source.kind === 'registration') {
      issue = source.pr;
    } else if (source.kind === 'policy') {
      const settledIssue = latestSettledTaskIssue(p, promotion.proof.at) ?? latestSettledTaskIssue(p);
      const registrationPr = p.promotions.find(event => event.proof.source.kind === 'registration')?.proof.source.pr ?? null;
      issue = settledIssue ?? registrationPr;
      afterCompletion = Boolean(settledIssue);
      if (!issue) continue;
    } else {
      issue = source.issue;
      afterCompletion = promotion.to === 2;
    }
    if (!issue) throw new Error('Promotion notification needs its original issue or registration PR.');
    const welcome = promotion.to === 1
      ? '你已完成仓库 Fork、提交个人注册 PR 并成功合并，迈出了开源协作的坚实一步！欢迎加入 Mission Forge Contributor Program（MFCP），很高兴与你同行，期待一起学习与贡献！\n' +
        "You've forked the repository, submitted your own registration PR, and brought it through to merge — a great first step in open-source collaboration! Welcome to the Mission Forge Contributor Program (MFCP). We're glad you're here, and we look forward to learning and contributing alongside you!"
      : '你的持续贡献与成长让你赢得了这一新等级，感谢你为社区带来的用心与投入！\n' +
        'Your contributions and growth have earned you this new level. Thank you for the care and effort you bring to the community!';
    messages.push({
      kind: 'promotion', issue,
      afterCompletion,
      key: digest({participant: p.github_id, kind: 'promotion', record: promotion.id}),
      body: `🚀 恭喜 ${mention}！你已从 **L${promotion.from} 晋级到 L${promotion.to}**！\n` +
        `🚀 Congratulations, ${mention}! You've advanced from **L${promotion.from} to L${promotion.to}**!\n\n` +
        `${welcome}\n\n` +
        '你的晋级记录已更新至个人贡献者档案。实至名归，继续探索、分享所学，与社区共同前进！\n' +
        'Your promotion is now recorded in your contributor profile. Well earned — keep exploring, sharing what you learn, and helping the community move forward!\n\n' +
        `如需项目答疑或技术讨论，欢迎访问 [MFCP 会议页面](${MEETINGS_URL}) 参加每周五 MFCP 进展答疑周会与每周四 MFCP Meetup，也可以直接加入 ${communityLinksMarkdownZh()}。\n` +
        `For project Q&A and technical discussion, visit [MFCP Meetings](${MEETINGS_URL}) to join the Friday MFCP Progress & Q&A Sync and Thursday MFCP Meetup, or join the ${communityLinksMarkdownEn()}.`,
    });
  }
  return messages;
}

const marker = message => `<!-- mfcp-notification:${message.key} -->`;
export const notificationDelivered = (message, state) => (
  message.kind === 'promotion'
    ? Boolean(state.delivered[message.key])
    : state.delivered[message.key]?.issue === message.issue
);

export async function deliverNotifications(client, profiles, {appId, slug, write = false,
  state = notificationStateSchema.parse({}), checkpoint = async () => {}} = {}) {
  if (!Number.isSafeInteger(appId) || appId <= 0 || !/^[a-z0-9-]+$/.test(slug ?? '')) {
    throw new Error('A valid GitHub App ID and slug are required.');
  }
  const results = [];
  const commentsByIssue = new Map();
  const pendingCompletions = new Set();
  let limited = false;
  for (const {profile} of profiles) {
    for (const message of notificationsFor(profile)) {
      try {
        if (notificationDelivered(message, state)) {
          results.push({kind: message.kind, issue: message.issue, status: 'already-notified', cached: true});
          continue;
        }
        if (limited) {
          results.push({kind: message.kind, issue: message.issue, status: 'deferred', reason: 'API rate limit; retry after reset.'});
          continue;
        }
        if (message.afterCompletion && pendingCompletions.has(message.issue)) {
          results.push({kind: message.kind, issue: message.issue, status: 'completion-notice-pending'});
          continue;
        }
        if (message.kind === 'completion' || message.afterCompletion) {
          const issue = await client.request(`${client.root}/issues/${message.issue}`);
          if (!isTaskIssue(issue) || issue.state !== 'closed' || issue.state_reason !== 'completed') {
            if (message.kind === 'completion') pendingCompletions.add(message.issue);
            results.push({kind: message.kind, issue: message.issue, status: 'task-not-completed'});
            continue;
          }
        }
        let comments = commentsByIssue.get(message.issue);
        if (!comments) {
          comments = await client.list(`${client.root}/issues/${message.issue}/comments`);
          commentsByIssue.set(message.issue, comments);
        }
        const exists = comments.find(comment =>
          isTrustedBotComment(comment, appId) && comment.body?.includes(marker(message)));
        if (exists) {
          state.delivered[message.key] = {issue: message.issue, url: exists.html_url,
            verified_at: new Date().toISOString()};
          await checkpoint();
          results.push({kind: message.kind, issue: message.issue, status: 'already-notified'});
          continue;
        }
        if (!write) {
          results.push({kind: message.kind, issue: message.issue, status: 'pending', body: message.body});
          continue;
        }
        const comment = await client.request(`${client.root}/issues/${message.issue}/comments`, 'POST', {
          body: `${message.body}\n\n${marker(message)}`,
        });
        comments.push(comment);
        if (!isTrustedBotComment(comment, appId)) throw new Error('GitHub did not confirm the notification bot identity.');
        state.delivered[message.key] = {issue: message.issue, url: comment.html_url,
          verified_at: new Date().toISOString()};
        await checkpoint();
        results.push({kind: message.kind, issue: message.issue, status: 'notified', url: comment.html_url});
      } catch (error) {
        if (isRateLimited(error)) limited = true;
        if (message.kind === 'completion') pendingCompletions.add(message.issue);
        results.push({kind: message.kind, issue: message.issue, status: 'failed', reason: error.message});
      }
    }
  }
  return results;
}
