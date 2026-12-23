// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
TaskFilters component demo: shows the default filters, the roadmap banner after selecting a project, and a filtered state with a search term and tag.
New variant example:
  {id: 'label', label: {zh: 'ZH label', en: 'Label'}, props: {filters: {...filters, label: 'good first issue'}, hasFilters: true}}
*/

import TaskFilters from './TaskFilters.vue';
import type {Demo} from '../../gallery/types';
import {
  sampleFilters,
  sampleProjects,
  sampleTagFacets,
  sampleTaskGroups,
  sampleTasksPayload,
} from '../../gallery/samples';

import {needsReview} from '@mfcp/shared/task-issue.mjs';

const baseProps = {
  statusCounts: {
    review: sampleTasksPayload.items.filter(needsReview).length,
    all: sampleTasksPayload.items.length,
    available: sampleTasksPayload.items.filter(item => item.status === 'available').length,
    claimed: sampleTasksPayload.items.filter(item => item.status === 'claimed').length,
    completed: sampleTasksPayload.items.filter(item => item.status === 'completed').length,
  },
  years: sampleTasksPayload.facets.years,
  projects: sampleProjects,
  levels: sampleTasksPayload.facets.levels,
  projectCounts: Object.fromEntries(sampleProjects.map(project => [project.id, project.count])),   // counts come from the project facets only
  groupFacets: sampleTaskGroups.map(group => ({
    number: group.number,
    title: group.displayTitle,
    titleI18n: group.titleI18n,
    projects: group.projects,
    state: group.state,
    count: group.stats.total,
    ready: group.stats.ready,
  })),
  standaloneCount: 4,
  hasGroups: true,
  effectiveView: 'groups' as const,
  tagFacets: sampleTagFacets,
  totalCount: sampleTasksPayload.items.length,
};   // filter facets shared by the three variants

export const demo: Demo = {
  component: TaskFilters,
  group: 'tasks',
  summary: {
    zh: '任务筛选区：搜索、年份、排序、状态、项目、专题、难度和结果计数；选中项目时追加开源贡献指南提示。',
    en: 'Task filters: search, year, sort, status, project, group, level and result count, plus a contribution guide banner when a project is selected.',
  },
  frame: 'mfcp-container',
  variants: [
    {
      id: 'default',
      label: {zh: '默认', en: 'Default'},
      props: {
        ...baseProps,
        filters: sampleFilters,
        filteredCount: 6,
        hasFilters: false,
        activeProject: null,
      },
    },
    {
      id: 'project-active',
      label: {zh: '选中项目', en: 'Project selected'},
      props: {
        ...baseProps,
        filters: {...sampleFilters, project: 'zephyr'},
        filteredCount: 2,
        hasFilters: true,
        activeProject: sampleProjects[0],
      },
    },
    {
      id: 'filtered',
      label: {zh: '搜索与状态', en: 'Search and status'},
      props: {
        ...baseProps,
        filters: {...sampleFilters, status: 'available', q: 'zephyr'},
        filteredCount: 1,
        hasFilters: true,
        activeProject: null,
      },
    },
  ],
};
