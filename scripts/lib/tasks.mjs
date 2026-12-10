// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
服务端任务目录：把 GitHub Task Issue 解析成任务字段，并把正文渲染成安全的 HTML。
解析规则在 shared/task-issue.mjs，浏览器实时同步复用同一份，避免两边规则漂移。
调用示例：
  import {buildTaskCatalog} from './tasks.mjs'
  const catalog = buildTaskCatalog(issues, {rules, repositoryUrl, knownUsers})
  // catalog.items / catalog.stats / catalog.projectStats / catalog.facets
*/

import {Marked} from 'marked';
import sanitizeHtml from 'sanitize-html';
import {isTaskIssue} from './issue-types.mjs';
import {projects as knownProjects} from '../../site/content.mjs';
import {
  TASK_TOPIC_TAGS,
  classifyTaskStatus,
  cleanTaskTitle,
  extractLevel,
  extractMentors,
  extractObjectives,
  extractProjects,
  extractSummary,
  extractTaskTags,
  extractYear,
  knownProjectIds,
  parseTaskIssue as parseTaskFields,
} from '../../shared/task-issue.mjs';

export {
  TASK_TOPIC_TAGS,
  classifyTaskStatus,
  cleanTaskTitle,
  extractLevel,
  extractMentors,
  extractObjectives,
  extractProjects,
  extractSummary,
  extractTaskTags,
  extractYear,
};

const markdown = new Marked({gfm: true, breaks: false});

const sanitizeOptions = {
  allowedTags: [
    'h2', 'h3', 'h4', 'h5', 'h6',
    'p', 'br', 'hr',
    'ul', 'ol', 'li',
    'blockquote', 'pre', 'code',
    'strong', 'em', 'del', 's', 'b', 'i', 'sub', 'sup',
    'a', 'table', 'thead', 'tbody', 'tr', 'th', 'td',
    'details', 'summary', 'input',
  ],
  allowedAttributes: {
    a: ['href', 'title', 'target', 'rel'],
    code: ['class'],
    th: ['align'],
    td: ['align'],
    input: ['type', 'checked', 'disabled'],
  },
  allowedSchemes: ['https', 'http', 'mailto'],
  allowProtocolRelative: false,
  transformTags: {
    h1: 'h2',
    a: (tagName, attribs) => ({tagName, attribs: {...attribs, target: '_blank', rel: 'noopener noreferrer'}}),
    input: (tagName, attribs) => {
      if (attribs.type !== 'checkbox') return {tagName: 'span', attribs: {}};
      const next = {type: 'checkbox', disabled: 'disabled'};
      if ('checked' in attribs) next.checked = 'checked';
      return {tagName, attribs: next};
    },
  },
};

export function renderTaskBody(body) {
  if (!body) return '';
  const cleaned = body.replace(/<!--[\s\S]*?-->/g, '').trim();
  if (!cleaned) return '';
  return sanitizeHtml(markdown.parse(cleaned), sanitizeOptions);
}

export function parseTaskIssue(issue, {rules, repositoryUrl = 'https://github.com/missionhub-oss/mfcp', knownUsers = new Map()} = {}) {
  const fields = parseTaskFields(issue, {rulesPoints: rules?.points, repositoryUrl, knownUsers});
  return {...fields, bodyHtml: renderTaskBody(issue.body ?? '')};
}

export function buildTaskCatalog(issues, options = {}) {
  const seen = new Map();
  for (const issue of issues) {
    if (!isTaskIssue(issue)) continue;
    seen.set(issue.number, issue);
  }
  const items = [...seen.values()]
    .map(issue => parseTaskIssue(issue, options))
    .sort((a, b) => b.number - a.number);

  const stats = {
    total: items.length,
    available: items.filter(item => item.status === 'available').length,
    claimed: items.filter(item => item.status === 'claimed').length,
    completed: items.filter(item => item.status === 'completed').length,
    closed: items.filter(item => item.status === 'closed').length,
  };

  const years = [...new Set(items.map(item => item.year).filter(year => year !== null))].sort((a, b) => b - a);
  const levels = [1, 2, 3, 4];
  const projectCounts = Object.fromEntries(knownProjectIds.map(id => [
    id,
    items.filter(item => item.projects.includes(id)).length,
  ]));
  const tagFacetMap = new Map();
  for (const item of items) {
    for (const tag of item.tagDetails ?? []) {
      if (!tagFacetMap.has(tag.id)) tagFacetMap.set(tag.id, {id: tag.id, label: tag.label, count: 0});
      tagFacetMap.get(tag.id).count += 1;
    }
  }
  const tags = [...tagFacetMap.values()].sort((a, b) => b.count - a.count || a.id.localeCompare(b.id, 'en'));
  const projectStats = Object.fromEntries(knownProjectIds.map(id => {
    const projectItems = items.filter(item => item.projects.includes(id));
    return [id, {
      total: projectItems.length,
      available: projectItems.filter(item => item.status === 'available').length,
      claimed: projectItems.filter(item => item.status === 'claimed').length,
      completed: projectItems.filter(item => item.status === 'completed').length,
    }];
  }));

  return {
    items,
    stats,
    projectStats,
    facets: {
      years,
      levels,
      projects: knownProjects.map(project => ({...project, count: projectCounts[project.id] ?? 0})),
      tags,
    },
  };
}
