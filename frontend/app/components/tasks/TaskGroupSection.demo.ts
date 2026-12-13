// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

import TaskGroupSection from './TaskGroupSection.vue';
import type {Demo} from '../../gallery/types';
import {
  sampleFacetProjectName,
  sampleSearchTasks,
  sampleTaskGroups,
} from '../../gallery/samples';

const groupTasks = sampleSearchTasks.filter(task => task.groupNumber === 500);

export const demo: Demo = {
  component: TaskGroupSection,
  group: 'tasks',
  summary: {
    zh: '专题分组面板：展示 Group 进度条、难度区间、可认领/待前置数量，以及按阶段排序的子任务卡片。',
    en: 'Collapsible task group panel with progress bar, level range, ready/blocked counts and stage-ordered sub-task cards.',
  },
  frame: 'mfcp-container',
  variants: [
    {
      id: 'expanded',
      label: {zh: '展开状态', en: 'Expanded'},
      props: {
        group: sampleTaskGroups[0]!,
        tasks: groupTasks,
        projectName: sampleFacetProjectName,
        projectFilter: 'all',
        tagFilter: 'all',
        defaultExpanded: true,
      },
    },
    {
      id: 'collapsed',
      label: {zh: '收起状态', en: 'Collapsed'},
      props: {
        group: sampleTaskGroups[0]!,
        tasks: groupTasks,
        projectName: sampleFacetProjectName,
        projectFilter: 'all',
        tagFilter: 'all',
        defaultExpanded: false,
      },
    },
  ],
};
