// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Tasks component demo: a 6-task snapshot showing the full task plaza (header, status tabs, filter bar, card board and detail drawer).
New variant example:
  {id: 'empty', label: {zh: 'ZH label', en: 'Empty'}, props: {payload: {...sampleTasksPayload, items: []}}}
*/

import Tasks from './Tasks.vue';
import type {Demo} from '../../gallery/types';
import {sampleTasksPayload} from '../../gallery/samples';

export const demo: Demo = {
  component: Tasks,
  group: 'tasks',
  summary: {
    zh: '任务广场主体：页头、状态页签、筛选条、任务板和详情抽屉拼成完整页面。用于 /tasks/。',
    en: 'Full task plaza: hero, status tabs, filter bar, card board and detail drawer. Use for /tasks/.',
  },
  frame: 'mfcp-container',
  variants: [
    {
      id: 'default',
      label: {zh: '默认快照', en: 'Snapshot'},
      props: {payload: sampleTasksPayload},
      note: {
        zh: '数据来自演示快照，不请求 /api/tasks。',
        en: 'Rendered from a demo snapshot instead of /api/tasks.',
      },
    },
  ],
};
