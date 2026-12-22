// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT
import { execFileSync } from 'node:child_process';
import { REPOSITORY_ID } from './github.mjs';
import { isMentor, requireMentor, withMentorSignoffs } from './mentors.mjs';
import { participantPath, participantFilePattern, normalizeProfile, validateProfile, rulesSchema, governanceSchema,
  totals, eligible, activeSettlement, digest, equal, taskMentors } from './profile.mjs';
import { parseCommand, taskSettings } from './commands.mjs';
import { planAssignment } from './assignments.mjs';
import {updateMentorSection, readMentorCommands, assertMentorSection, mergeMentorConfigurations} from './mentor-section.mjs';
import {programYearAt, taskYear} from './program-year.mjs';
import {isTaskIssue} from './issue-types.mjs';
export { parseCommand } from './commands.mjs';

const eventKey = source => `${source.kind}-${source.comment ?? source.pr ?? source.event ?? source.policy}`;
const requireRole = (ids, actor, message) => {if (!ids.includes(actor)) throw new Error(message);};
const recordedTask = (profiles, issue) => profiles.flatMap(record => record.profile.contributions).find(task => task.issue === issue.number);
const recordedYear = task => task ? Number(task.policy.id.split('.')[0]) : undefined;

function level2Reason(threshold) {
  const labels = {
    experience: 'experience',
    tasks: 'accepted tasks',
    pull_requests: 'merged PRs',
    level2_tasks: 'L2+ tasks',
    level3_tasks: 'L3+ tasks',
  };
  const active = Object.entries(threshold)
    .filter(([, required]) => required > 0)
    .map(([key]) => labels[key] ?? key);
  if (!active.length) return 'Annual L2 progression thresholds met.';
  if (active.length === 1) return `Annual ${active[0]} threshold met.`;
  return `Annual ${active.slice(0, -1).join(', ')} and ${active.at(-1)} thresholds met.`;
}

export async function currentRules(client, ref, time, year = programYearAt(time)) {
  const entries = await client.request(`${client.root}/contents/programs/${year}/rules?ref=${ref}`);
  const versions = [];
  for (const entry of entries.filter(e => e.type === 'file' && /^v\d+\.json$/.test(e.name))) {
    const file = await client.file(entry.path, ref);
    const rules = rulesSchema.parse(file.value);
    if (rules.year !== year || rules.id !== `${year}.${entry.name.slice(0, -5)}`) throw new Error('Rule filename and identity disagree.');
    if (Date.parse(rules.effective_at) <= Date.parse(time)) versions.push({rules, sha: file.sha});
  }
  versions.sort((a, b) => Date.parse(b.rules.effective_at) - Date.parse(a.rules.effective_at));
  if (!versions.length) throw new Error(`No effective rules for ${year}.`);
  if (versions[1]?.rules.effective_at === versions[0].rules.effective_at) throw new Error('Ambiguous effective rule versions.');
  const governance = governanceSchema.parse((await client.file(`programs/${year}/governance.json`, ref)).value);
  return {...versions[0], governance};
}

const profileSnapshots = new WeakMap();
export async function readProfiles(client, ref) {
  if (!/^[a-f0-9]{40}$/.test(ref ?? '')) return fetchProfiles(client, ref);
  if (!profileSnapshots.has(client)) profileSnapshots.set(client, new Map());
  const snapshots = profileSnapshots.get(client);
  if (!snapshots.has(ref)) snapshots.set(ref, fetchProfiles(client, ref).catch(error => {snapshots.delete(ref); throw error;}));
  return structuredClone(await snapshots.get(ref));
}

async function fetchProfiles(client, ref) {
  const tree = await client.request(`${client.root}/git/trees/${ref}?recursive=1`);
  if (tree.truncated) throw new Error('Incomplete repository tree.');
  const profiles = [];
  for (const file of tree.tree.filter(e => /^participants\/[a-z0-9-]+\.json$/.test(e.path))) {
    if (file.mode !== '100644') throw new Error('Participant records must be regular files.');
    const value = await client.file(file.path, ref);
    profiles.push({path: file.path, profile: normalizeProfile(value.value, file.path)});
  }
  if (new Set(profiles.map(p => p.profile.github_id)).size !== profiles.length) throw new Error('Duplicate participant identities.');
  return profiles;
}

const isSeniorContributor = (profiles, userId) =>
  Array.isArray(profiles) && profiles.some(p => p.profile.github_id === userId && p.profile.level >= 3);

