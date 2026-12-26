// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
TaskDetail component demo: shows the task detail with the endfield Drawer open, and the closed state when no task is selected.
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
    zh: '任务详情抽屉：先看前置任务、申领人和导师，再看正文，最后是作者与时间；底部是 GitHub 入口。由深链接或任务卡片打开。',
    en: 'Task detail drawer: prerequisites, assignee and mentor first, then the body, then author and dates, with the GitHub link in the footer. Opened by a deep link or a task card.',
  },
  frame: 'mfcp-container',
  variants: [
    {
      id: 'available',
      label: {zh: '可申领任务', en: 'Available task'},
      props: openTask(0),
      note: {
        zh: '按 Esc、点关闭按钮或遮罩收起抽屉后再选其他组件。',
        en: 'Press Esc, the close button or the backdrop before switching to another component.',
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
        zh: 'activeTask 为空时不显示抽屉；真实页面在关闭详情后回到这个状态。',
        en: 'With no active task the drawer stays closed; the real page returns to this state after closing a detail.',
      },
    },
  ],
};
