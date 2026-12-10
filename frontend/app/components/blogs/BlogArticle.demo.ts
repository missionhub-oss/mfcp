// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
BlogArticle component demo: shows a bilingual long read with a table of contents, and the Chinese-only fallback.
New variant example:
  {id: 'zh-only', label: {zh: 'ZH label', en: 'EN label'}, props: data => ({post: {...data.blogs[0], en: null}})}
*/

import BlogArticle from './BlogArticle.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: BlogArticle,
  group: 'blogs',
  summary: {
    zh: '博客详情：endfield 目录、双语正文、Dialog 图片灯箱和回放/幻灯片入口；支持 #section-* 与 #en-section-* 锚点。',
    en: 'Long-form article with an endfield Toc, bilingual body, Dialog lightbox and replay/slide links. #section-* and #en-section-* anchors are preserved.',
  },
  frame: 'mfcp-container mfcp-page',
  variants: [
    {
      id: 'bilingual',
      label: {zh: '中英双语', en: 'Bilingual'},
      props: data => ({post: data.blogs[0]}),   // renders both the Chinese and English body blocks
    },
    {
      id: 'zh-only',
      label: {zh: '仅中文', en: 'Chinese only'},
      props: data => ({post: {...data.blogs[0], en: null}}),   // without English, the second body and English TOC are hidden
    },
  ],
};
