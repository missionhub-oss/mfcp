// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
ProfileContributions component demo: the panel that mixes moments, upstream PRs and recognitions, plus the empty state when there are no records.
Adding a variant:
  {id: 'empty', label: {zh: 'Empty', en: 'Empty'}, props: {items: [], slice: [], ...}}
*/

import ProfileContributions from './ProfileContributions.vue';
import type {Demo} from '../../gallery/types';
import {
  sampleContributionProject,
  sampleContributions,
  sampleIsMomentKind,
  sampleParticipant,
} from '../../gallery/samples';

const shared = {
  isMomentKind: sampleIsMomentKind,
  projectName: sampleContributionProject,
  history: sampleParticipant.history,
};

export const demo: Demo = {
  component: ProfileContributions,
  group: 'profile',
  summary: {
    zh: '个人主页开源时刻面板：维护者/评审/贡献时刻、上游 PR 和认可按时间倒序混排，带分页。',
    en: 'Profile contributions panel: maintainer, reviewer and contributor moments plus upstream PRs and recognitions in reverse time order, with pagination.',
  },
  frame: 'mfcp-container mfcp-page',
  variants: [
    {
      id: 'mixed',
      label: {zh: '混排记录', en: 'Mixed records'},
      props: {
        ...shared,
        items: sampleContributions,
        slice: sampleContributions,
        page: 1,
        pageCount: 1,
      },
    },
    {
      id: 'empty',
      label: {zh: '空状态', en: 'Empty'},
      props: {
        ...shared,
        items: [],
        slice: [],
        page: 1,
        pageCount: 1,
      },
      note: {
        zh: '没有时刻、PR 或认可时显示空状态，标题计数为 0。',
        en: 'With no moments, PRs or recognitions the empty text shows and the header count is zero.',
      },
    },
  ],
};
