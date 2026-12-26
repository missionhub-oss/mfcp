// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
MascotBubble demo. The bubble only exists next to a mascot, so the preview explains where to see it;
HomeMascotPet and DojoMascotPet show it when tapped.
*/

import MascotBubble from './MascotBubble.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: MascotBubble,
  group: 'home',
  summary: {
    zh: 'MissionHub 娘的气泡提示：按当前页面随机给出一句简短建议，几秒后消失。文案写在 mascot-tips.ts。',
    en: 'MissionHub-chan\'s speech bubble: a random short tip for the current page that fades after a few seconds. Copy lives in mascot-tips.ts.',
  },
  variants: [
    {
      id: 'idle',
      label: {zh: '等待说话', en: 'Idle'},
      props: {anchor: null, auto: false},
      note: {
        zh: '气泡跟随 MissionHub 娘显示；在 HomeMascotPet 的预览里点一下她就能看到。',
        en: 'The bubble follows the mascot; tap her in the HomeMascotPet preview to see it.',
      },
    },
  ],
};