async function readComment(client, source, slug, profiles = null) {
  const comment = await client.request(`${client.root}/issues/comments/${source.comment}`);
  if (comment.issue_url !== `https://api.github.com/${client.root}/issues/${source.issue}`) throw new Error('Comment does not belong to the source issue.');
  const command = parseCommand(comment.body, slug);
  if (!command || comment.user.type !== 'User') throw new Error('Expected a human-authored command.');
  const allowedForSenior = ['configure', 'assign', 'settle'].includes(command.action);
  if (!(allowedForSenior && isSeniorContributor(profiles, comment.user.id))) {
    await requireMentor(comment.user);
  }
  if (comment.created_at !== comment.updated_at) throw new Error('Commands are immutable; post a new comment instead of editing.');
  return {command, proof: {source, actor: comment.user.id, at: comment.created_at,
    digest: digest(comment.body), details: JSON.stringify(command.data)}, comment};
}

export async function validateMentorConfiguration(client, issue, profiles, read, ref) {
  if (!isTaskIssue(issue)) throw new Error('Set the native issue type to Task before configuring a mentor.');
  taskYear(issue, {at: read.proof.at, recordedYear: recordedYear(recordedTask(profiles, issue)), required: false});
  const {governance} = await currentRules(client, ref, read.proof.at);
  const name = read.command.data.mentor;
  const record = profiles.find(p => /^\d+$/.test(name)
    ? p.profile.github_id === Number(name)
    : p.profile.github_login.toLowerCase() === name.replace(/^@/, '').toLowerCase());
  if (!record) throw new Error('The specified mentor must be registered.');
  const mentor = await client.request(`users/${encodeURIComponent(record.profile.github_login)}`);
  if (mentor.id !== record.profile.github_id) throw new Error('Mentor registration no longer matches GitHub.');
  const actorIsMentor = await isMentor(read.comment.user);
  if (!actorIsMentor) {
    if (!isSeniorContributor(profiles, read.proof.actor)) {
      throw new Error('Only active mentors or L3/L4 contributors may configure a mentor.');
    }
    if (issue.user?.id !== read.proof.actor) {
      throw new Error('L3/L4 contributors can only configure mentors on issues they created.');
    }
  }
  const targetIsMentor = await isMentor(mentor);
  if (!targetIsMentor) {
    const selfAssignBySeniorCreator =
      isSeniorContributor(profiles, read.proof.actor) &&
      issue.user?.id === read.proof.actor &&
      mentor.id === read.proof.actor;
    if (!selfAssignBySeniorCreator) {
      throw new Error('The specified mentor must be an active member of missionhub-oss/mentors or the L3/L4 issue creator.');
    }
  }
  if (issue.assignees.some(assignee => assignee.id === mentor.id)) throw new Error('The task contributor and mentor must be different people.');
  return {mentor: withMentorSignoffs(mentor, governance, {required: targetIsMentor}), proof: read.proof, commandUrl: read.comment.html_url};
}

export async function readIssueMentors(client, issue, profiles, ref, slug, {required = true} = {}) {
  const links = readMentorCommands(issue.body, {required});
  if (!links.length) return [];
  const repo = await client.metadata();
  const configurations = [];
  for (const link of links) {
    const url = new URL(link);
    const match = /^#issuecomment-([1-9][0-9]*)$/.exec(url.hash);
    if (url.origin !== 'https://github.com' || url.pathname !== `/${repo.full_name}/issues/${issue.number}` || url.search || !match) throw new Error('Mentor configuration must link to a command on this issue.');
    const read = await readComment(client, {kind: 'comment', issue: issue.number, comment: Number(match[1])}, slug, profiles);
    if (read.command.action !== 'configure') throw new Error('Expected a mentor configuration command.');
    configurations.push(await validateMentorConfiguration(client, issue, profiles, read, ref));
  }
  return mergeMentorConfigurations(configurations);
}

function assertRecordedMentors(configurations, task) {
  for (const recorded of task ? taskMentors(task) : []) {
    if (!configurations.some(configuration => configuration.mentor.id === recorded.mentor_id && equal(configuration.proof, recorded.configuration))) {
      throw new Error('Recorded mentor authorization changed or disappeared.');
    }
  }
}

export function selectTaskMentor(configurations, mentorId, at, task) {
  assertRecordedMentors(configurations, task);
  const configuration = configurations.find(record => record.mentor.id === mentorId);
  if (!configuration || Date.parse(configuration.proof.at) > Date.parse(at)) throw new Error('Task approval requires a previously configured mentor.');
  return configuration;
}

