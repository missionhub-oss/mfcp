// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
HomePartners component demo: partner logo wall.
Example of a new variant:
  {id: 'few', label: {zh: '...', en: 'Few'}, props: {}}
*/

import HomePartners from './HomePartners.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: HomePartners,
  group: 'home',
  summary: {
    zh: '合作伙伴 Logo 墙，每个 Logo 链到对方站点。放在首页中段展示生态支持。',
    en: 'Partner logo wall with outbound links. Use mid-page on the home page to show ecosystem support.',
  },
  variants: [
    {
      id: 'default',
      label: {zh: '默认', en: 'Default'},
    },
  ],
};
