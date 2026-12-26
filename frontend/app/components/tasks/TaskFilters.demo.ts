// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
TaskFilters component demo: shows the default filters, a selected project with its guide link, and several removable conditions.
New variant example:
  {id: 'label', label: {zh: 'ZH label', en: 'Label'}, props: {...baseProps, filters, items: [{key: 'label', group: 'GitHub', label: 'good first issue'}]}}
*/

import TaskFilters from './TaskFilters.vue';
import type {Demo} from '../../gallery/types';
import {
  sampleFilters,
  sampleProjects,
  sampleTaskGroups,
  sampleTasksPayload,
} from '../../gallery/samples';

const baseProps = {
  years: sampleTasksPayload.facets.years,
  projects: sampleProjects,
  levels: sampleTasksPayload.facets.levels,
  groupFacets: sampleTaskGroups.map(group => ({
    number: group.number,
    title: group.displayTitle,
    titleI18n: group.titleI18n,
    shortLabelI18n: group.shortLabelI18n,
    projects: group.projects,
    state: group.state,
    count: group.stats.total,
    ready: group.stats.ready,
  })),
  standaloneCount: 4,
  hasGroups: true,
  hasBlockedTasks: true,
  effectiveView: 'flat' as const,
  activeProject: null,
};   // filter facets shared by the three variants

export const demo: Demo = {
  component: TaskFilters,
  group: 'tasks',
  summary: {
    zh: '任务筛选条：搜索、项目、专题、难度、年份和排序排在一行，不常用的开关收进“更多”，已选条件可以逐个移除。',
    en: 'Task filter bar: search, project, group, level, year and sorting on one line, rarely used switches under More, and removable active conditions.',
  },
  frame: 'mfcp-container',
  variants: [
    {
      id: 'default',
      label: {zh: '默认', en: 'Default'},
      props: {...baseProps, filters: sampleFilters, items: [], filteredCount: 6},
    },
    {
      id: 'project-active',
      label: {zh: '选中项目', en: 'Project selected'},
      props: {
        ...baseProps,
        filters: {...sampleFilters, project: 'zephyr'},
        items: [{key: 'project', group: '项目', label: 'Zephyr'}],
        filteredCount: 2,
        activeProject: sampleProjects[0],
      },
    },
    {
      id: 'filtered',
      label: {zh: '多个条件', en: 'Several conditions'},
      props: {
        ...baseProps,
        filters: {...sampleFilters, project: 'zephyr', level: '3', year: '2025', q: 'zephyr'},
        items: [
          {key: 'year', group: '年份', label: '2025'},
          {key: 'project', group: '项目', label: 'Zephyr'},
          {key: 'level', group: '难度', label: 'L3'},
        ],
        filteredCount: 1,
        activeProject: sampleProjects[0],
      },
    },
  ],
};