export function settlementCommandCandidates(comments, slug) {
  return comments.filter(comment => {
    if (comment.user.type !== 'User' || comment.created_at !== comment.updated_at) return false;
    try {return parseCommand(comment.body, slug)?.action === 'settle';} catch {return false;}
  });
}

async function evidenceComment(client, url, action, candidate, level, governance, ref, slug) {
  const parsed = new URL(url);
  const repo = await client.metadata();
  const match = /^\/([^/]+)\/([^/]+)\/issues\/([1-9][0-9]*)$/.exec(parsed.pathname);
  const commentMatch = /^#issuecomment-([1-9][0-9]*)$/.exec(parsed.hash);
  if (parsed.origin !== 'https://github.com' || !match || `${match[1]}/${match[2]}` !== repo.full_name || !commentMatch) {
    throw new Error('Approval must link to an issue comment in this repository.');
  }
  const data = await readComment(client, {kind: 'comment', issue: Number(match[3]), comment: Number(commentMatch[1])}, slug);
  if (data.command.action !== action || data.command.data.participant.toLowerCase() !== candidate.github_login.toLowerCase() ||
      data.command.data.level !== level || data.proof.actor === candidate.github_id) throw new Error('Approval scope or author mismatch.');
  if (action === 'interview') requireRole(governance.interviewers, data.proof.actor, 'Unauthorized interviewer.');
  if (action === 'recommend') {
    const profiles = await readProfiles(client, ref);
    if (!profiles.some(p => p.profile.github_id === data.proof.actor && p.profile.level >= 3)) throw new Error('Recommendations require a registered L3/L4 contributor.');
  }
  return data.proof;
}

const TRAILER_LINE = /^[A-Za-z][A-Za-z0-9-]*:\s+\S/;
const isTrailerParagraph = paragraph => {
  const lines = paragraph.split('\n').filter(line => line.length > 0);
  return lines.length > 0 && TRAILER_LINE.test(lines[0]) &&
    lines.every(line => TRAILER_LINE.test(line) || /^[ \t]+\S/.test(line));
};

function normalizeTrailingTrailers(message) {
  const paragraphs = String(message ?? '').replace(/\r\n/g, '\n').trimEnd().split(/\n{2,}/);
  let start = paragraphs.length;
  while (start > 1 && isTrailerParagraph(paragraphs[start - 1])) start -= 1;
  if (start >= paragraphs.length - 1) return message;
  return `${[...paragraphs.slice(0, start), paragraphs.slice(start).join('\n')].join('\n\n')}\n`;
}

export function signoffs(message) {
  const trailers = execFileSync('git', ['interpret-trailers', '--parse'],
    {input: normalizeTrailingTrailers(message), encoding: 'utf8'});
  return trailers.split('\n').filter(line => line.toLowerCase().startsWith('signed-off-by:'))
    .map(line => line.slice(line.indexOf(':') + 1).trim().toLowerCase());
}

export function issueProjectLabel(issue) {
  const labels = (issue?.labels ?? [])
    .map(label => (typeof label === 'string' ? label : label?.name))
    .filter(name => typeof name === 'string' && name.startsWith('project/'));
  if (labels.length > 1) throw new Error('Task issue must have at most one project label.');
  return labels[0] ?? null;
}

export function acceptanceCriteria(rules, projectLabel) {
  const overrides = projectLabel ? rules?.project_acceptance?.[projectLabel] : null;
  return {
    require_dco: overrides?.require_dco ?? true,
    require_pr_author: overrides?.require_pr_author ?? true,
    require_all_patch_authors: overrides?.require_all_patch_authors ?? true,
  };
}

export function verifySettlementSignoffs(commits, participantIds, mentors, criteria = {}) {
  const requireDco = criteria.require_dco ?? true;
  const requireAllPatchAuthors = criteria.require_all_patch_authors ?? true;
  const eligibleMentors = mentors.filter(mentor => !participantIds.includes(mentor.id));
  const patchCommits = commits.filter(commit => !(Array.isArray(commit.parents) && commit.parents.length > 1));
  if (!patchCommits.length) throw new Error('Upstream PR has no patch commits.');
  let participantPatchCount = 0;
  for (const commit of patchCommits) {
    const isParticipant = participantIds.includes(commit.author?.id);
    if (isParticipant) participantPatchCount += 1;
    if (requireAllPatchAuthors && !isParticipant) {
      throw new Error('Every patch commit needs an attributable author and the matching author DCO sign-off.');
    }
    if (requireDco && (requireAllPatchAuthors || isParticipant)) {
      const trailers = signoffs(commit.commit.message);
      const author = `${commit.commit.author.name} <${commit.commit.author.email}>`.toLowerCase();
      if (!trailers.includes(author)) {
        throw new Error('Every patch commit needs an attributable author and the matching author DCO sign-off.');
      }
    }
  }
  if (!participantPatchCount) {
    throw new Error('Upstream PR must contain at least one patch commit authored by a task assignee.');
  }
  if (!eligibleMentors.length) throw new Error('Settlement requires a configured independent mentor.');
  return eligibleMentors;
}

