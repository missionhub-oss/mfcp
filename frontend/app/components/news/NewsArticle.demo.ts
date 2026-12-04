// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
NewsArticle component demo: shows the two news detail layouts, community event and partner.
New variant example:
  {id: 'partner', label: {zh: 'ZH label', en: 'EN label'}, props: data => ({article: data.news[1]})}
*/

import NewsArticle from './NewsArticle.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: NewsArticle,
  group: 'news',
  summary: {
    zh: '单篇新闻详情：PageHeader 加面包屑，日期与合作方标识在正文之上，正文使用共享的 .mfcp-prose 节奏。',
    en: 'Single news article with PageHeader, breadcrumb, dates and partner logo above a shared .mfcp-prose body.',
  },
  frame: 'mfcp-container mfcp-page',
  variants: [
    {
      id: 'community',
      label: {zh: '社区活动', en: 'Community event'},
      props: data => ({article: data.news.find(item => item.category === 'community') ?? data.news[0]}),   // has an event date and body
    },
    {
      id: 'partner',
      label: {zh: '合作伙伴', en: 'Partner'},
      props: data => ({article: data.news.find(item => item.category === 'partner') ?? data.news[0]}),   // shows the partner logo and join date
    },
  ],
};
