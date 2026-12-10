// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
TaskBoard component demo: shows the card grid, the empty state after a filter matches nothing, and the pagination bar when there is only one page.
New variant example:
  {id: 'second-page', label: {zh: 'ZH label', en: 'Second page'}, props: {..., currentPage: 2, paginationStatus: 'Page 2 of 2'}}
*/

import TaskBoard from './TaskBoard.vue';
import type {Demo} from '../../gallery/types';
import {
  sampleFacetProjectName,
  sampleSearchTasks,
} from '../../gallery/samples';

const baseProps = {
  projectName: sampleFacetProjectName,
  projectFilter: 'all',
  tagFilter: 'all',
};   // project name and filter highlight shared by the three variants

export const demo: Demo = {
  component: TaskBoard,
  group: 'tasks',
  summary: {
    zh: '任务板：任务卡片网格、筛选无结果的空状态和翻页条。放在筛选区下面。',
    en: 'Task board: card grid, empty state after filtering and pagination. Place under the filters.',
  },
  frame: 'mfcp-container',
  variants: [
    {
      id: 'grid',
      label: {zh: '卡片网格', en: 'Card grid'},
      props: {
        ...baseProps,
        visibleTasks: sampleSearchTasks,
        filteredCount: 6,
        pageCount: 1,
        currentPage: 1,
        paginationStatus: '第 1 / 1 页',
      },
    },
    {
      id: 'empty',
      label: {zh: '空状态', en: 'Empty state'},
      props: {
        ...baseProps,
        visibleTasks: [],
        filteredCount: 0,
        pageCount: 1,
        currentPage: 1,
        paginationStatus: '第 1 / 1 页',
      },
    },
    {
      id: 'paged',
      label: {zh: '翻页', en: 'Pagination'},
      props: {
        ...baseProps,
        visibleTasks: sampleSearchTasks.slice(0, 4),
        filteredCount: 6,
        pageCount: 2,
        currentPage: 1,
        paginationStatus: '第 1 / 2 页',
      },
    },
  ],
};