async function verifyUpstream(client, url, participantIds, mentors, rules, projectLabel = null) {
  const parsed = new URL(url);
  const match = /^\/([^/]+)\/([^/]+)\/pull\/([1-9][0-9]*)\/?$/.exec(parsed.pathname);
  if (parsed.origin !== 'https://github.com' || !match || parsed.search || parsed.hash) throw new Error('Use the canonical upstream pull request URL.');
  const repository = `${match[1]}/${match[2]}`;
  if (!rules.upstream_repositories.includes(repository)) throw new Error('Upstream repository is not allowed by the annual rules.');
  const criteria = acceptanceCriteria(rules, projectLabel);
  const number = Number(match[3]);
  const pr = await client.request(`repos/${repository}/pulls/${number}`);
  const upstreamRepo = await client.request(`repos/${repository}`);
  if (!pr.merged || !pr.merge_commit_sha || pr.base.ref !== upstreamRepo.default_branch ||
      (criteria.require_pr_author && !participantIds.includes(pr.user.id))) {
    throw new Error('PR must be merged to upstream default branch and authored by a task assignee.');
  }
  const commits = await client.list(`repos/${repository}/pulls/${number}/commits`);
  if (!commits.length || commits.length !== pr.commits) throw new Error('Incomplete upstream commit list.');
  return {mentors: verifySettlementSignoffs(commits, participantIds, mentors, criteria),
    upstream: {repository, number, author: pr.user.id, merge_commit: pr.merge_commit_sha,
      merged_at: pr.merged_at, commits: commits.map(c => c.sha), url: pr.html_url}};
}

export async function hasPendingReversal(client, participantIds, slug) {
  const prs = await client.list(`${client.root}/pulls?state=open`);
  return prs.some(pr => {
    if (pr.user.login !== `${slug}[bot]`) return false;
    const match = /^progress\/review\/reopened-(\d+(?:\+\d+)*)-/.exec(pr.head.ref);
    return match && match[1].split('+').some(id => participantIds.includes(Number(id)));
  });
}

export function isParticipantRename(pr, files) {
  const [file] = files;
  return files.length === 1 && file.status === 'renamed' && file.filename === participantPath(pr.user.login) &&
    participantFilePattern.test(file.previous_filename ?? '');
}

