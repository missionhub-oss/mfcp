// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
TaskHero component demo: renders the task plaza page header with title, concise description, guide links and propose-task link.
*/

import TaskHero from './TaskHero.vue';
import type {Demo} from '../../gallery/types';
import {sampleProjects} from '../../gallery/samples';

export const demo: Demo = {
  component: TaskHero,
  group: 'tasks',
  summary: {
    zh: '任务页页头：标题、简短说明、“提议新任务”入口，以及一行开源贡献指南链接，放在任务广场最上方。',
    en: 'Task plaza hero: title, concise description, the propose-task link and one line of contribution guide links. Use at the top of the tasks page.',
  },
  frame: 'mfcp-container',
  variants: [
    {
      id: 'default',
      label: {zh: '默认', en: 'Default'},
      props: {projects: sampleProjects},
    },
  ],
};
