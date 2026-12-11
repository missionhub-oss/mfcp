// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
TaskGuideEntry component demo: shows the prominent overall Open Source Contribution Guide entry alongside per-project guide shortcuts.
*/

import TaskGuideEntry from './TaskGuideEntry.vue';
import type {Demo} from '../../gallery/types';
import {sampleProjects} from '../../gallery/samples';

export const demo: Demo = {
  component: TaskGuideEntry,
  group: 'tasks',
  summary: {
    zh: '任务广场内的开源贡献指南入口：提供进入总指南的醒目主按钮，以及按项目直达的贡献指南快捷入口。',
    en: 'Open Source Contribution Guide entry inside Task Plaza: prominent overall guide CTA plus per-project contribution guide links.',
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
