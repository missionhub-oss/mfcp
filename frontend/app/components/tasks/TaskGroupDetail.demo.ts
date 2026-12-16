// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

import TaskGroupDetail from './TaskGroupDetail.vue';
import type {Demo} from '../../gallery/types';
import {
  sampleFacetProjectName,
  sampleTaskGroups,
  sampleTasks,
} from '../../gallery/samples';

const groupTasks = sampleTasks.filter(task => task.groupNumber === 500);

export const demo: Demo = {
  component: TaskGroupDetail,
  group: 'tasks',
  summary: {
    zh: '专题详情弹窗：展示 Group 信息、按阶段排列的子任务清单与专题背景正文。',
    en: 'Group detail dialog showing milestone metadata, ordered sub-task checklist and rendered Markdown body.',
  },
  frame: 'mfcp-container',
  variants: [
    {
      id: 'open',
      label: {zh: '展开专题弹窗', en: 'Open group dialog'},
      props: {
        activeGroup: sampleTaskGroups[0]!,
        subtasks: groupTasks,
        projectName: sampleFacetProjectName,
      },
    },
    {
      id: 'partner',
      label: {zh: '联合培养专项弹窗', en: 'Joint program dialog'},
      props: {
        activeGroup: sampleTaskGroups[1]!,
        subtasks: groupTasks,
        projectName: sampleFacetProjectName,
      },
    },
    {
      id: 'dismissed',
      label: {zh: '未选中专题', en: 'Closed'},
      props: {
        activeGroup: null,
        subtasks: [],
        projectName: sampleFacetProjectName,
      },
    },
  ],
};
