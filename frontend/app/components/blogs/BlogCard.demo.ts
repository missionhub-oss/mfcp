// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
BlogCard component demo: shows one blog list card; with index 0 the image is on the left and loads eagerly.
New variant example:
  {id: 'reversed', label: {zh: 'ZH label', en: 'EN label'}, props: data => ({item: data.blogs[1]!, index: 1})}
*/

import BlogCard from './BlogCard.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: BlogCard,
  group: 'blogs',
  shared: true,   // blog card: reuses real blog data
  canvasOrder: 34,   // placed after the news cards
  summary: {
    zh: '单张博客卡片：Panel 内封面与文字并排，偶数篇用 grid order 把封面换到右边；带作者、日期、阅读时长、标签和摘要。',
    en: 'A single blog card: cover and text sit side by side in a Panel; even entries flip the cover with grid order. Tags, author, date, reading time and summary included.',
  },
  frame: 'mfcp-container',   // reuse the blog page container width
  variants: [
    {
      id: 'default',
      label: {zh: '默认', en: 'Default'},
      props: data => ({item: data.blogs[0]!, index: 0}),   // always the first blog post, image on the left
    },
  ],
};