async function verifyTaskSettlement(client, issue, profiles, recipients, settings, proof, urls, ref, slug) {
  const {participant_ids: ids} = settings;
  const recorded = profiles.flatMap(({profile}) => profile.contributions.filter(c => c.issue === issue.number)
    .map(contract => ({profile, contract})));
  const task = recorded[0]?.contract;
  for (const {profile, contract} of recorded) {
    if (!ids.includes(profile.github_id) || contract.settlements.some(s => !equal(s.participant_ids ?? [profile.github_id], ids))) {
      throw new Error('Issue assignees differ from the recorded task owners.');
    }
    if (contract.difficulty !== settings.difficulty || recordedYear(contract) !== settings.year ||
        !equal(contract.policy, task.policy) || contract.points !== task.points) throw new Error('Issue fields differ from the recorded task rules.');
  }
  if (ids.includes(proof.actor)) throw new Error('A contributor cannot settle their own task.');
  if (recorded.some(({profile, contract}) => activeSettlement(profile, contract))) return null;
  if (issue.state === 'closed' && issue.state_reason !== 'completed') throw new Error('Reopen tasks closed as Not planned before requesting settlement.');
  const events = await client.list(`${client.root}/issues/${issue.number}/events`);
  if (events.some(event => event.event === 'reopened' && Date.parse(event.created_at) >= Date.parse(proof.at))) {
    throw new Error('Post a new settlement command after the latest reopen event.');
  }
  if (events.some(event => ['assigned', 'unassigned'].includes(event.event) && Date.parse(event.created_at) > Date.parse(proof.at))) {
    throw new Error('Post a new settlement command after changing the task assignees.');
  }
  if (await hasPendingReversal(client, ids, slug)) throw new Error('Resolve pending reversals before settlement.');
  for (const {profile} of recipients) {
    const lastAdjustment = task && profile.adjustments.filter(a => a.contribution_id === task.id).at(-1);
    const reversal = lastAdjustment && await client.request(`${client.root}/pulls/${lastAdjustment.review_pr}`);
    if (reversal && (!reversal.merged_at || Date.parse(proof.at) <= Date.parse(reversal.merged_at))) throw new Error('Post a new settlement command after the reversal PR merges.');
  }
  const configurations = await readIssueMentors(client, issue, profiles, ref, slug);
  assertMentorSection(issue.body, configurations);
  for (const {contract} of recorded) assertRecordedMentors(configurations, contract);
  let mentors = configurations.filter(record => Date.parse(record.proof.at) <= Date.parse(proof.at))
    .map(record => record.mentor).filter(mentor => !ids.includes(mentor.id));
  if (!mentors.length) throw new Error('Configure an independent mentor before requesting settlement.');
  const actingMentor = mentors.find(mentor => mentor.id === proof.actor);
  if (!actingMentor) throw new Error('Only a configured independent mentor can settle this task.');
  let contractRules;
  if (task) {
    const [year, version] = task.policy.id.split('.');
    const contract = await client.file(`programs/${year}/rules/${version}.json`, ref);
    if (contract.sha !== task.policy.sha) throw new Error('Published task rules were modified.');
    contractRules = {rules: rulesSchema.parse(contract.value), sha: contract.sha};
  } else contractRules = await currentRules(client, ref, proof.at, settings.year);
  const projectLabel = urls.length ? issueProjectLabel(issue) : null;
  const prs = [];
  for (const url of urls) {
    const verified = await verifyUpstream(client, url, ids, mentors, contractRules.rules, projectLabel);
    mentors = verified.mentors;
    prs.push(verified.upstream);
  }
  if (prs.some(pr => Date.parse(pr.merged_at) > Date.parse(proof.at))) throw new Error('Settlement must occur after upstream merge.');
  const used = new Set(profiles.flatMap(p => p.profile.contributions.flatMap(c => activeSettlement(p.profile, c)?.upstream.map(pr => `${pr.repository}#${pr.number}`) ?? [])));
  for (const pr of prs) {
    const id = `${pr.repository}#${pr.number}`;
    if (used.has(id)) throw new Error('Upstream PR already credited.');
    used.add(id);
  }
  const configuration = selectTaskMentor(configurations, actingMentor.id, proof.at, task);
  return {configuration, policy: {id: contractRules.rules.id, sha: contractRules.sha},
    configurations, prs, points: task?.points ?? contractRules.rules.points[settings.difficulty]};
}

export function recordTaskSettlement(after, issue, settings, settlement, key, proof) {
  const {configuration, configurations, policy, prs, points} = settlement;
  let task = after.contributions.find(c => c.issue === issue.number);
  if (!task) {
    task = {id: `task-${issue.number}`, issue: issue.number, participant_id: after.github_id,
      mentor_id: configuration.mentor.id, difficulty: settings.difficulty,
      policy, points,
      configuration: configuration.proof, stages: [], settlements: []};
    after.contributions.push(task);
  }
  task.mentors = configurations.map(record => ({mentor_id: record.mentor.id, configuration: record.proof}));
  task.settlements.push({id: key, proof, mentor_id: configuration.mentor.id, upstream: prs, points,
    ...(settings.participant_ids.length > 1 && {participant_ids: settings.participant_ids})});
}

