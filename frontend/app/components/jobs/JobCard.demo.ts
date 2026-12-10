// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
JobCard component demo: shows a complete job card with company, industry, date, title, summary and role metadata.
New variant example:
  {id: 'closed', label: {zh: 'ZH label', en: 'EN label'}, props: data => ({job: data.jobs.find(job => job.status === 'closed')!})}
*/

import JobCard from './JobCard.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: JobCard,
  group: 'jobs',
  shared: true,   // job card: reuses real job data
  canvasOrder: 36,   // after the jobs list, before the event cards
  summary: {
    zh: '单张招聘卡片：公司、行业、发布日期、标题、摘要、地点、类型、薪资和跳转箭头。',
    en: 'A single job card: company, industry, publish date, title, summary, location, type and salary.',
  },
  frame: 'mfcp-container mfcp-page',
  variants: [
    {
      id: 'default',
      label: {zh: '默认', en: 'Default'},
      props: data => ({job: data.jobs[0]!}),   // the gallery sample only uses the first job
    },
  ],
};
