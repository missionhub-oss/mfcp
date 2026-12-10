// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
DojoStage demo: renders the Endfield Open Source Dojo hero stage with live leaderboard data.
*/

import DojoStage from './DojoStage.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: DojoStage,
  group: 'leaderboard',
  summary: {
    zh: '终末地风格开源道场舞台：三幅竖向机能挂轴、中央铭牌与可交互 L4–L1 段位铭牌。',
    en: 'Endfield-style Open Source Dojo hero stage with hanging mottos, nameplate, and interactive L4–L1 rank plaques.',
  },
  variants: [
    {
      id: 'default',
      label: {zh: '默认', en: 'Default'},
      props: data => ({people: data.leaderboard}),
    },
  ],
};
