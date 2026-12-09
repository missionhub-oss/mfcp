// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT
import { isBotCommand, parseCommand } from './commands.mjs';
import { digest, equal, activeSettlement, taskMentors } from './profile.mjs';
import { readProfiles } from './progression.mjs';
import { isTrustedBotComment } from './bot-identity.mjs';
import { reactionForOutcome, setCommandReaction } from './command-reactions.mjs';

const inline = value => String(value).replaceAll('`', "'").replaceAll('@', '＠')
  .replaceAll('<', '&lt;').replaceAll('>', '&gt;').replace(/\s+/g, ' ').slice(0, 500);
const marker = id => `<!-- mfcp-command:${id} -->`;
const MEETINGS_URL = 'https://missionhub-oss.github.io/website/meetings/';
const MISSIONHUB_JOIN_URL = 'https://missionhub-oss.github.io/website/#join';
const MFCP_JOIN_URL = 'https://missionhub-oss.github.io/mfcp/#join';

function assigneeMentions(outcome) {
  const list = Array.isArray(outcome.assignees) && outcome.assignees.length
    ? outcome.assignees
    : String(outcome.assignee ?? '').split(',').map(value => value.trim()).filter(Boolean);
  return [...new Set(list.filter(login => /^[a-z0-9-]{1,39}$/i.test(login)))].map(login => `@${login}`);
}

export function errorOutcome(error) {
  const reason = Array.isArray(error.issues)
    ? error.issues.slice(0, 3).map(issue => `${issue.path.join('.') || 'command'}: ${issue.message}`).join('; ')
    : error.message;
  const waiting = error.status === 429 || error.status >= 500 ||
    /^(Candidate checks are pending|Main changed repeatedly|Settlement is recorded; automatic closure is pending|Command reply could not be delivered)/.test(reason ?? '');
  return {status: waiting ? 'waiting' : 'failed', reason: reason || 'Command processing could not be completed.'};
}

