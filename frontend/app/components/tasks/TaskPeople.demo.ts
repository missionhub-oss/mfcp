// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

import TaskPeople from './TaskPeople.vue';
import type {Demo} from '../../gallery/types';
import {sampleTasks} from '../../gallery/samples';

export const demo: Demo = {
  component: TaskPeople,
  group: 'tasks',
  summary: {
    zh: '一行 GitHub 人员：头像和用户名，点击打开主页。用于详情抽屉里的申领人与导师。',
    en: 'A row of GitHub people with avatar and login, linking to their profiles. Used for assignees and mentors in the detail drawers.',
  },
  frame: 'mfcp-container',
  variants: [
    {
      id: 'mentors',
      label: {zh: '导师', en: 'Mentors'},
      props: {people: sampleTasks[0]!.mentorDetails},
    },
  ],
};
