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
});   // the three cards differ only in the task; all other props are the same

export const demo: Demo = {
  component: TaskCard,
  group: 'tasks',
  shared: true,   // task card: reuses real task data
  canvasOrder: 30,   // task cards after the people cards
  summary: {
    zh: '单张任务卡片：状态、难度、编号、标题、所属专题或项目、联系人和更新日期，整张卡片打开详情。',
    en: 'A single task card: status, level, number, title, group or project, contact and update date. The whole card opens the detail.',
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
