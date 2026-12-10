// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
HomeProgram component demo: four-stage growth roadmap and project track cards.
Example of a new variant:
  {id: 'no-projects', label: {zh: '...', en: 'No projects'}, props: {}}
*/

import HomeProgram from './HomeProgram.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: HomeProgram,
  group: 'home',
  summary: {
    zh: '首页项目介绍：从 L0 到 L4 的四级路线图和五个项目赛道入口。用来解释参与路径和可加入的项目。',
    en: 'Home program section with the four-stage L0–L4 roadmap and project track cards. Explains the participation path and available projects.',
  },
  variants: [
    {
      id: 'default',
      label: {zh: '默认', en: 'Default'},
    },
  ],
};
