// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
ProfileProjects component demo: the registered project list, plus the registration JSON and entry point for unregistered users.
Adding a variant:
  {id: 'empty', label: {zh: 'No projects', en: 'No projects'}, props: {..., projects: []}}
*/

import ProfileProjects from './ProfileProjects.vue';
import type {Demo} from '../../gallery/types';
import {
  sampleMomentCount,
  sampleParticipant,
  sampleProjectItems,
  sampleProjectPath,
  sampleRegistrationSnippet,
  sampleRegisterUrl,
} from '../../gallery/samples';

const shared = {
  momentCount: sampleMomentCount,
  projectPath: sampleProjectPath,
  registrationSnippet: sampleRegistrationSnippet,
  registerUrl: sampleRegisterUrl,
};   // callbacks and registration URL shared by both variants

export const demo: Demo = {
  component: ProfileProjects,
  group: 'profile',
  summary: {
    zh: '个人主页项目面板：已登记时列出声明项目和任务推导项目；未登记时给注册 JSON 和指南入口。',
    en: 'Profile projects panel: declared and task-derived projects for registered users, or the registration JSON and guide for new users.',
  },
  frame: 'mfcp-container mfcp-page',
  variants: [
    {
      id: 'registered',
      label: {zh: '已登记', en: 'Registered'},
      props: {
        ...shared,
        person: sampleParticipant,
        login: 'zevorn',
        projects: sampleProjectItems,
      },
    },
    {
      id: 'unregistered',
      label: {zh: '未登记', en: 'Unregistered'},
      props: {
        ...shared,
        person: null,
        login: 'new-contributor',
        projects: [],
      },
      note: {
        zh: '未登记时展示可直接复制的 participants/<login>.json 和注册指南链接。',
        en: 'Unregistered users see a copy-ready participants/<login>.json and the registration guide link.',
      },
    },
  ],
};
