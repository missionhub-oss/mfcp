// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
TaskMilestoneDock component demo: interactive bottom progression dock for Group stage tracks,
signed-in personal level progression (with +XP hover preview), and overview stats.
*/

import TaskMilestoneDock from './TaskMilestoneDock.vue';
import type {Demo} from '../../gallery/types';
import {
  sampleParticipant,
  sampleProjects,
  sampleSearchTasks,
  sampleTaskGroups,
} from '../../gallery/samples';

const projectStats = Object.fromEntries(
  sampleProjects.map(project => [
    project.id,
    {total: Math.max(project.count, 4), available: 2, claimed: 1, completed: 1},
  ]),
);

const baseProps = {
  selectedGroup: null,
  groupTasks: [],
  activeProject: null,
  projectStats,
  stats: {total: 24, available: 10, claimed: 6, completed: 8, closed: 0},
  signedIn: false,
  accountProfile: null,
  profileHref: '/profile/',
  hoveredTask: null,
  rulesPoints: [0, 10, 30, 60, 100],
};

export const demo: Demo = {
  component: TaskMilestoneDock,
  group: 'tasks',
  summary: {
    zh: '任务广场底部里程碑进度栏：展示专题阶段节点或个人等级晋级轨道，并随悬停任务实时联动预览。',
    en: 'Bottom milestone progression dock with clickable group stage nodes and live +XP hover preview.',
  },
  frame: 'mfcp-container',
  variants: [
    {
      id: 'group',
      label: {zh: '专题阶段节点', en: 'Group stage nodes'},
      props: {
        ...baseProps,
        selectedGroup: sampleTaskGroups[0] ?? null,
        groupTasks: sampleSearchTasks.slice(0, 6),
        hoveredTask: sampleSearchTasks[0] ?? null,
      },
    },
    {
      id: 'signed-in',
      label: {zh: '个人经验预览', en: 'Personal XP preview'},
      props: {
        ...baseProps,
        signedIn: true,
        accountProfile: sampleParticipant,
        hoveredTask: sampleSearchTasks[0] ?? null,
      },
    },
    {
      id: 'guest',
      label: {zh: '游客总览', en: 'Guest overview'},
      props: baseProps,
    },
  ],
};
