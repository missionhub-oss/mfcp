// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
HomeMascotPet component demo: the Endfield Tactical Kendo MissionHub-chan pet kept inside a framed box.
Example of a new variant:
  {id: 'floating', label: {zh: '...', en: 'Floating'}, props: {contained: false}}
*/

import HomeMascotPet from './HomeMascotPet.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: HomeMascotPet,
  group: 'home',
  summary: {
    zh: '首页互动吉祥物：终末地剑道形态的 MissionHub 娘，会踱步、挥剑、打瞌睡，可点击、拖拽和抚摸，明暗主题自动切换。首页默认悬浮在页面底部。',
    en: 'Interactive home mascot: Endfield Tactical Kendo MissionHub-chan strolls, swings her sword and naps, reacts to clicks, drags and pats, and follows the light/dark theme. Floats along the bottom of the home page by default.',
  },
  variants: [
    {
      id: 'contained',
      label: {zh: '框内展示', en: 'Contained'},
      props: {contained: true},
      note: {zh: '首页使用默认悬浮模式，宠物图层固定在视口底部。', en: 'The home page uses the default floating mode, with the pet layer fixed to the bottom of the viewport.'},
    },
  ],
};
