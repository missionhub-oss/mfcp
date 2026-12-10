// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
ProfileHero component demo: identity, level progress, five metrics and owner actions for a registered profile; the other variant shows an unregistered public user.
Adding a variant:
  {id: 'other', label: {zh: 'Someone else', en: 'Someone else'}, props: {..., isOwn: false}}
*/

import ProfileHero from './ProfileHero.vue';
import type {Demo} from '../../gallery/types';
import {
  sampleGithubUser,
  sampleLevelBar,
  sampleParticipant,
} from '../../gallery/samples';

const shared = {
  user: sampleGithubUser,
  mentoredTotal: sampleParticipant.mentoring.total,
  mentoredCompleted: sampleParticipant.mentoring.completed,
  refreshing: false,
};   // public data and mentoring numbers shared by both variants

export const demo: Demo = {
  component: ProfileHero,
  group: 'profile',
  shared: true,   // person card: reuses real profile data
  canvasOrder: 20,   // first real card below the page header
  summary: {
    zh: '个人档案 Hero 卡：头像、身份徽章、等级进度、XP/任务/PR/导师指标、ghfind 卡和本人操作按钮。',
    en: 'Profile hero card: avatar, identity badges, level progress, XP/task/PR/mentoring metrics, ghfind card and owner actions.',
  },
  frame: 'mfcp-container mfcp-page',
  variants: [
    {
      id: 'registered',
      label: {zh: '已登记 · 本人', en: 'Registered · owner'},
      props: {
        ...shared,
        person: sampleParticipant,
        levelBar: sampleLevelBar,
        isOwn: true,
        sharePath: 'zevorn/',
      },
    },
    {
      id: 'unregistered',
      label: {zh: '未登记公开资料', en: 'Unregistered public user'},
      props: {
        ...shared,
        person: null,
        levelBar: null,
        isOwn: false,
        sharePath: 'profile/?user=zevorn',
      },
      note: {
        zh: '没有 MFCP 档案时只显示 GitHub 公开身份和复制链接，等级与指标隐藏。',
        en: 'Without an MFCP profile only the public GitHub identity and copy-link action show; level and metrics are hidden.',
      },
    },
  ],
};
