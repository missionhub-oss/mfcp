// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
TaskRail component demo: collapsible accordion left sidebar with protruding brand-red active tab
and official open-source project/partner logos.
*/

import TaskRail from './TaskRail.vue';
import type {Demo} from '../../gallery/types';
import {
  sampleGithubUser,
  sampleMyTaskCounts,
  sampleParticipant,
  sampleProjects,
  sampleTaskGroups,
} from '../../gallery/samples';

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
  totalOverviewCount: sampleProjects.reduce((sum, item) => sum + item.count, 0),
  activeProject: 'all',
  groups: sampleGroupFacets,
  activeGroup: 'all',
  standaloneCount: 4,
  beginnerActive: false,
  mine: 'all',
  myTaskCounts: sampleMyTaskCounts,
  signedIn: true,
  accountUser: sampleGithubUser,
  accountProfile: sampleParticipant,
  profileHref: '/profile/',
  collapsed: false,
};

export const demo: Demo = {
  component: TaskRail,
  group: 'tasks',
  summary: {
    zh: '可展开折叠的任务中心左侧栏：支持分组手风琴折叠与整栏收起，复用开源项目官方 Logo。',
    en: 'Collapsible Endfield left sidebar with accordion sections, whole-rail collapse, and official project logos.',
  },
  frame: 'mfcp-container',
  variants: [
    {
      id: 'default',
      label: {zh: '展开态', en: 'Expanded'},
      props: baseProps,
    },
    {
      id: 'group-active',
      label: {zh: '选中专题', en: 'Group active'},
      props: {
        ...baseProps,
        activeGroup: String(sampleGroupFacets[0]?.number ?? 'all'),
      },
    },
    {
      id: 'collapsed',
      label: {zh: '收起态', en: 'Collapsed'},
      props: {
        ...baseProps,
        collapsed: true,
      },
    },
  ],
};
