// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
TaskAccountBanner component demo: identity, level and experience of a signed-in visitor plus the my-task shortcuts.
New variant example:
  {id: 'review', label: {zh: 'ZH label', en: 'My reviews'}, props: {...signedIn, mine: 'review'}}
*/

import TaskAccountBanner from './TaskAccountBanner.vue';
import type {Demo} from '../../gallery/types';
import {
  sampleGithubUser,
  sampleMyTaskCounts,
  sampleParticipant,
} from '../../gallery/samples';

const signedIn = {
  accountUser: sampleGithubUser,
  accountProfile: sampleParticipant,
  mine: 'all',
  myTaskCounts: sampleMyTaskCounts,
  profileHref: '/profile/',
};

export const demo: Demo = {
  component: TaskAccountBanner,
  group: 'tasks',
  summary: {
    zh: '任务页账号行：登录后显示 GitHub 身份、等级、XP 和“我的任务”快捷筛选。',
    en: 'Task page account line: GitHub identity, level, XP and my-task shortcuts for a signed-in visitor.',
  },
  frame: 'mfcp-container',
  variants: [
    {
      id: 'default',
      label: {zh: '默认', en: 'Default'},
      props: signedIn,
    },
    {
      id: 'mine-claimed',
      label: {zh: '只看我申领的', en: 'Claimed by me'},
      props: {...signedIn, mine: 'claimed'},
    },
  ],
};
