// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
TaskAccountBanner component demo: shows the signed-out prompt, and identity, level, experience and my-task segments when signed in.
New variant example:
  {id: 'mine-claimed', label: {zh: 'ZH label', en: 'My claimed'}, props: {signedIn: true, ..., mine: 'claimed'}}
*/

import TaskAccountBanner from './TaskAccountBanner.vue';
import type {Demo} from '../../gallery/types';
import {
  sampleGithubUser,
  sampleMyTaskCounts,
  sampleParticipant,
} from '../../gallery/samples';

export const demo: Demo = {
  component: TaskAccountBanner,
  group: 'tasks',
  summary: {
    zh: '任务页账号条：未登录时给登录入口，登录后显示 GitHub 身份、等级、XP 和“我的任务”筛选。',
    en: 'Task page account banner: sign-in prompt when signed out, or GitHub identity, level, XP and my-task filters when signed in.',
  },
  frame: 'mfcp-container',
  variants: [
    {
      id: 'signed-out',
      label: {zh: '未登录', en: 'Signed out'},
      props: {
        signedIn: false,
        accountUser: null,
        accountProfile: null,
        mine: 'all',
        myTaskCounts: sampleMyTaskCounts,
        profileHref: '#profile',
      },
    },
    {
      id: 'signed-in',
      label: {zh: '已登录', en: 'Signed in'},
      props: {
        signedIn: true,
        accountUser: sampleGithubUser,
        accountProfile: sampleParticipant,
        mine: 'all',
        myTaskCounts: sampleMyTaskCounts,
        profileHref: '#profile',
      },
    },
  ],
};
