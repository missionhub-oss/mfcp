// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
TaskDetail component demo: shows the task detail with the endfield Dialog open, and the closed state when no task is selected.
New variant example:
  {id: 'closed-task', label: {zh: 'ZH label', en: 'Closed task'}, props: {activeTask: sampleTasks[5], projectName}}
*/

import TaskDetail from './TaskDetail.vue';
import type {Demo} from '../../gallery/types';
import {
  sampleFacetProjectName,
  sampleTasks,
} from '../../gallery/samples';

const openTask = (index: number) => ({
  activeTask: sampleTasks[index],
  projectName: sampleFacetProjectName,
});   // open the given task; all other props are the same

export const demo: Demo = {
  component: TaskDetail,
  group: 'tasks',
  summary: {
    zh: '任务详情弹窗：徽章、认领人、导师、作者、时间、正文和 GitHub 入口；由深链接或卡片按钮打开。',
    en: 'Task detail dialog: badges, assignee, mentor, author, dates, body and GitHub link. Opened by a deep link or card button.',
  },
  frame: 'mfcp-container',
  variants: [
    {
      id: 'available',
      label: {zh: '可申领任务', en: 'Available task'},
      props: openTask(0),
      note: {
        zh: '弹窗用 endfield Dialog 打开，按 Esc、点关闭按钮或遮罩收起后再选其他组件。',
        en: 'The dialog uses endfield Dialog. Press Esc, the close button or the backdrop before switching to another component.',
      },
    },
    {
      id: 'completed',
      label: {zh: '已完成任务', en: 'Completed task'},
      props: openTask(3),
    },
    {
      id: 'dismissed',
      label: {zh: '未选中任务', en: 'No task selected'},
      props: {activeTask: null, projectName: sampleFacetProjectName},
      note: {
        zh: 'activeTask 为空时不显示弹窗；真实页面在关闭详情后回到这个状态。',
        en: 'With no active task the dialog stays closed; the real page returns to this state after closing a detail.',
      },
    },
  ],
};
