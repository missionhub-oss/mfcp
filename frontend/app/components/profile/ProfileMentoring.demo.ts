// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
ProfileMentoring component demo: the "All mentored" and "Completed" tabs, the project-count pill and the empty state.
Adding a variant:
  {id: 'paged', label: {zh: 'Paged', en: 'Paged'}, props: {..., page: 2, pageCount: 3}}
*/

import ProfileMentoring from './ProfileMentoring.vue';
import type {Demo} from '../../gallery/types';
import {
  emptyMentorTabs,
  emptyMyTasks,
  sampleMentorTabs,
  sampleMyTasks,
  sampleParticipant,
  sampleTaskHref,
} from '../../gallery/samples';

const shared = {
  tabs: sampleMentorTabs,
  page: 1,
  pageCount: 1,
  taskHref: sampleTaskHref,
  emptyText: 'No mentoring tasks yet.',
};   // tabs, pager and empty text shared by both variants

export const demo: Demo = {
  component: ProfileMentoring,
  group: 'profile',
  summary: {
    zh: '个人主页导师面板：只显示本人指导的任务，页头带参与项目数，带 tab 和分页。',
    en: 'Profile mentoring panel: tasks the viewer mentors, with a project-count pill, tabs and pagination.',
  },
  frame: 'mfcp-container mfcp-page',
  variants: [
    {
      id: 'mentored',
      label: {zh: '全部指导', en: 'All mentored'},
      props: {
        ...shared,
        tasks: sampleMyTasks,
        tabs: sampleMentorTabs,
        active: sampleMentorTabs[0],
        items: sampleMyTasks.mentored,
        projectCount: sampleParticipant.mentoring.projectCount,
      },
    },
    {
      id: 'completed',
      label: {zh: '已完成', en: 'Completed'},
      props: {
        ...shared,
        tasks: sampleMyTasks,
        tabs: sampleMentorTabs,
        active: sampleMentorTabs[1],
        items: sampleMentorTabs[1]!.items,   // second entry in the fixed tab list
        projectCount: sampleParticipant.mentoring.projectCount,
      },
    },
    {
      id: 'empty',
      label: {zh: '空状态', en: 'Empty'},
      props: {
        ...shared,
        tasks: emptyMyTasks,
        tabs: emptyMentorTabs,
        active: emptyMentorTabs[0],
        items: [],
        projectCount: 0,
      },
      note: {
        zh: '完全没有导师任务时显示 noMentoring 文案，页头不再显示项目数 pill。',
        en: 'With no mentoring tasks the no-mentoring text shows and the project-count pill disappears.',
      },
    },
  ],
};
