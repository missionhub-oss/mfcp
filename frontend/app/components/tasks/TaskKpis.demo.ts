// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
TaskKpis component demo: shows the four status number buttons and the selected style on "Available".
New variant example:
  {id: 'completed', label: {zh: 'ZH label', en: 'Completed'}, props: {stats, status: 'completed'}}
*/

import TaskKpis from './TaskKpis.vue';
import type {Demo} from '../../gallery/types';
import {sampleTasksPayload} from '../../gallery/samples';

const stats = sampleTasksPayload.stats;   // total, available, claimed, completed

export const demo: Demo = {
  component: TaskKpis,
  group: 'tasks',
  shared: true,   // task stat card: reuses real stats
  canvasOrder: 28,   // task list status bar
  summary: {
    zh: '任务状态统计：四个大数字按钮，点击等同于按该状态筛选。放在任务页头下面。',
    en: 'Task status stats: four large number buttons that filter the board when clicked. Place under the tasks hero.',
  },
  frame: 'mfcp-container',
  variants: [
    {
      id: 'all',
      label: {zh: '全部', en: 'All'},
      props: {stats, status: 'all'},
    },
    {
      id: 'available',
      label: {zh: '可申领选中', en: 'Available selected'},
      props: {stats, status: 'available'},
    },
  ],
};
