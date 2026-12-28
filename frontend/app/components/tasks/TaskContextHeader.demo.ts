// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
TaskContextHeader component demo: borderless channel title row + feather-light 1-line Project Ribbon.
*/

import TaskContextHeader from './TaskContextHeader.vue';
import type {Demo} from '../../gallery/types';
import {
  sampleMyTaskCounts,
  sampleProjects,
  sampleTaskGroups,
} from '../../gallery/samples';

const projectName = (id: string) => sampleProjects.find(item => item.id === id)?.name ?? id;

const baseProps = {
  projects: sampleProjects,
  totalProjectCount: sampleProjects.reduce((sum, item) => sum + item.count, 0),
  activeProject: null,
  selectedGroup: null,
  activeGroupKey: 'all',
  beginnerActive: false,
  mine: 'all',
  myTaskCounts: sampleMyTaskCounts,
  projectName,
};

export const demo: Demo = {
  component: TaskContextHeader,
  group: 'tasks',
  summary: {
    zh: '任务中心顶部抬头与轻量项目切换条：极简标题行配合一键切换开源项目。',
    en: 'Borderless mission center header with a single-line project ribbon.',
  },
  frame: 'mfcp-container',
  variants: [
    {
      id: 'overview',
      label: {zh: '总览', en: 'Overview'},
      props: baseProps,
    },
    {
      id: 'group',
      label: {zh: '专题', en: 'Group'},
      props: {
        ...baseProps,
        selectedGroup: sampleTaskGroups[0] ?? null,
        activeGroupKey: String(sampleTaskGroups[0]?.number ?? 'all'),
      },
    },
    {
      id: 'project',
      label: {zh: '项目', en: 'Project'},
      props: {
        ...baseProps,
        activeProject: sampleProjects[0] ?? null,
      },
    },
  ],
};