export async function buildProposal(client, source, ref, {slug, reviewPr = null, now = new Date().toISOString()} = {}) {
  const profiles = await readProfiles(client, ref);
  let selected, recipients, proof, action, data, issue, settings, commandSource, activeRules;
  if (source.kind === 'comment') {
    const read = await readComment(client, source, slug, profiles);
    ({action, data} = read.command);
    proof = read.proof;
    if (action === 'stage') {
      if (profiles.some(({profile}) => profile.contributions.some(task => task.stages.some(stage => equal(stage.proof, proof))))) return null;
      throw new Error('Use settle <upstream-pr-url> to validate, award experience and close the task.');
    }
    if (['endorse', 'interview', 'recommend'].includes(action)) {
      const candidate = profiles.find(p => p.profile.github_login.toLowerCase() === data.participant.toLowerCase());
      if (!candidate) throw new Error('The candidate must be registered.');
      const {governance} = await currentRules(client, ref, proof.at);
      await evidenceComment(client, read.comment.html_url, action, candidate.profile, data.level, governance, ref, slug);
      return {mode: 'evidence', action, participant: candidate.profile.github_login, source};
    }
    issue = await client.request(`${client.root}/issues/${source.issue}`);
    if (action === 'assign') return planAssignment(client, issue, profiles, data.assignees, proof);
    if (action === 'configure') {
      const configuration = await validateMentorConfiguration(client, issue, profiles, read, ref);
      const mentors = mergeMentorConfigurations(await readIssueMentors(client, issue, profiles, ref, slug, {required: false}), configuration);
      assertRecordedMentors(mentors, recordedTask(profiles, issue));
      return {mode: 'native', action, mentor: configuration.mentor.login, issue: issue.number,
        mentors, mentorCommands: readMentorCommands(issue.body, {required: false}),
        body: updateMentorSection(issue.body, mentors), commandDigest: proof.digest, source};
    }
    if (action === 'settle') {
      commandSource = source;
      settings = taskSettings(issue, {at: proof.at, recordedYear: recordedYear(recordedTask(profiles, issue))});
      recipients = settings.participant_ids.map(id => {
        const record = profiles.find(p => p.profile.github_id === id);
        if (!record) throw new Error(`Assignee ${id} is not registered.`);
        return record;
      });
    } else selected = profiles.find(p => p.profile.github_login.toLowerCase() === data.participant.toLowerCase());
  } else if (source.kind === 'registration') {
    const pr = await client.request(`${client.root}/pulls/${source.pr}`);
    const repo = await client.metadata();
    if (!pr.merged || pr.base.ref !== repo.default_branch || !pr.head.repo?.fork || pr.head.repo.id === repo.id) throw new Error('Expected a merged registration from a fork.');
    const files = await client.list(`${client.root}/pulls/${source.pr}/files`);
    if (isParticipantRename(pr, files)) return null;
    if (files.length !== 1 || !['added', 'modified'].includes(files[0].status) || files[0].filename !== participantPath(pr.user.login)) throw new Error('Not an initial registration PR.');
    const original = await client.request(`${client.root}/git/blobs/${files[0].sha}`);
    const content = normalizeProfile(JSON.parse(Buffer.from(original.content, 'base64').toString('utf8')), files[0].filename);
    if (content.github_id !== pr.user.id || content.level || content.experience || content.contributions.length || content.promotions.length || content.adjustments.length) throw new Error('Registration PR contains non-initial profile data.');
    selected = profiles.find(p => p.profile.github_id === pr.user.id);
    action = 'register';
    proof = {source, actor: pr.user.id, at: pr.merged_at, digest: digest({pr: pr.number, head: pr.head.sha, merge: pr.merge_commit_sha}),
      details: JSON.stringify({registration_pr: pr.html_url, merge_commit: pr.merge_commit_sha})};
  } else if (source.kind === 'completed') {
    issue = await client.request(`${client.root}/issues/${source.issue}`);
    if (!isTaskIssue(issue) || issue.state !== 'closed' || issue.state_reason !== 'completed') return null;
    const events = await client.list(`${client.root}/issues/${source.issue}/events`);
    const event = events.filter(e => e.event === 'closed').at(-1);
    if (event?.id !== source.event) return null;
    const comments = await client.list(`${client.root}/issues/${source.issue}/comments`);
    const contract = profiles.find(p => p.profile.contributions.some(c => c.issue === source.issue));
    const task = contract?.profile.contributions.find(c => c.issue === source.issue);
    if (task && activeSettlement(contract.profile, task)) return null;
    const candidates = settlementCommandCandidates(comments, slug);
    if (!candidates.length) return null;
    const mentors = await readIssueMentors(client, issue, profiles, ref, slug, {required: false});
    const comment = candidates.findLast(candidate => mentors.some(({mentor, proof}) =>
      mentor.id === candidate.user.id && Date.parse(proof.at) <= Date.parse(candidate.created_at)));
    if (!comment) return null;
    return buildProposal(client, {kind: 'comment', issue: source.issue, comment: comment.id}, ref, {slug, reviewPr});
  } else if (source.kind === 'reopened') {
    issue = await client.request(`${client.root}/issues/${source.issue}`);
    if (issue.state !== 'open' || !isTaskIssue(issue)) return null;
    const events = await client.list(`${client.root}/issues/${source.issue}/events`);
    const event = events.find(e => e.id === source.event && e.event === 'reopened');
    if (!event) throw new Error('Unknown reopen event.');
    if (events.filter(e => e.event === 'reopened').at(-1)?.id !== event.id) return null;
    recipients = profiles.filter(({profile}) => profile.contributions.some(c => {
      const settlement = c.issue === source.issue && activeSettlement(profile, c);
      return settlement && Date.parse(settlement.proof.at) <= Date.parse(event.created_at);
    }));
    if (!recipients.length) return null;
    action = 'revoke';
    proof = {source, actor: event.actor.id, at: event.created_at, digest: digest(event.id), details: JSON.stringify({reason: 'Task reopened; completion must be reviewed.'})};
  } else if (source.kind === 'policy') {
    selected = profiles.find(p => p.profile.github_id === source.participant);
    if (!selected) throw new Error('Contributor is not registered.');
    if (selected.profile.level !== 1) return null;
    activeRules = await currentRules(client, ref, now);
    if (activeRules.rules.id !== source.policy) return null;
    if (!eligible(selected.profile, activeRules.rules.level2)) return null;
    if (await hasPendingReversal(client, [selected.profile.github_id], slug)) return null;
    action = 'reevaluate';
    const effectiveAt = selected.profile.updated_at &&
      Date.parse(selected.profile.updated_at) > Date.parse(activeRules.rules.effective_at)
      ? selected.profile.updated_at
      : activeRules.rules.effective_at;
    const summary = totals(selected.profile);
    proof = {
      source,
      actor: selected.profile.github_id,
      at: effectiveAt,
      digest: digest({policy: {id: activeRules.rules.id, sha: activeRules.sha}, participant: selected.profile.github_id, totals: summary}),
      details: JSON.stringify({policy: activeRules.rules.id, sha: activeRules.sha, totals: summary}),
    };
  } else throw new Error('Unsupported source.');
  if (!recipients) {
    if (!selected) throw new Error('Contributor is not registered.');
    recipients = [selected];
  }
  const key = eventKey(source);
  if (recipients.every(({profile: before}) => equal(before.last_event, source) || before.promotions.some(p => p.id === key || p.id === `${key}-level2`) || before.adjustments.some(a => a.id === key) ||
      before.contributions.some(c => c.configuration.source.comment === source.comment && source.kind === 'comment' ||
        c.stages.some(s => equal(s.proof.source, source)) || c.settlements.some(s => s.id === key)))) return null;
  const {rules, sha, governance} = activeRules ?? await currentRules(client, ref, proof.at);
  const policy = {id: rules.id, sha};
  if (issue?.pull_request) throw new Error('Use an issue for contribution commands.');
  let settlement;
  if (action === 'settle') {
    settlement = await verifyTaskSettlement(client, issue, profiles, recipients, settings, proof, data.pull_requests, ref, slug);
    if (!settlement) return null;
  }
  const changes = [];
  const mode = ['revoke', 'promote'].includes(action) || recipients.some(({profile}) => profile.level >= 3) ? 'review' : 'auto';
  for (const {path, profile: before} of recipients) {
    const after = structuredClone(before);
    if (action === 'settle') {
      recordTaskSettlement(after, issue, settings, settlement, key, proof);
    } else if (action === 'register') {
      if (after.level >= 1) return null;
      after.promotions.push({id: key, from: 0, to: 1, policy, proof, reason: 'Identity registration PR merged.', evidence: [], review_pr: null});
      after.level = 1;
    } else if (action === 'revoke') {
      const task = after.contributions.find(c => c.issue === issue.number);
      const settled = activeSettlement(after, task);
      if (!settled) return null;
      after.adjustments.push({id: key, contribution_id: task.id, settlement_id: settled.id,
        points: settled.points, proof, review_pr: reviewPr});
    } else if (action === 'promote') {
      requireRole(governance.maintainers, proof.actor, 'Only maintainers can initiate a high-level promotion.');
      if (proof.actor === before.github_id || data.level !== before.level + 1) throw new Error('Promotion needs an independent initiator and the next level.');
      if (await hasPendingReversal(client, [before.github_id], slug)) throw new Error('Resolve pending reversals first.');
      if (data.level === 3 && !eligible(before, rules.level3)) throw new Error('L3 quantitative prerequisites are incomplete.');
      const evidence = [await evidenceComment(client, data.mentor_comment, 'endorse', before, data.level, governance, ref, slug)];
      if (data.level === 3) {
        if (!data.interview_comment) throw new Error('Interview evidence is required.');
        evidence.push(await evidenceComment(client, data.interview_comment, 'interview', before, 3, governance, ref, slug));
        if (evidence[0].actor === evidence[1].actor) throw new Error('Mentor and interviewer must be different people.');
      } else {
        const recommendations = [];
        for (const url of data.recommendations) recommendations.push(await evidenceComment(client, url, 'recommend', before, 4, governance, ref, slug));
        if (new Set(recommendations.map(p => p.actor)).size < rules.level4_recommendations) throw new Error('Independent recommendations are incomplete.');
        evidence.push(...recommendations);
      }
      after.promotions.push({id: key, from: before.level, to: data.level, policy, proof,
        reason: data.summary, evidence, review_pr: reviewPr});
      after.level = data.level;
    }
    after.experience = totals(after).experience;
    if (action !== 'revoke' && after.level === 1 && eligible(after, rules.level2) &&
        (action === 'settle' || !await hasPendingReversal(client, [before.github_id], slug))) {
      after.promotions.push({id: `${key}-level2`, from: 1, to: 2, policy, proof,
        reason: level2Reason(rules.level2), evidence: [], review_pr: null});
      after.level = 2;
    }
    after.last_event = source;
    after.updated_at = proof.at;
    validateProfile(after, path);
    changes.push({path, before, after});
  }
  const ids = changes.map(({before}) => before.github_id).sort((a, b) => a - b);
  return {changes, source, commandSource, mode, action, policy, governance,
    approvals: action === 'promote' ? rules.review_approvals : 1,
    branch: `progress/${mode}/${action === 'revoke' ? 'reopened' : action}-${ids.join('+')}-${key}`};
}

