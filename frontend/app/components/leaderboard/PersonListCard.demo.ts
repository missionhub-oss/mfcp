// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
PersonListCard demo: expanded detail of the top-ranked person, with ghfind activity and level-up criteria.
Example variant:
  {id: 'second', label: {zh: '...', en: 'Second'}, props: data => ({person: data.leaderboard[1]!})}
*/

import PersonListCard from './PersonListCard.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: PersonListCard,
  group: 'leaderboard',
  shared: true,   // Leaderboard person card: reuses real leaderboard data
  canvasOrder: 25,   // Leaderboard card after the person card and before the task card
  summary: {
    zh: '榜单人物卡的展开详情：ghfind 徽章与评分卡、贡献时间线、XP / 任务 / PR 和下一等级条件。',
    en: 'Expanded leaderboard detail: ghfind badge and score card, contribution timeline, XP / tasks / PRs and next-level criteria.',
  },
  variants: [
    {
      id: 'default',
      label: {zh: '榜首', en: 'Top contributor'},
      props: data => ({person: data.leaderboard[0]!}),   // Gallery data guarantees at least one leaderboard entry
    },
  ],
};
