// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
HomeJoin component demo: join CTA, initiator mark and community QR card.
Example of a new variant:
  {id: 'no-qr', label: {zh: '...', en: 'No QR'}, props: {}}
*/

import HomeJoin from './HomeJoin.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: HomeJoin,
  group: 'home',
  summary: {
    zh: '首页收尾报名区：注册入口、GitHub 仓库、发起方标识和社区二维码。放在页面底部之前。',
    en: 'Closing join section with registration CTA, repository link, initiator mark and community QR card. Use before the footer.',
  },
  variants: [
    {
      id: 'default',
      label: {zh: '默认', en: 'Default'},
    },
  ],
};
