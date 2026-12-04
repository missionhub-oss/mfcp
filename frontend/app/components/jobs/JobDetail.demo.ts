// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
JobDetail component demo: shows the two detail states, open role and closed role.
New variant example:
  {id: 'closed', label: {zh: 'ZH label', en: 'EN label'}, props: data => ({job: {...data.jobs[0], status: 'closed'}})}
*/

import JobDetail from './JobDetail.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: JobDetail,
  group: 'jobs',
  summary: {
    zh: '单篇招聘详情：岗位元信息、目录、投递入口和关闭提示。用于 /jobs/<slug>/。',
    en: 'Single job page with metadata, table of contents, apply links and a closed-state notice. Use for /jobs/<slug>/.',
  },
  frame: 'mfcp-container mfcp-page',
  variants: [
    {
      id: 'open',
      label: {zh: '开放岗位', en: 'Open role'},
      props: data => ({job: data.jobs[0]}),   // has an apply link and email
    },
    {
      id: 'closed',
      label: {zh: '已关闭', en: 'Closed role'},
      props: data => ({job: {...(data.jobs[1] ?? data.jobs[0]), status: 'closed'}}),   // hides apply buttons and shows the closed banner
    },
  ],
};
