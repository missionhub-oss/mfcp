// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT
import { readFile, appendFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createClient, REPOSITORY_ID, apiUsage } from './lib/github.mjs';
import { buildProposal, verifyProfileChanges, verifyReview, isParticipantRename } from './lib/progression.mjs';
import { isBotCommand } from './lib/commands.mjs';
import { replyToCommand } from './lib/command-feedback.mjs';
import { markCommandProcessing } from './lib/command-reactions.mjs';
import { digest, equal, participantPath } from './lib/profile.mjs';
import {updateMentorSection, readMentorCommands} from './lib/mentor-section.mjs';
import {formatSignoff, validateCommitMessage} from './lib/commit-policy.mjs';
import { cleanupProgressionBranches } from './lib/branch-cleanup.mjs';
import {isTaskIssue} from './lib/issue-types.mjs';
import {completeSettledTask} from './lib/task-completion.mjs';
import {readProcessingState, saveProcessingState, isRateLimited} from './lib/processing-state.mjs';
import {collectReconciliationWork, processReconciliationWork, reconciliationScope,
  reconciliationStateSchema, commandFingerprint, sourceKey, prepareReconciliationState} from './lib/reconciliation.mjs';
import {readProfileSnapshot} from './lib/profile-snapshot.mjs';

const CHECKS = ['JSON format and fields', 'validate', 'Progression integrity'];
const botLogin = () => `${process.env.MFCP_APP_SLUG}[bot]`;

export async function verifyCandidate(client, head) {
  const base = await client.head();
  const commit = await client.request(`${client.root}/git/commits/${head}`);
  validateCommitMessage(commit.message, commit.author.email, {commit: head});
  if (!commit.parents.some(p => p.sha === base)) throw new Error('Candidate must be based on current main.');
  const diff = await client.request(`${client.root}/compare/${base}...${head}`);
  const expected = await verifyProfileChanges(client, diff.files, head, base, {slug: process.env.MFCP_APP_SLUG, mode: 'auto'});
  if (expected.changes.some(({before, after}) => after.level > 2 || after.experience < before.experience)) {
    throw new Error('Candidate does not match an authorized positive update.');
  }
  return expected;
}

async function checkedCommit(client, proposal, base, parent) {
  const repoCommit = await client.request(`${client.root}/git/commits/${base}`);
  const tree = await client.request(`${client.root}/git/trees`, 'POST', {base_tree: repoCommit.tree.sha,
    tree: proposal.changes.map(({path, after}) => ({path, mode: '100644', type: 'blob', content: JSON.stringify(after, null, 2) + '\n'}))});
  const bot = await client.request(`users/${encodeURIComponent(botLogin())}`);
  if (bot.type !== 'Bot') throw new Error('Configured application identity is not a bot.');
  const name = execFileSync('git', ['config', 'user.name'], {encoding: 'utf8'}).trim();
  const email = execFileSync('git', ['config', 'user.email'], {encoding: 'utf8'}).trim();
  if (name !== bot.login || email !== `${bot.id}+${bot.login}@users.noreply.github.com`) throw new Error('Configure the application commit identity before writing.');
  const commit = await client.request(`${client.root}/git/commits`, 'POST', {
    message: `${proposalTitle(proposal)}\n\n` +
      `Record verified source and annual policy ${proposal.policy.id}.\n\n${formatSignoff(name, email)}`,
    tree: tree.sha, parents: [...new Set([base, parent].filter(Boolean))], author: {name, email}, committer: {name, email},
  });
  if (parent) await client.request(`${client.root}/git/refs/heads/${proposal.branch}`, 'PATCH', {sha: commit.sha, force: false});
  else await client.request(`${client.root}/git/refs`, 'POST', {ref: `refs/heads/${proposal.branch}`, sha: commit.sha});
  return commit.sha;
}

function proposalTitle({action, changes, source}) {
  const subject = changes.length === 1 ? changes[0].after.github_login : `task #${source.issue}`;
  return `progression: ${action} for ${subject}`;
}

async function branchHead(client, branch) {
  try {return (await client.request(`${client.root}/git/ref/heads/${branch}`)).object.sha;}
  catch (error) {if (error.status === 404) return null; throw error;}
}

