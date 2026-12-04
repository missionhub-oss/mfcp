// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
HomeStats component demo: four counters for community members, participants, tasks and in-progress tasks.
Example of a new variant:
  {id: 'empty', label: {zh: '...', en: 'Empty'}, props: {}}
*/

import HomeStats from './HomeStats.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: HomeStats,
  group: 'home',
  summary: {
    zh: '首页数据条：社区成员、参与者、任务总数和进行中任务，四个数字都可点击。放在首屏下方展示项目规模。',
    en: 'Home stats strip with community members, participants, total tasks and in-progress tasks, each linking onward. Use below the hero to show program scale.',
  },
  variants: [
    {
      id: 'default',
      label: {zh: '默认', en: 'Default'},
    },
  ],
};
