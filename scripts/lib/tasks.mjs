// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Server-side task catalog: parses GitHub Task and Group issues into structured records,
links parent groups and prerequisite dependencies, detects dependency cycles, and sanitizes body HTML.
*/

import {Marked} from 'marked';
import sanitizeHtml from 'sanitize-html';
import {isGroupIssue, isTaskIssue} from './issue-types.mjs';
import {splitBriefSections} from './brief-sections.mjs';
import {projects as knownProjects} from '../../site/content.mjs';
import {
  TASK_TOPIC_TAGS,
  classifyTaskStatus,
  cleanGroupTitle,
  cleanTaskTitle,
  extractLevel,
  extractMentors,
  extractObjectives,
  extractProjects,
  extractSummary,
  extractTaskTags,
  extractYear,
  knownProjectIds,
  parseGroupIssue as parseGroupFields,
  parseTaskIssue as parseTaskFields,
} from '../../shared/task-issue.mjs';
import {localizedBody} from './issue-body.mjs';

export {
  TASK_TOPIC_TAGS,
  classifyTaskStatus,
  cleanGroupTitle,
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
  const {zh, en} = localizedBody(issue.body, 'task');
  return {...fields, ...renderBodies(zh, en)};
}

export function parseGroupIssue(issue, {repositoryUrl = 'https://github.com/missionhub-oss/mfcp', knownUsers = new Map()} = {}) {
  const fields = parseGroupFields(issue, {repositoryUrl, knownUsers});
  const {zh, en} = localizedBody(issue.body, 'group');
  const {summary} = fields;
  return {...fields, summaryI18n: {zh: summary, en: (en && extractSummary(en)) || summary}, ...renderBodies(zh, en)};
}

// bodyHtmlEn is null when the issue has no English version; the page then shows the original text
function renderBodies(zh, en) {
  const bodyHtml = renderTaskBody(zh);
  const bodyHtmlEn = en ? renderTaskBody(en) : null;
  return {
    bodyHtml,
    bodyHtmlEn,
    bodySections: splitBriefSections(bodyHtml),
    bodySectionsEn: bodyHtmlEn ? splitBriefSections(bodyHtmlEn) : null,
  };
}

function dependencyStatus(dep, taskByNumber) {
  const target = taskByNumber.get(dep.number);
  if (target) return target.status;
  if (dep.state === 'closed') return dep.state_reason === 'completed' ? 'completed' : 'closed';
  return 'available';
}

function dependencyTitles(dep, taskByNumber) {
  const target = taskByNumber.get(dep.number);
  const title = target?.displayTitle ?? cleanTaskTitle(dep.title, dep.number);
  return {title, titleI18n: target?.titleI18n ?? {zh: title, en: title}};
}

export function detectDependencyCycle(items) {
  const blockedMap = new Map(items.map(item => [item.number, (item.blockedBy ?? []).map(dep => dep.number)]));
  const visitState = new Map(); // 0/undefined = unvisited, 1 = visiting, 2 = done
  const trail = [];

  function dfs(num) {
    visitState.set(num, 1);
    trail.push(num);
    for (const dep of blockedMap.get(num) ?? []) {
      if (!blockedMap.has(dep)) continue;
      const state = visitState.get(dep) ?? 0;
      if (state === 1) {
        const start = trail.indexOf(dep);
        return [...trail.slice(start), dep];
      }
      if (state === 0) {
        const cycle = dfs(dep);
        if (cycle) return cycle;
      }
    }
    trail.pop();
    visitState.set(num, 2);
    return null;
  }

  for (const item of items) {
    if ((visitState.get(item.number) ?? 0) === 0) {
      const cycle = dfs(item.number);
      if (cycle) return cycle;
    }
  }
  return null;
}

