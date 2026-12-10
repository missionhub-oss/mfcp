// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
JobsIndex component demo: shows the job list, search and company/industry filters; the component fetches /api/jobs itself.
New variant example:
  {id: 'empty', label: {zh: 'ZH label', en: 'EN label'}, props: {}}
*/

import JobsIndex from './JobsIndex.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: JobsIndex,
  group: 'jobs',
  summary: {
    zh: '招聘列表：搜索、公司/行业筛选、开放和已关闭岗位卡片。用于 /jobs/ 列表页。',
    en: 'Job board with search, company/industry filters and open/closed cards. Use for /jobs/.',
  },
  frame: 'mfcp-container mfcp-page',
  variants: [
    {
      id: 'default',
      label: {zh: '默认', en: 'Default'},
    },
  ],
};
