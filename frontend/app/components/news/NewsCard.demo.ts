// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
NewsCard component demo: shows a regular news card; the card handles category, date and link itself.
New variant example:
  {id: 'partner', label: {zh: 'ZH label', en: 'EN label'}, props: data => ({post: data.news.find(post => post.category === 'partner')!})}
*/

import NewsCard from './NewsCard.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: NewsCard,
  group: 'news',
  shared: true,   // news card: reuses real news data
  canvasOrder: 32,   // placed after the task cards
  summary: {
    zh: '单张新闻卡片：endfield MediaCard 负责封面、分类、日期和标题，下面补摘要与阅读入口；合作伙伴新闻使用 logo 封面。',
    en: 'A single news card: endfield MediaCard supplies cover, category, date and title; summary and read link sit below. Partner stories use the logo cover.',
  },
  frame: 'mfcp-container',   // reuse the news page container width
  variants: [
    {
      id: 'default',
      label: {zh: '默认', en: 'Default'},
      props: data => ({post: data.news[0]!}),   // always the first news post
    },
  ],
};