export function formatCommandFeedback(comment, outcome, repository) {
  if (!/^[a-z0-9-]{1,39}$/i.test(comment.user.login)) throw new Error('Invalid command author.');
  const sourceZh = `[你的命令](${comment.html_url})`;
  const sourceEn = `[your command](${comment.html_url})`;
  let success = false, titleZh, titleEn, detail;
  switch (outcome.status) {
    case 'mentor-configured':
      success = true;
      titleZh = '✅ 导师已配置';
      titleEn = '✅ Mentor configured';
      detail = `导师：\`${inline(outcome.mentor)}\`。Issue 正文中的「Mentor / 导师」字段已记录该配置，结算前请先分配任务负责人。\n` +
        `Mentor: \`${inline(outcome.mentor)}\`. The Mentor / 导师 field in the issue body records this configuration. Assign a contributor before settlement.`;
      break;
    case 'assigned': {
      success = true;
      titleZh = '✅ 任务分配已确认';
      titleEn = '✅ Assignment confirmed';
      const mentions = assigneeMentions(outcome);
      const prefix = mentions.length ? `${mentions.join(' ')} ` : '';
      detail = `负责人：\`${inline(outcome.assignee)}\`。\n` +
        `Assignee: \`${inline(outcome.assignee)}\`.\n\n` +
        `${prefix}欢迎认领任务！推进过程中如需集中答疑或技术讨论，欢迎访问 [MissionHub 社区会议页面](${MEETINGS_URL}) 参加 MFCP 社区技术周会；也可以通过 [MissionHub 官网](${MISSIONHUB_JOIN_URL}) 或 [MFCP 官网](${MFCP_JOIN_URL}) 加入飞书总群和 QQ 区域交流群。\n` +
        `${prefix}Welcome aboard! For technical discussion and Q&A, visit [MissionHub Community Meetings](${MEETINGS_URL}) to join our weekly meetings, or join the Feishu main group and regional QQ groups via [MissionHub](${MISSIONHUB_JOIN_URL}) or [MFCP](${MFCP_JOIN_URL}).`;
      break;
    }
    case 'published': {
      success = true;
      titleZh = '✅ 命令已完成';
      titleEn = '✅ Command completed';
      let summaryZh = ({configure: '导师配置已保存。',
        settle: '经验结算已记录。', promote: '晋级已记录。'})[outcome.action] || '变更已记录。';
      let summaryEn = ({configure: 'Mentor configuration saved.',
        settle: 'Experience settlement recorded.', promote: 'Promotion recorded.'})[outcome.action] || 'The change is recorded.';
      if (outcome.participant) {
        summaryZh += ` 贡献者：\`${inline(outcome.participant)}\`。`;
        summaryEn += ` Contributor: \`${inline(outcome.participant)}\`.`;
      }
      if (outcome.participants) {
        summaryZh += ` 贡献者：${outcome.participants.map(inline).join('、')}。`;
        summaryEn += ` Contributors: ${outcome.participants.map(inline).join(', ')}.`;
      }
      detail = `${summaryZh}\n${summaryEn}`;
      if (outcome.commit && outcome.path) {
        const url = `https://github.com/${repository}/blob/${outcome.commit}/${outcome.path}`;
        detail += `\n\n[查看已记录的变更](${url})。\n[View the recorded change](${url}).`;
      } else if (outcome.commit) {
        const url = `https://github.com/${repository}/commit/${outcome.commit}`;
        detail += `\n\n[查看已记录的变更](${url})。\n[View the recorded change](${url}).`;
      }
      break;
    }
    case 'evidence-recorded':
      success = true;
      titleZh = '✅ 评估已记录';
      titleEn = '✅ Assessment recorded';
      detail = '命令与提交者均已通过校验。可将本条评论作为晋级凭据；晋级仍需通过对应的检查与评审。\n' +
        'The command and author are valid. Use this comment as promotion evidence; promotion still requires its own checks and reviews.';
      break;
    case 'already-merged':
      success = true;
      titleZh = '✅ 评审 PR 已合并';
      titleEn = '✅ Review PR merged';
      detail = `[查看已合并的 PR](${outcome.url})。\n[View the merged PR](${outcome.url}).`;
      break;
    case 'awaiting-review':
    case 'auto-merge-enabled':
      titleZh = '⏳ 等待评审 PR 合并';
      titleEn = '⏳ Waiting for the review PR';
      detail = outcome.status === 'auto-merge-enabled'
        ? `[查看 PR](${outcome.url})。已启用自动合并，合并后变更将正式生效。\n[View the PR](${outcome.url}). Auto-merge is enabled; the change takes effect after merge.`
        : `[查看 PR](${outcome.url})。当前修订版本需获得授权评审通过后，变更才会生效。\n[View the PR](${outcome.url}). Authorized reviews of the current revision are required before the change takes effect.`;
      break;
    case 'review-declined':
      titleZh = '❌ 评审 PR 未合并即关闭';
      titleEn = '❌ Review PR closed without merging';
      detail = `[查看 PR](${outcome.url})。本次变更提案未被应用。\n[View the PR](${outcome.url}). This proposal has not been applied.`;
      break;
    case 'waiting':
      titleZh = '⏳ 等待处理完成';
      titleEn = '⏳ Waiting for completion';
      detail = `原因：\`${inline(outcome.reason)}\`\nReason: \`${inline(outcome.reason)}\``;
      break;
    case 'no-change':
      titleZh = 'ℹ️ 无需新增变更';
      titleEn = 'ℹ️ No new change';
      detail = `说明：\`${inline(outcome.reason)}\`\nDetail: \`${inline(outcome.reason)}\``;
      break;
    default: {
      titleZh = '❌ 命令需要处理';
      titleEn = '❌ Command needs attention';
      const reason = inline(outcome.reason || 'Command processing could not be completed.');
      const guideUrl = `https://github.com/${repository}/blob/main/docs/bot-command-examples.md`;
      detail = `原因：\`${reason}\`\nReason: \`${reason}\`\n\n` +
        `请检查当前 Issue 状态并在修正问题后重新发送命令，详见 [命令指南](${guideUrl})。\n` +
        `Review the current issue state and post a new command after correcting the problem. [Command guide](${guideUrl}).`;
    }
  }
  return `${titleZh} — @${comment.user.login}，这是${sourceZh}的处理结果。\n` +
    `${titleEn} — @${comment.user.login}, this is the result of ${sourceEn}.\n\n${detail}\n\n` +
    `${marker(comment.id)}\n<!-- mfcp-command-result:${digest(comment.body)}:${success ? 'success' : outcome.status} -->`;
}

function matchesProof(proof, source, body) {
  if (equal(proof.source, source)) return proof.digest === digest(body);
  if (proof.source.kind !== 'completed' || proof.source.issue !== source.issue) return false;
  const details = JSON.parse(proof.details);
  return details.evidence_comment === source.comment && proof.digest === digest({event: proof.source.event, evidence: digest(body)});
}

