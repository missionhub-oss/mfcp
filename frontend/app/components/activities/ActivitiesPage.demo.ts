// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

import ActivitiesPage from './ActivitiesPage.vue';
import type {Demo} from '../../gallery/types';
import {sampleTasksPayload} from '../../gallery/samples';

export const demo: Demo = {
  component: ActivitiesPage,
  group: 'tasks',
  summary: {
    zh: '活动与联合培养独立页面：展示高校与社区联合培养专题、实时进度与活动详情弹窗。',
    en: 'Standalone Activities & Joint Programs page showcasing partner groups, live KPIs and detail dialog.',
  },
  frame: 'mfcp-container',
  variants: [
    {
      id: 'default',
      label: {zh: '含联合培养专题', en: 'With joint program'},
      props: {
        payload: sampleTasksPayload,
      },
    },
    {
      id: 'empty',
      label: {zh: '暂无活动', en: 'Empty state'},
      props: {
        payload: {
          ...sampleTasksPayload,
          groups: (sampleTasksPayload.groups ?? []).filter(group => group.category !== 'partner'),
        },
      },
    },
  ],
};