export async function waitChecks(client, head, base) {
  for (let attempt = 0; attempt < 36; attempt++) {
    const data = await client.request(`${client.root}/commits/${head}/check-runs?per_page=100`);
    if (data.total_count > 100) throw new Error('Too many check runs; manual inspection required.');
    const newest = new Map();
    for (const check of [...data.check_runs].sort((a, b) => a.id - b.id)) {
      if (check.app?.id === 15368) newest.set(check.name, check);
    }
    const checks = CHECKS.map(name => newest.get(name));
    if (checks.every(c => c?.status === 'completed' && c.conclusion === 'success')) return 'passed';
    if (checks.some(c => c?.status === 'completed' && c.conclusion !== 'success')) {
      if (await client.head() !== base) return 'stale';
      throw new Error('Required candidate check failed.');
    }
    if (await client.head() !== base) return 'stale';
    await new Promise(resolve => setTimeout(resolve, 10_000));
  }
  throw new Error('Candidate checks are pending; rerun or wait for scheduled reconciliation.');
}

async function enableAutoMerge(client, pr) {
  const result = await client.request('graphql', 'POST', {
    query: 'mutation($id:ID!){enablePullRequestAutoMerge(input:{pullRequestId:$id,mergeMethod:REBASE}){pullRequest{number}}}',
    variables: {id: pr.node_id},
  });
  if (result.errors) throw new Error('Unable to enable auto-merge; check repository settings and approvals.');
}

async function executeSource(client, source, {write = false} = {}) {
  const slug = process.env.MFCP_APP_SLUG;
  if (!slug) throw new Error('MFCP_APP_SLUG is required.');
  for (let attempt = 0; attempt < 3; attempt++) {
    const base = await client.head();
    let proposal = await buildProposal(client, source, base, {slug});
    if (!proposal) return {status: 'unchanged', source};
    if (proposal.mode === 'evidence') return {status: write ? 'evidence-recorded' : 'dry-run', ...proposal};
    if (proposal.mode === 'native') {
      if (!write) return {status: 'dry-run', ...proposal};
      proposal = await buildProposal(client, source, await client.head(), {slug});
      if (!proposal) return {status: 'unchanged', source};
      if (proposal.mode === 'native' && proposal.action === 'configure') {
        const current = await client.request(`${client.root}/issues/${proposal.issue}`);
        const command = await client.request(`${client.root}/issues/comments/${source.comment}`);
        if (command.created_at !== command.updated_at || digest(command.body) !== proposal.commandDigest) throw new Error('Mentor command changed during validation.');
        if (!equal(readMentorCommands(current.body, {required: false}), proposal.mentorCommands)) continue;
        const body = updateMentorSection(current.body, proposal.mentors);
        const updated = current.body === body ? current : await client.request(`${client.root}/issues/${proposal.issue}`, 'PATCH', {body});
        if (updated.body !== body) throw new Error('GitHub did not confirm the Mentor section update.');
        return {status: 'mentor-configured', mentor: proposal.mentor, url: updated.html_url};
      }
      if (proposal.mode !== 'native' || proposal.action !== 'assign') throw new Error('Assignment command changed during validation.');
      const assigned = await client.request(`${client.root}/issues/${proposal.issue}/assignees`, 'POST', {
        assignees: proposal.assignees.map(user => user.login),
      });
      if (!proposal.assignees.every(requested => assigned.assignees.some(user => user.id === requested.id))) {
        throw new Error('GitHub did not confirm the requested assignee; inspect the issue assignment.');
      }
      const assignees = proposal.assignees.map(user => user.login);
      return {status: 'assigned', issue: proposal.issue, assignee: assignees.join(', '), assignees, url: assigned.html_url};
    }
    if (!write) {
      const participants = proposal.changes.map(({path, after}) => ({path, level: after.level, experience: after.experience}));
      return {status: 'dry-run', mode: proposal.mode, source, ...(participants.length === 1 ? participants[0] : {participants})};
    }
    const prs = await client.list(`${client.root}/pulls?state=all&head=${encodeURIComponent((await client.metadata()).owner.login + ':' + proposal.branch)}`);
    let pr = prs.find(p => p.user.login === botLogin());
    if (pr?.state === 'closed') return {status: pr.merged_at ? 'already-merged' : 'review-declined', url: pr.html_url};
    if (proposal.mode === 'review' && pr) proposal = await buildProposal(client, source, base, {slug, reviewPr: pr.number});
    const existing = await branchHead(client, proposal.branch);
    let head = existing;
    const matches = existing && await Promise.all(proposal.changes.map(async ({path, after}) =>
      equal((await client.file(path, existing)).value, after)));
    if (!matches || !matches.every(Boolean) || !(await client.request(`${client.root}/git/commits/${existing}`)).parents.some(p => p.sha === base)) {
      head = await checkedCommit(client, proposal, base, existing);
    }
    if (proposal.mode === 'review') {
      if (!pr) {
        pr = await client.request(`${client.root}/pulls`, 'POST', {base: (await client.metadata()).default_branch,
          head: proposal.branch, title: proposalTitle(proposal),
          body: `根据已验证的来源 ${JSON.stringify(source)} 与规则 ${proposal.policy.id} 更新贡献者记录。\n` +
            `Update contributor records using verified source ${JSON.stringify(source)} and rules ${proposal.policy.id}.\n\n` +
            proposal.changes.map(({before, after}) => `${after.github_login}: ${before.experience} → ${after.experience} XP, L${before.level} → L${after.level}.\n\n`).join('') +
            '当前修订版本需经过独立授权人员的人工评审。\n' +
            'An authorized, independent human review of the current revision is required.'});
        proposal = await buildProposal(client, source, base, {slug, reviewPr: pr.number});
        await checkedCommit(client, proposal, base, head);
      }
      try {
        await verifyReview(client, await client.request(`${client.root}/pulls/${pr.number}`));
        await enableAutoMerge(client, pr);
        return {status: 'auto-merge-enabled', url: pr.html_url};
      } catch (error) {
        return {status: 'awaiting-review', url: pr.html_url, reason: error.message};
      }
    }
    const outcome = await waitChecks(client, head, base);
    if (outcome === 'stale' || await client.head() !== base) continue;
    await verifyCandidate(client, head);
    try {
      await client.request(`${client.root}/git/refs/heads/${(await client.metadata()).default_branch}`, 'PATCH', {sha: head, force: false});
    } catch (error) {
      if ([409, 422].includes(error.status) && await client.head() !== base) continue;
      throw error;
    }
    const published = await client.head();
    for (const {path, after} of proposal.changes) {
      const confirmed = await client.file(path, published);
      if (!equal(confirmed.value.last_event, after.last_event)) throw new Error('A concurrent update followed publication; inspect history before retrying.');
    }
    const participants = proposal.changes.map(c => c.after.github_login);
    return {status: 'published', action: proposal.action,
      ...(participants.length === 1 ? {participant: participants[0], path: proposal.changes[0].path} : {participants}),
      commit: head, commandSource: proposal.commandSource};
  }
  throw new Error('Main changed repeatedly; reconciliation will retry from fresh state.');
}

