// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
TaskSpotlight component demo: shows the dedicated project chip shelf and active group card strip above the task board.
*/

import TaskSpotlight from './TaskSpotlight.vue';
import type {Demo} from '../../gallery/types';
import {sampleProjects, sampleTaskGroups} from '../../gallery/samples';

const projectName = (id: string) => sampleProjects.find(item => item.id === id)?.name ?? id;

const sampleGroupFacets = sampleTaskGroups.map(group => ({
  number: group.number,
  title: group.displayTitle,
  titleI18n: group.titleI18n,
  shortLabelI18n: group.shortLabelI18n,
  category: group.category ?? 'track',
  badge: group.badge ?? null,
  host: group.host ?? null,
  projects: group.projects,
  state: group.state,
  count: group.stats.total,
  total: group.stats.total,
  ready: group.stats.ready,
  claimed: group.stats.claimed,
  completed: group.stats.completed,
}));

const baseProps = {
  projects: sampleProjects,
  totalProjectCount: sampleProjects.reduce((sum, item) => sum + item.count, 0),
  groups: sampleGroupFacets,
  standaloneCount: 4,
  projectName,
};

export const demo: Demo = {
  component: TaskSpotlight,
  group: 'tasks',
  summary: {
    zh: '项目与专题导览区：首屏直接展示项目赛道与主推专题卡片，支持一键按方向或专题聚拢任务。',
    en: 'Project and group spotlight: prominent first-class entry shelves for projects and active tracks above the task list.',
  },
  frame: 'mfcp-container',
  variants: [
    {
      id: 'default',
      label: {zh: '默认总览', en: 'Overview'},
      props: {...baseProps, activeProject: 'all', activeGroup: 'all'},
    },
    {
      id: 'project-selected',
      label: {zh: '选中项目', en: 'Project selected'},
      props: {
        ...baseProps,
        activeProject: 'zephyr',
        activeGroup: 'all',
        groups: sampleGroupFacets.filter(group => group.projects.includes('zephyr')),
      },
    },
    {
      id: 'group-selected',
      label: {zh: '选中专题', en: 'Group selected'},
      props: {
        ...baseProps,
        activeProject: 'all',
        activeGroup: String(sampleGroupFacets[0]?.number ?? 'all'),
      },
    },
  ],
};
