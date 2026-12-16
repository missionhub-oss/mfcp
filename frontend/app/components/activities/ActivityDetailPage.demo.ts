// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

import ActivityDetailPage from './ActivityDetailPage.vue';
import type {Demo} from '../../gallery/types';
import {sampleFacetProjectName, sampleTaskGroups, sampleTasks} from '../../gallery/samples';

const groupTasks = sampleTasks.filter(task => task.groupNumber === 500);

export const demo: Demo = {
  component: ActivityDetailPage,
  group: 'tasks',
  summary: {
    zh: '联合培养活动独立详情页：带专属分享链接与二维码生成、进度统计、活动说明与子任务清单。',
    en: 'Standalone activity detail page with shareable URL, QR code, KPI stats, program brief and sub-tasks.',
  },
  frame: 'mfcp-container',
  variants: [
    {
      id: 'default',
      label: {zh: '活动详情页', en: 'Activity detail'},
      props: {
        group: sampleTaskGroups[1]!,
        subtasks: groupTasks,
        projectName: sampleFacetProjectName,
      },
    },
  ],
};
