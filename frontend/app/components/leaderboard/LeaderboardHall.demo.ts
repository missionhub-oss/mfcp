// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
LeaderboardHall demo: the hall of fame tab content; the component fetches /api/leaderboard itself.
Example variant:
  {id: 'hidden', label: {zh: '...', en: 'Hidden'}, props: {active: false}}
*/

import LeaderboardHall from './LeaderboardHall.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: LeaderboardHall,
  group: 'leaderboard',
  summary: {
    zh: '名人堂：社区大使卡片，含头像、标签、简介和社交链接。用于排行榜的名人堂选项卡。',
    en: 'Hall of fame cards for community ambassadors with portraits, tags, bios and social links. Use on the leaderboard hall tab.',
  },
  variants: [
    {
      id: 'active',
      label: {zh: '激活', en: 'Active'},
      props: {active: true},   // Content renders only when the tab is shown
    },
  ],
};
