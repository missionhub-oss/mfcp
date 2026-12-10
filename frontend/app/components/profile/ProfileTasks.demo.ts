// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
ProfileTasks component demo: the "In progress" and "Completed" tabs plus the empty state.
Adding a variant:
  {id: 'paged', label: {zh: 'Paged', en: 'Paged'}, props: {..., page: 2, pageCount: 2}}
*/

import ProfileTasks from './ProfileTasks.vue';
import type {Demo} from '../../gallery/types';
import {
  emptyMyTasks,
  emptyTaskTabs,
  sampleMyTasks,
  sampleTaskHref,
  sampleTaskTabs,
} from '../../gallery/samples';

const shared = {
  tasks: sampleMyTasks,
  tabs: sampleTaskTabs,
  page: 1,
  pageCount: 1,
  taskHref: sampleTaskHref,
};   // tasks and pager shared by the two populated variants

export const demo: Demo = {
  component: ProfileTasks,
  group: 'profile',
  summary: {
    zh: '个人主页参与任务面板：只显示本人认领和完成的任务，带 tab 计数、页头入口和分页。',
    en: 'Profile tasks panel: claimed and completed tasks for the viewer, with tab counts, a plaza link and pagination.',
  },
  frame: 'mfcp-container mfcp-page',
  variants: [
    {
      id: 'claimed',
      label: {zh: '进行中', en: 'Claimed'},
      props: {
        ...shared,
        active: sampleTaskTabs[0],
        items: sampleMyTasks.claimed,
      },
    },
    {
      id: 'completed',
      label: {zh: '已完成', en: 'Completed'},
      props: {
        ...shared,
        active: sampleTaskTabs[1],
        items: sampleMyTasks.completed,
      },
    },
    {
      id: 'empty',
      label: {zh: '空状态', en: 'Empty'},
      props: {
        ...shared,
        tasks: emptyMyTasks,
        tabs: emptyTaskTabs,
        active: emptyTaskTabs[0],
        items: [],
      },
      note: {
        zh: '没有认领或完成任务时显示空状态文案，页头计数同步变成 0。',
        en: 'With no claimed or completed tasks the empty text shows and the header count drops to zero.',
      },
    },
  ],
};