export async function requireReviews(client, pr, proposal) {
  const latest = new Map();
  for (const review of await client.list(`${client.root}/pulls/${pr.number}/reviews`)) {
    if (['APPROVED', 'CHANGES_REQUESTED', 'DISMISSED'].includes(review.state)) latest.set(review.user.id, review);
  }
  const allowed = proposal.action === 'promote' ? proposal.governance.reviewers : proposal.governance.maintainers;
  if ([...latest.values()].some(r => allowed.includes(r.user.id) && r.state === 'CHANGES_REQUESTED')) throw new Error('Changes have been requested.');
  const approvals = [...latest.values()].filter(r => allowed.includes(r.user.id) && !proposal.changes.some(c => c.before.github_id === r.user.id) &&
    r.state === 'APPROVED' && r.commit_id === pr.head.sha);
  let authorized = 0;
  for (const approval of approvals) if (await isMentor(approval.user)) authorized++;
  if (authorized < proposal.approvals) throw new Error('Independent Mentor Team approvals for the current PR revision are incomplete.');
}

export async function verifyProfileChanges(client, files, head, base, {slug, mode, reviewPr}) {
  if (!files?.length || files.some(f => f.status !== 'modified' || !participantFilePattern.test(f.filename))) {
    throw new Error('Progression updates must modify existing participant files.');
  }
  const candidates = new Map();
  for (const {filename} of files) {
    candidates.set(filename, validateProfile((await client.file(filename, head)).value, filename));
  }
  const source = candidates.values().next().value.last_event;
  const proposal = await buildProposal(client, source, base, {slug, reviewPr});
  if (proposal?.mode !== mode || proposal.changes.length !== files.length ||
      !proposal.changes.every(change => equal(change.after, candidates.get(change.path)))) {
    throw new Error('Proposal is stale or differs from verified evidence.');
  }
  return proposal;
}

export async function verifyReview(client, pr) {
  const slug = process.env.MFCP_APP_SLUG;
  const repo = await client.metadata();
  if (!slug || pr.user.login !== `${slug}[bot]` || pr.head.repo?.id !== REPOSITORY_ID || pr.base.ref !== repo.default_branch) throw new Error('Unexpected progression PR origin.');
  const files = await client.list(`${client.root}/pulls/${pr.number}/files`);
  if (files.length !== pr.changed_files) throw new Error('Incomplete progression PR file list.');
  const proposal = await verifyProfileChanges(client, files, pr.head.sha, await client.head(), {slug, mode: 'review', reviewPr: pr.number});
  await requireReviews(client, pr, proposal);
  return proposal;
}
