// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT
import {z} from 'zod';
import {DEFAULT_REPOSITORY} from './github.mjs';
import {GROUP_ISSUE_TYPE, TASK_ISSUE_TYPE} from './issue-types.mjs';
import {buildTaskCatalog} from './tasks.mjs';

const userSchema = z.object({
  id: z.number().int().positive(),
  login: z.string().optional(),
  avatar_url: z.string().optional(),
  html_url: z.string().optional(),
  type: z.string().optional(),
});

const labelSchema = z.union([
  z.string(),
  z.object({
    name: z.string(),
    color: z.string().optional(),
  }),
]);

const dependencyRefSchema = z.object({
  number: z.number().int().positive(),
  title: z.string().optional(),
  state: z.enum(['open', 'closed']).optional(),
  state_reason: z.string().nullable().optional(),
});

export const issueSchema = z.object({
  number: z.number().int().positive(),
  title: z.string().optional(),
  body: z.string().nullish(),
  html_url: z.string().optional(),
  url: z.string().optional(),
  state: z.enum(['open', 'closed']),
  state_reason: z.string().nullable(),
  assignees: z.array(userSchema),
  labels: z.array(labelSchema).optional(),
  user: userSchema.nullish(),
  comments: z.number().int().nonnegative().optional(),
  created_at: z.string().optional(),
  updated_at: z.string().optional(),
  closed_at: z.string().nullish(),
  type: z.object({name: z.string()}).nullish(),
  pull_request: z.object({}).optional(),
  parent_issue_url: z.string().nullish(),
  parent_number: z.number().int().positive().nullable().optional(),
  sub_issue_numbers: z.array(z.number().int().positive()).optional(),
  blocked_by: z.array(dependencyRefSchema).optional(),
  blocking: z.array(dependencyRefSchema).optional(),
});

const repoStatsSchema = z.object({
  stargazers_count: z.number().int().nonnegative(),
});

const GRAPHQL_BATCH_SIZE = 40;

async function fetchGitHubJson(url, options = {}) {
  let response;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      response = await fetch(url, {...options, signal: AbortSignal.timeout(30_000)});
    } catch (error) {
      if (attempt === 3) throw error;
      await new Promise(resolve => setTimeout(resolve, 400 * (2 ** attempt)));
      continue;
    }
    if ([500, 502, 503, 504].includes(response.status) && attempt < 3) {
      await response.arrayBuffer().catch(() => {});
      await new Promise(resolve => setTimeout(resolve, 400 * (2 ** attempt)));
      continue;
    }
    break;
  }
  return response;
}

export function parseParentIssueNumber(parentIssueUrl) {
  if (!parentIssueUrl) return null;
  const match = /\/issues\/(\d+)\/?$/.exec(String(parentIssueUrl));
  return match ? Number(match[1]) : null;
}

function normalizeGraphqlDependency(node) {
  if (!node || typeof node.number !== 'number') return null;
  const state = typeof node.state === 'string' ? node.state.toLowerCase() : 'open';
  const reason = typeof node.stateReason === 'string' ? node.stateReason.toLowerCase() : null;
  return {
    number: node.number,
    title: typeof node.title === 'string' ? node.title : undefined,
    state: state === 'closed' ? 'closed' : 'open',
    state_reason: reason,
  };
}

export async function loadIssueRelations(issueNumbers, {
  token = process.env.GITHUB_TOKEN,
  repository = DEFAULT_REPOSITORY,
  fetchImpl = fetchGitHubJson,
} = {}) {
  const relations = new Map();
  if (!token || !issueNumbers.length) return relations;
  const [owner, name] = repository.split('/');
  if (!owner || !name) return relations;

  const unique = [...new Set(issueNumbers.filter(n => Number.isInteger(n) && n > 0))];
  const headers = {
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
    'X-GitHub-Api-Version': '2022-11-28',
  };

  for (let start = 0; start < unique.length; start += GRAPHQL_BATCH_SIZE) {
    const chunk = unique.slice(start, start + GRAPHQL_BATCH_SIZE);
    const fields = chunk.map(num => `i${num}: issue(number: ${num}) {
      number
      parent { number }
      subIssues(first: 50) { nodes { number } }
      blockedBy(first: 20) { nodes { number title state stateReason } }
      blocking(first: 20) { nodes { number title state stateReason } }
    }`).join('\n');
    const query = `query($owner: String!, $name: String!) {
      repository(owner: $owner, name: $name) {
        ${fields}
      }
    }`;
    const response = await fetchImpl('https://api.github.com/graphql', {
      method: 'POST',
      headers,
      body: JSON.stringify({query, variables: {owner, name}}),
    });
    if (!response.ok) throw new Error(`Cannot load issue relations: GitHub GraphQL returned HTTP ${response.status}.`);
    const payload = await response.json();
    const repoNode = payload?.data?.repository;
    if (!repoNode) continue;
    for (const num of chunk) {
      const node = repoNode[`i${num}`];
      if (!node) continue;
      relations.set(num, {
        parent_number: typeof node.parent?.number === 'number' ? node.parent.number : null,
        sub_issue_numbers: (node.subIssues?.nodes ?? []).map(sub => sub?.number).filter(n => typeof n === 'number'),
        blocked_by: (node.blockedBy?.nodes ?? []).map(normalizeGraphqlDependency).filter(Boolean),
        blocking: (node.blocking?.nodes ?? []).map(normalizeGraphqlDependency).filter(Boolean),
      });
    }
  }
  return relations;
}

