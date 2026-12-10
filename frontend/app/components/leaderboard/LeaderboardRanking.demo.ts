// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
LeaderboardRanking demo: a searchable, paginated contributor ranking; the component fetches /api/leaderboard itself.
Example variant:
  {id: 'hidden', label: {zh: '...', en: 'Hidden'}, props: {active: false}}
*/

import LeaderboardRanking from './LeaderboardRanking.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: LeaderboardRanking,
  group: 'leaderboard',
  summary: {
    zh: '贡献者排行榜：XP、任务数、晋级条件和 ghfind 面板，支持搜索与分页。用于排行榜的排名选项卡。',
    en: 'Searchable contributor ranking with XP, task counts, level criteria and ghfind panels. Use on the leaderboard ranking tab.',
  },
  variants: [
    {
      id: 'active',
      label: {zh: '激活', en: 'Active'},
      props: {active: true},
    },
  ],
};
