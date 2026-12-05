// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
BlogsIndex component demo: shows the blog list; the component fetches /api/blogs itself.
New variant example:
  {id: 'empty', label: {zh: 'ZH label', en: 'EN label'}, props: {}}
*/

import BlogsIndex from './BlogsIndex.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: BlogsIndex,
  group: 'blogs',
  summary: {
    zh: '博客列表：PageHeader 说明来源，Panel 卡片按时间倒序排列，偶数篇封面在右；带作者、日期、标签和阅读时长。',
    en: 'Blog feed: PageHeader introduces the desk, Panel cards run newest first, and every other cover sits on the right. Author, date, tags and reading time included.',
  },
  frame: 'mfcp-container mfcp-page',
  variants: [
    {
      id: 'default',
      label: {zh: '默认', en: 'Default'},
    },
  ],
};
