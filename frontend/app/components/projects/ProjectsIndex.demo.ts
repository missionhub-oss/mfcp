// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
ProjectsIndex component demo: shows the project track cards; the component fetches /api/projects itself.
New variant example:
  {id: 'empty', label: {zh: 'ZH label', en: 'EN label'}, props: {}}
*/

import ProjectsIndex from './ProjectsIndex.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: ProjectsIndex,
  group: 'projects',
  summary: {
    zh: '项目列表：按固定顺序展示各项目赛道卡片，点进对应路线图。用于 /projects/。',
    en: 'Project index with the ordered track cards linking to each roadmap. Use for /projects/.',
  },
  frame: 'mfcp-container mfcp-page',
  variants: [
    {
      id: 'default',
      label: {zh: '默认', en: 'Default'},
    },
  ],
};
