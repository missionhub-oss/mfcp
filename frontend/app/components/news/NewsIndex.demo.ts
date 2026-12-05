// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
NewsIndex component demo: shows the news landing page lead story and card list; the component fetches /api/news itself.
New variant example:
  {id: 'empty', label: {zh: 'ZH label', en: 'EN label'}, props: {}}
*/

import NewsIndex from './NewsIndex.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: NewsIndex,
  group: 'news',
  summary: {
    zh: '新闻首页：PageHeader 交代来源，置顶特稿用 Panel 加大图，其余新闻用 MediaCard 网格。用于 /news/ 列表页。',
    en: 'News landing page: PageHeader sets the desk, the lead story uses a Panel and large image, and the rest use a MediaCard grid. Use for /news/.',
  },
  frame: 'mfcp-container mfcp-page',   // reuse the news page container and vertical spacing
  variants: [
    {
      id: 'default',
      label: {zh: '默认', en: 'Default'},
    },
  ],
};
