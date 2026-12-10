// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
HomeHero component demo: hero copy, dual CTAs and the forging-style artwork.
Example of a new variant:
  {id: 'compact', label: {zh: '...', en: 'Compact'}, props: {}}
*/

import HomeHero from './HomeHero.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: HomeHero,
  group: 'home',
  summary: {
    zh: '首页首屏：项目主张、两个行动入口和右侧任务档案板，含巨字与角括号装饰。放在首页最上方。',
    en: 'Above-the-fold home intro with the pitch, two calls to action and a mission dossier panel. Use at the top of the home page.',
  },
  variants: [
    {
      id: 'default',
      label: {zh: '默认', en: 'Default'},
    },
  ],
};