export async function loadOpenBlockers(issueNumber, {
  token = process.env.GITHUB_TOKEN,
  repository = DEFAULT_REPOSITORY,
  fetchImpl = fetchGitHubJson,
} = {}) {
  const relations = await loadIssueRelations([issueNumber], {token, repository, fetchImpl});
  const entry = relations.get(issueNumber);
  if (!entry) return [];
  return (entry.blocked_by ?? []).filter(dep => !(dep.state === 'closed' && dep.state_reason === 'completed'));
}

async function loadIssuesByType(issueType, {headers, repository = DEFAULT_REPOSITORY, allowInvalidType = false}) {
  const issues = [];
  for (let page = 1; ; page++) {
    const url = new URL(`https://api.github.com/repos/${repository}/issues`);
    url.search = new URLSearchParams({
      state: 'all',
      type: issueType,
      sort: 'created',
      direction: 'asc',
      per_page: '100',
      page: String(page),
    });
    const response = await fetchGitHubJson(url, {headers});
    if (allowInvalidType && response.status === 422) return [];
    if (!response.ok) throw new Error(`Cannot load ${issueType} issues: GitHub returned HTTP ${response.status}.`);
    const entries = z.array(issueSchema).parse(await response.json());
    issues.push(...entries);
    if (entries.length < 100) return issues;
  }
}

export async function loadRepositoryStats({token = process.env.GITHUB_TOKEN} = {}) {
  const headers = {Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28'};
  if (token) headers.Authorization = `Bearer ${token}`;
  const url = new URL(`https://api.github.com/repos/${DEFAULT_REPOSITORY}`);
  const response = await fetchGitHubJson(url, {headers});
  if (!response.ok) throw new Error(`Cannot load repository metadata: GitHub returned HTTP ${response.status}.`);
  const data = repoStatsSchema.parse(await response.json());
  return {stars: data.stargazers_count};
}

export async function loadTaskIssues({token = process.env.GITHUB_TOKEN, repository = DEFAULT_REPOSITORY} = {}) {
  const headers = {Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28'};
  if (token) headers.Authorization = `Bearer ${token}`;
  const [tasks, groups] = await Promise.all([
    loadIssuesByType(TASK_ISSUE_TYPE, {headers, repository, allowInvalidType: false}),
    loadIssuesByType(GROUP_ISSUE_TYPE, {headers, repository, allowInvalidType: true}),
  ]);
  const combined = [...tasks, ...groups];
  const relations = await loadIssueRelations(combined.map(issue => issue.number), {token, repository});
  return combined.map(issue => {
    const rel = relations.get(issue.number);
    const parentNumber = rel ? rel.parent_number : (issue.parent_number ?? parseParentIssueNumber(issue.parent_issue_url));
    return {
      ...issue,
      parent_number: parentNumber,
      sub_issue_numbers: rel?.sub_issue_numbers ?? issue.sub_issue_numbers ?? [],
      blocked_by: rel?.blocked_by ?? issue.blocked_by ?? [],
      blocking: rel?.blocking ?? issue.blocking ?? [],
    };
  });
}

export function taskStats(issues) {
  const {stats} = buildTaskCatalog(issues);
  return {
    tasks: stats.total,
    inProgressTasks: stats.claimed,
    completedTasks: stats.completed,
  };
}
