// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
TaskHero component demo: shows the three sync bar states: snapshot, syncing and sync failed.
New variant example:
  {id: 'live', label: {zh: 'ZH label', en: 'Live'}, props: {syncing: false, syncMode: 'live', syncTimeIso: new Date().toISOString()}}
*/

import TaskHero from './TaskHero.vue';
import type {Demo} from '../../gallery/types';
import {sampleTasksPayload} from '../../gallery/samples';

const builtAt = sampleTasksPayload.builtAt;   // build time used by the header time bar

export const demo: Demo = {
  component: TaskHero,
  group: 'tasks',
  summary: {
    zh: '任务页页头：标题、说明、快照时间、实时同步按钮和“发起任务”入口。放在任务广场最上方。',
    en: 'Task plaza hero: title, description, snapshot time, live sync button and the propose-task link. Use at the top of the tasks page.',
  },
  frame: 'mfcp-container',
  variants: [
    {
      id: 'snapshot',
      label: {zh: '快照', en: 'Snapshot'},
      props: {syncing: false, syncMode: 'snapshot', syncTimeIso: builtAt},
    },
    {
      id: 'syncing',
      label: {zh: '同步中', en: 'Syncing'},
      props: {syncing: true, syncMode: 'snapshot', syncTimeIso: builtAt},
    },
    {
      id: 'error',
      label: {zh: '同步失败', en: 'Sync failed'},
      props: {syncing: false, syncMode: 'error', syncTimeIso: builtAt},
    },
  ],
};