async function explainUnchanged(client, source, comment) {
  const command = parseCommand(comment.body, process.env.MFCP_APP_SLUG);
  const issue = await client.request(`${client.root}/issues/${source.issue}`);
  if (command.action === 'assign') {
    if (command.data.assignees.every(name => issue.assignees.some(user => user.login.toLowerCase() === name))) {
      const assignees = command.data.assignees.map(name => issue.assignees.find(user => user.login.toLowerCase() === name)?.login ?? name);
      return {status: 'assigned', assignee: assignees.join(', '), assignees};
    }
    return {status: 'no-change', reason: issue.state === 'closed' ? 'The task is closed.' :
      'A later GitHub assignment change superseded this command. Check Assignees before posting a new request.'};
  }
  const ref = await client.head();
  const profiles = await readProfiles(client, ref);
  const participants = [];
  for (const {profile} of profiles) {
    const proofs = [...profile.promotions.map(event => event.proof), ...profile.contributions.flatMap(task =>
      [...taskMentors(task).map(mentor => mentor.configuration), ...task.stages.map(stage => stage.proof), ...task.settlements.map(settlement => settlement.proof)])];
    if (proofs.some(proof => matchesProof(proof, source, comment.body))) {
      participants.push(profile.github_login);
    }
  }
  if (participants.length) return {status: 'published', action: command.action, participants, commit: ref};
  if (command.action === 'settle') {
    const owner = profiles.find(record => record.profile.contributions.some(task => task.issue === source.issue));
    if (!owner) return {status: 'failed', reason: 'No settlement was recorded. Check Assignees, labels, mentor configuration and upstream PR evidence.'};
    const task = owner.profile.contributions.find(task => task.issue === source.issue);
    if (activeSettlement(owner.profile, task)) return {status: 'no-change', reason: 'This task is already credited. No additional experience was awarded.'};
  }
  return {status: 'no-change', reason: 'No new change was required. Check the current issue and contributor record.'};
}

export async function replyToCommand(client, source, result, error) {
  const appId = Number(process.env.MFCP_APP_ID);
  if (!Number.isSafeInteger(appId) || appId <= 0) throw new Error('MFCP_APP_ID is required for command replies.');
  let comment;
  try {comment = await client.request(`${client.root}/issues/comments/${source.comment}`);}
  catch (failure) {if (failure.status === 404) return {status: 'source-removed'}; throw failure;}
  if (comment.user.type !== 'User' || !isBotCommand(comment.body, process.env.MFCP_APP_SLUG)) return {status: 'not-a-command'};
  if (comment.issue_url !== `https://api.github.com/${client.root}/issues/${source.issue}`) throw new Error('Reply source issue mismatch.');
  const comments = await client.list(`${client.root}/issues/${source.issue}/comments`);
  const previous = comments.find(item => isTrustedBotComment(item, appId) && item.body?.includes(marker(comment.id)));
  if (previous?.body.includes(`<!-- mfcp-command-result:${digest(comment.body)}:success -->`)) {
    await setCommandReaction(client, source, '+1');
    return {status: 'already-replied', url: previous.html_url};
  }
  const edited = comment.created_at !== comment.updated_at;
  const outcome = edited ? errorOutcome(new Error('This command comment was edited. Check the current state and post a new command.'))
    : error ? errorOutcome(error) : result.status === 'unchanged'
    ? await explainUnchanged(client, source, comment) : result;
  const reaction = await setCommandReaction(client, source, reactionForOutcome(outcome.status), {preserveSuccess: !edited});
  if (reaction === '+1' && !previous && outcome.status !== 'assigned') return {status: 'success-reaction', content: '+1'};
  if (reaction === '+1' && reactionForOutcome(outcome.status) !== '+1') return {status: 'already-succeeded'};
  const body = formatCommandFeedback(comment, outcome, (await client.metadata()).full_name);
  if (previous?.body === body) return {status: 'already-replied', url: previous.html_url};
  const posted = previous
    ? await client.request(`${client.root}/issues/comments/${previous.id}`, 'PATCH', {body})
    : await client.request(`${client.root}/issues/${source.issue}/comments`, 'POST', {body});
  return {status: previous ? 'reply-updated' : 'replied', url: posted.html_url};
}
