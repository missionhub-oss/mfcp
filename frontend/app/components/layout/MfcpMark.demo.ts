// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
MfcpMark demo: chamfered red forge tile monogram shown in the site header.
*/
import MfcpMark from './MfcpMark.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: MfcpMark,
  group: 'layout',
  shared: true,
  summary: {
    zh: 'MFCP 切角红底几何标识，内嵌白色双行错峰 MF/CP 字标与右上角星火缺口，适配明暗双主题。',
    en: 'Chamfered red MFCP forge tile with a two-row staggered white MF/CP monogram and corner spark notch across light and dark themes.',
  },
  variants: [
    {
      id: 'default',
      label: {zh: '默认尺寸', en: 'Default'},
      props: {style: 'width: 64px; height: 64px;'},
    },
  ],
};