export function buildTaskCatalog(issues, options = {}) {
  const seenTasks = new Map();
  const seenGroups = new Map();
  for (const issue of issues) {
    if (isTaskIssue(issue)) seenTasks.set(issue.number, issue);
    else if (isGroupIssue(issue)) seenGroups.set(issue.number, issue);
  }

  const rawGroupEntries = [...seenGroups.values()]
    .map(issue => ({raw: issue, parsed: parseGroupIssue(issue, options)}));
  const groupByNumber = new Map(rawGroupEntries.map(entry => [entry.parsed.number, entry.parsed]));

  // Map sub-issue membership from parent Groups' ordered subIssueNumbers.
  const subOrderByTask = new Map();
  for (const {parsed: group} of rawGroupEntries) {
    group.subIssueNumbers.forEach((taskNumber, index) => {
      if (!subOrderByTask.has(taskNumber)) {
        subOrderByTask.set(taskNumber, {groupNumber: group.number, order: index});
      }
    });
  }

  const rawTaskEntries = [...seenTasks.values()].map(issue => ({
    raw: issue,
    parsed: parseTaskIssue(issue, options),
  }));
  const taskByNumber = new Map(rawTaskEntries.map(entry => [entry.parsed.number, entry.parsed]));

  // Attach parent Group membership and inherit project tags when a child task omits them.
  for (const {raw, parsed: task} of rawTaskEntries) {
    const subPlacement = subOrderByTask.get(task.number);
    const parentNum = typeof raw.parent_number === 'number' && groupByNumber.has(raw.parent_number)
      ? raw.parent_number
      : (subPlacement?.groupNumber ?? null);
    if (parentNum !== null && groupByNumber.has(parentNum)) {
      const group = groupByNumber.get(parentNum);
      task.groupNumber = group.number;
      task.groupTitle = group.displayTitle;
      task.groupTitleI18n = group.titleI18n;
      task.groupShortLabelI18n = group.shortLabelI18n;
      task.groupCategory = group.category;
      task.groupBadge = group.badge ?? null;
      const explicitIdx = group.subIssueNumbers.indexOf(task.number);
      task.groupOrder = explicitIdx >= 0 ? explicitIdx : null;
      if (!task.projects.length && group.projects.length) {
        task.projects = [...group.projects];
      }
    } else {
      task.groupNumber = null;
      task.groupTitle = null;
      task.groupTitleI18n = null;
      task.groupShortLabelI18n = null;
      task.groupCategory = null;
      task.groupBadge = null;
      task.groupOrder = null;
    }
  }

  // Merge forward blocked_by and reverse blocking edges so relations stay symmetric.
  const blockedBySets = new Map(rawTaskEntries.map(({parsed}) => [parsed.number, new Map()]));
  const blockingSets = new Map(rawTaskEntries.map(({parsed}) => [parsed.number, new Map()]));

  for (const {raw, parsed: task} of rawTaskEntries) {
    for (const dep of raw.blocked_by ?? []) {
      if (!dep || typeof dep.number !== 'number' || dep.number === task.number) continue;
      blockedBySets.get(task.number).set(dep.number, dep);
      if (blockingSets.has(dep.number)) {
        blockingSets.get(dep.number).set(task.number, {
          number: task.number,
          title: task.displayTitle,
          state: task.state,
          state_reason: task.stateReason,
        });
      }
    }
    for (const target of raw.blocking ?? []) {
      if (!target || typeof target.number !== 'number' || target.number === task.number) continue;
      blockingSets.get(task.number).set(target.number, target);
      if (blockedBySets.has(target.number)) {
        blockedBySets.get(target.number).set(task.number, {
          number: task.number,
          title: task.displayTitle,
          state: task.state,
          state_reason: task.stateReason,
        });
      }
    }
  }

  for (const {parsed: task} of rawTaskEntries) {
    const blockedBy = [...blockedBySets.get(task.number).values()]
      .map(dep => ({
        number: dep.number,
        ...dependencyTitles(dep, taskByNumber),
        status: dependencyStatus(dep, taskByNumber),
      }))
      .sort((a, b) => a.number - b.number);

    const blocking = [...blockingSets.get(task.number).values()]
      .map(target => ({
        number: target.number,
        ...dependencyTitles(target, taskByNumber),
        status: dependencyStatus(target, taskByNumber),
      }))
      .sort((a, b) => a.number - b.number);

    task.blockedBy = blockedBy;
    task.blocking = blocking;
    task.isBlocked = task.status === 'available' && blockedBy.some(dep => dep.status !== 'completed');
  }

  const items = rawTaskEntries
    .map(entry => entry.parsed)
    .sort((a, b) => b.number - a.number);

  const cycle = detectDependencyCycle(items);
  if (cycle) {
    throw new Error(`Circular task dependency detected: ${cycle.map(n => `#${n}`).join(' -> ')}`);
  }

  // Finalize Group summaries with ordered child taskNumbers, level ranges, and progress stats.
  const groups = rawGroupEntries
    .map(({parsed: group}) => {
      const childTasks = items.filter(task => task.groupNumber === group.number);
      const orderIndex = new Map(group.subIssueNumbers.map((num, idx) => [num, idx]));
      childTasks.sort((a, b) => {
        const ai = orderIndex.has(a.number) ? orderIndex.get(a.number) : Number.MAX_SAFE_INTEGER;
        const bi = orderIndex.has(b.number) ? orderIndex.get(b.number) : Number.MAX_SAFE_INTEGER;
        return ai - bi || a.number - b.number;
      });

      const taskNumbers = childTasks.map(task => task.number);
      const childLevels = childTasks.map(task => task.level).filter(level => level !== null);
      const levelRange = childLevels.length ? [Math.min(...childLevels), Math.max(...childLevels)] : null;
      const derivedProjects = knownProjectIds.filter(
        id => group.projects.includes(id) || childTasks.some(task => task.projects.includes(id)),
      );

      const groupStats = {
        total: childTasks.length,
        ready: childTasks.filter(task => task.status === 'available' && !task.isBlocked).length,
        blocked: childTasks.filter(task => task.status === 'available' && task.isBlocked).length,
        claimed: childTasks.filter(task => task.status === 'claimed').length,
        completed: childTasks.filter(task => task.status === 'completed').length,
        closed: childTasks.filter(task => task.status === 'closed').length,
      };

      const {subIssueNumbers: _drop, ...rest} = group;
      return {
        ...rest,
        projects: derivedProjects,
        taskNumbers,
        levelRange,
        stats: groupStats,
      };
    })
    .sort((a, b) => {
      if (a.state !== b.state) return a.state === 'open' ? -1 : 1;
      if (a.category !== b.category) return a.category === 'partner' ? -1 : 1;
      if (Boolean(a.badge) !== Boolean(b.badge)) return a.badge ? -1 : 1;
      return b.number - a.number;
    });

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
    groups,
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
