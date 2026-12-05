// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
AmbassadorCard demo: the card of the first hall of fame member.
Example variant:
  {id: 'second', label: {zh: '...', en: 'Second'}, props: data => ({person: data.site.hallOfFame.entries[1]!})}
*/

import AmbassadorCard from './AmbassadorCard.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: AmbassadorCard,
  group: 'leaderboard',
  shared: true,   // Hall of fame card: reuses real hall of fame data
  canvasOrder: 26,   // Right after the leaderboard person card
  summary: {
    zh: '名人堂人物卡：头像、姓名、GitHub 账号、身份标签、简介、加入年份和社交链接。',
    en: 'Hall of fame card: portrait, name, GitHub handle, role tags, bio, member-since year and social links.',
  },
  variants: [
    {
      id: 'default',
      label: {zh: '默认', en: 'Default'},
      props: data => ({person: data.site.hallOfFame.entries[0]!}),   // Gallery data guarantees at least one hall of fame member
    },
  ],
};
