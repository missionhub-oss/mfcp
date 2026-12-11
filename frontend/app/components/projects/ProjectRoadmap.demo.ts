// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
ProjectRoadmap component demo: shows a roadmap with related blogs, and the layout when there are none.
New variant example:
  {id: 'no-related', label: {zh: 'ZH label', en: 'EN label'}, props: data => ({roadmap: {...data.projects[0], related_blogs: []}, blogs: data.blogs})}
*/

import ProjectRoadmap from './ProjectRoadmap.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: ProjectRoadmap,
  group: 'projects',
  summary: {
    zh: '项目开源贡献指南详情：双语正文、相关博客列表和返回入口。用于 /projects/<id>/。',
    en: 'Project contribution guide article with bilingual body, related blog links and back navigation. Use for /projects/<id>/.',
  },
  frame: 'mfcp-container mfcp-page',
  variants: [
    {
      id: 'related',
      label: {zh: '含相关博客', en: 'With related blogs'},
      props: data => ({roadmap: data.projects[0], blogs: data.blogs}),   // the gallery API includes matching related blogs
    },
    {
      id: 'no-related',
      label: {zh: '无相关博客', en: 'No related blogs'},
      props: data => ({roadmap: {...data.projects[0], related_blogs: []}, blogs: data.blogs}),   // the related reading section should disappear entirely
    },
  ],
};
