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
    zh: '开源贡献指南总览：按固定顺序展示各项目指南卡片，点进对应项目指南。用于 /projects/。',
    en: 'Open Source Contribution Guide index with ordered project cards linking to each project guide. Use for /projects/.',
  },
  frame: 'mfcp-container mfcp-page',
  variants: [
    {
      id: 'default',
      label: {zh: '默认', en: 'Default'},
    },
  ],
};
