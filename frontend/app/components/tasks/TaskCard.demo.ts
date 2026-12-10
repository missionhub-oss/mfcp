// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
TaskCard component demo: shows available, claimed and completed task cards.
New variant example:
  {id: 'closed', label: {zh: 'ZH label', en: 'Closed'}, props: {task: sampleSearchTasks[5], ...}}
*/

import TaskCard from './TaskCard.vue';
import type {Demo} from '../../gallery/types';
import {
  sampleFacetProjectName,
  sampleSearchTasks,
} from '../../gallery/samples';

const cardProps = (task: (typeof sampleSearchTasks)[number]) => ({
  task,
  projectName: sampleFacetProjectName,
  projectFilter: 'all',
  tagFilter: 'all',
});   // the three cards differ only in the task; all other props are the same

export const demo: Demo = {
  component: TaskCard,
  group: 'tasks',
  shared: true,   // task card: reuses real task data
  canvasOrder: 30,   // task cards after the people cards
  summary: {
    zh: '单张任务卡片：状态、编号、难度、年份、项目、标签、标题、认领人、导师和操作按钮。',
    en: 'A single task card: status, number, level, year, projects, tags, title, assignee, mentor and action buttons.',
  },
  frame: 'mfcp-container',
  variants: [
    {
      id: 'available',
      label: {zh: '可申领', en: 'Available'},
      props: cardProps(sampleSearchTasks[0]!),   // the first card in the fixed sample always exists
    },
    {
      id: 'claimed',
      label: {zh: '已申领', en: 'Claimed'},
      props: cardProps(sampleSearchTasks[1]!),
    },
    {
      id: 'completed',
      label: {zh: '已完成', en: 'Completed'},
      props: cardProps(sampleSearchTasks[3]!),
    },
  ],
};
