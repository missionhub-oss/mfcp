// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

import TaskRelations from './TaskRelations.vue';
import type {Demo} from '../../gallery/types';
import {sampleTasks} from '../../gallery/samples';

export const demo: Demo = {
  component: TaskRelations,
  group: 'tasks',
  summary: {
    zh: '前置任务或后续任务列表：编号、标题和状态，点击打开对应任务的详情。',
    en: 'Prerequisite or follow-up tasks with number, title and status; each opens its own detail.',
  },
  frame: 'mfcp-container',
  variants: [
    {
      id: 'blocked-by',
      label: {zh: '前置任务', en: 'Blocked by'},
      props: {relations: sampleTasks[0]!.blockedBy},
    },
  ],
};
