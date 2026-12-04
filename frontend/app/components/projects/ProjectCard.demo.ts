// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
ProjectCard component demo: shows a project roadmap index card with project name, arrow and track description.
New variant example:
  {id: 'other', label: {zh: 'ZH label', en: 'EN label'}, props: data => ({item: data.projects[1]!})}
*/

import ProjectCard from './ProjectCard.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: ProjectCard,
  group: 'projects',
  shared: true,   // roadmap index card: reuses real project data
  canvasOrder: 38,   // after the job cards, before the event cards
  summary: {
    zh: '单张项目路线图索引卡：项目名、跳转箭头和赛道说明，整卡点进对应路线图。',
    en: 'A single roadmap index card: project name, arrow and track description linking to the roadmap.',
  },
  frame: 'mfcp-container mfcp-page',
  variants: [
    {
      id: 'default',
      label: {zh: '默认', en: 'Default'},
      props: data => ({item: data.projects[0]!}),   // the gallery sample only uses the first project
    },
  ],
};
