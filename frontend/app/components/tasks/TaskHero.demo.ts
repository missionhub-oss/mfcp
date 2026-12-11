// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
TaskHero component demo: renders the task plaza page header with title, concise description and propose-task link.
*/

import TaskHero from './TaskHero.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: TaskHero,
  group: 'tasks',
  summary: {
    zh: '任务页页头：标题、简短说明和“提议新任务”入口，放在任务广场最上方。',
    en: 'Task plaza hero: title, concise description and the propose-task link. Use at the top of the tasks page.',
  },
  frame: 'mfcp-container',
  variants: [
    {
      id: 'default',
      label: {zh: '默认', en: 'Default'},
      props: {},
    },
  ],
};
