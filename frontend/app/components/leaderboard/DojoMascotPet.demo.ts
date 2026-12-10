// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
DojoMascotPet demo: renders the Dojo-bound MissionHub-chan mascot in contained preview mode.
*/

import DojoMascotPet from './DojoMascotPet.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: DojoMascotPet,
  group: 'leaderboard',
  summary: {
    zh: '开源道场专属 MissionHub 娘：可跪坐于道场青石地板、在 3D 地板范围内巡游，并识别墙壁与天花板碰撞。',
    en: 'Dojo-bound MissionHub-chan mascot that kneels on the stone floor, roams inside the 3D floor bounds, and collides with dojo walls and ceiling.',
  },
  variants: [
    {
      id: 'default',
      label: {zh: '默认', en: 'Default'},
      props: () => ({contained: true}),
    },
  ],
};
