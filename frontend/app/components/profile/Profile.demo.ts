// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Profile component demo: the full profile page for a registered profile, and the sign-in card when there is no session.
Adding a variant:
  {id: 'lookup', label: {zh: 'Lookup', en: 'Lookup'}, props: {lookup: 'octocat'}}
*/

import Profile from './Profile.vue';
import type {Demo} from '../../gallery/types';
import {sampleParticipant} from '../../gallery/samples';

export const demo: Demo = {
  component: Profile,
  group: 'profile',
  summary: {
    zh: '个人主页组装：决定显示登录卡还是档案，再把数据分给等级条、项目、任务、开源时刻和导师面板。',
    en: 'Profile page assembly: chooses the sign-in card or the dashboard, then distributes data to the level bar, projects, tasks, contributions and mentoring panels.',
  },
  frame: 'mfcp-container mfcp-page',
  variants: [
    {
      id: 'registered',
      label: {zh: '已登记档案', en: 'Registered profile'},
      props: {
        person: sampleParticipant,
        leaderboardCount: 128,
        rules: null,
      },
      note: {
        zh: '任务面板会在浏览器里读取构建快照；头像来自外链，离线时回退到字母。',
        en: 'The task panels read the build snapshot in the browser; avatars are remote and fall back to initials offline.',
      },
    },
    {
      id: 'signed-out',
      label: {zh: '未登录', en: 'Signed out'},
      note: {
        zh: '没有 person、lookup 和本地会话时只显示登录卡；画廊不写入会话，通常就是这一种。',
        en: 'With no person, lookup or local session only the sign-in card shows. The gallery does not write a session, so this is the usual state.',
      },
    },
  ],
};