export async function processSource(client, source, {write = false} = {}) {
  let result, failure;
  try {
    if (write && source.kind === 'comment') await markCommandProcessing(client, source);
    result = await executeSource(client, source, {write});
  }
  catch (error) {if (isRateLimited(error)) throw error; failure = error;}
  const commandSource = source.kind === 'comment' ? source : result?.commandSource;
  if (write && !failure && commandSource && ['published', 'unchanged', 'already-merged'].includes(result.status)) {
    try {result.completion = await completeSettledTask(client, commandSource, process.env.MFCP_APP_SLUG);}
    catch (error) {failure = error;}
  }
  if (write && commandSource) {
    try {
      const reply = await replyToCommand(client, commandSource, result, failure);
      if (result) result.reply = reply;
    } catch (error) {
      throw new Error(`Command reply could not be delivered; reconciliation will retry. ${error.message}`, {cause: failure || error});
    }
  }
  if (failure) throw failure;
  return result;
}

async function latestIssueEvent(client, number, kind) {
  const events = await client.list(`${client.root}/issues/${number}/events`);
  const event = events.filter(e => e.event === (kind === 'completed' ? 'closed' : 'reopened')).at(-1);
  return event && {kind, issue: number, event: event.id};
}

async function sourcesForEvent(client, event, name) {
  if (event.repository?.id !== REPOSITORY_ID) throw new Error('Unexpected repository.');
  if (name === 'issue_comment') {
    if (event.issue.pull_request || event.comment.user.type !== 'User' || !isBotCommand(event.comment.body, process.env.MFCP_APP_SLUG)) return [];
    return [{kind: 'comment', issue: event.issue.number, comment: event.comment.id}];
  }
  if (name === 'issues') {
    if (!['closed', 'reopened'].includes(event.action) || event.issue.pull_request) return [];
    const source = await latestIssueEvent(client, event.issue.number, event.action === 'closed' ? 'completed' : 'reopened');
    return source ? [source] : [];
  }
  if (name === 'pull_request_target' && event.action === 'closed' && event.pull_request.merged) {
    if (event.pull_request.user.type !== 'User') return [];
    const files = await client.list(`${client.root}/pulls/${event.pull_request.number}/files`);
    if (isParticipantRename(event.pull_request, files)) return [];
    if (files.length !== 1 || files[0].filename !== participantPath(event.pull_request.user.login)) return [];
    return [{kind: 'registration', pr: event.pull_request.number}];
  }
  return [];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const {values} = parseArgs({options: {source: {type: 'string'}, write: {type: 'boolean', default: false},
    reconcile: {type: 'boolean', default: false}, cleanup: {type: 'boolean', default: false},
    verify: {type: 'string'}, 'verify-pr': {type: 'string'}, state: {type: 'string'},
    'full-scan': {type: 'boolean', default: false}}});
  const client = createClient(process.env.GITHUB_TOKEN, process.env.GITHUB_REPOSITORY);
  const statePath = values.state || process.env.MFCP_PROGRESSION_STATE;
  const state = await readProcessingState(statePath, reconciliationStateSchema);
  prepareReconciliationState(state, reconciliationScope());
  const checkpoint = () => saveProcessingState(statePath, state, reconciliationStateSchema);
  let result;
  try {
  if (values.cleanup) {
    result = await cleanupProgressionBranches(client, {write: values.write});
  } else if (values.verify) {
    await verifyCandidate(client, values.verify);
    result = {status: 'verified', commit: values.verify};
  } else if (values['verify-pr']) {
    const {verifyIntegrity} = await import('./lib/integrity.mjs');
    result = await verifyIntegrity(client, Number(values['verify-pr']));
  } else if (values.reconcile || ['push', 'schedule', 'workflow_dispatch'].includes(process.env.GITHUB_EVENT_NAME)) {
    const batch = await collectReconciliationWork(client, state, {slug: process.env.MFCP_APP_SLUG,
      botId: Number(process.env.MFCP_BOT_ID), full: state.revalidate || values['full-scan'], snapshot: readProfileSnapshot()});
    for (const item of batch.work) state.pending[sourceKey(item.source)] = item;
    state.since = batch.started;
    state.revalidate = false;
    result = await processReconciliationWork(client, batch.work, state, processSource, {write: values.write, checkpoint});
  } else {
    const event = values.source ? null : JSON.parse(await readFile(process.env.GITHUB_EVENT_PATH, 'utf8'));
    const sources = values.source ? [JSON.parse(values.source)] : await sourcesForEvent(client, event, process.env.GITHUB_EVENT_NAME);
    const work = [];
    for (const source of sources) {
      const fingerprint = source.kind === 'comment'
        ? commandFingerprint(event?.comment || await client.request(`${client.root}/issues/comments/${source.comment}`))
        : digest(source);
      if (state.completed[sourceKey(source)] !== fingerprint || state.pending[sourceKey(source)]) work.push({source, fingerprint});
    }
    result = await processReconciliationWork(client, work, state, processSource, {write: values.write, checkpoint});
  }
  if (Array.isArray(result) && result.some(event => event.status === 'pending')) process.exitCode = 1;
  if (values.write && !values.cleanup && Array.isArray(result) && result.some(event => event.status === 'published')) {
    result = {events: result, cleanup: await cleanupProgressionBranches(client, {write: true})};
  }
  } finally {if (!values.verify && !values['verify-pr']) await checkpoint();}
  console.log(JSON.stringify({result, api: apiUsage()}, null, 2));
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY,
    `## MFCP progression\n\n\`\`\`json\n${JSON.stringify(result, null, 2)}\n\`\`\`\n`);
}
