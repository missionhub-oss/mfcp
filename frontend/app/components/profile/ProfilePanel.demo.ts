// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
ProfilePanel component demo: the default endfield header, title count and footer pager.
Usage example:
  {id: 'paged', label: {zh: 'Header and pager', en: 'Header and pager'}, props: {..., page: 2, pageCount: 3}}
*/

import {h} from 'vue';
import {Tag} from 'endfield-ui';
import ProfilePanel from './ProfilePanel.vue';
import type {Demo} from '../../gallery/types';

// Default panel body: layout only, no dependency on the old profile-panel-body styles.
const bodyStyle = {padding: '1rem', color: 'var(--ef-ink-secondary)', fontSize: 'var(--ef-text-sm)'};
const simpleSlots = {
  default: () => [h('div', {style: bodyStyle}, 'Panel body comes from the parent slot.')],
};

// Paged panel: header pill on the right, body and a single pager bar together.
const pagedSlots = {
  'head-extra': () => [h(Tag, {variant: 'outline', size: 'sm'}, () => 'LIVE')],
  default: () => [h('div', {style: bodyStyle}, 'Page 2 of a paged panel.')],
};

export const demo: Demo = {
  component: ProfilePanel,
  group: 'profile',
  shared: true,   // the four panels share this shell
  canvasOrder: 29,   // sits right after the Hero card
  summary: {
    zh: '个人主页面板外壳：四个面板共用的 endfield 标题带、计数、工具区和底部分页。',
    en: 'Profile panel shell: the shared endfield title band, count, tools and pagination for the four profile panels.',
  },
  frame: 'mfcp-container mfcp-page',
  variants: [
    {
      id: 'simple',
      label: {zh: '默认', en: 'Default'},
      props: {title: '参与任务', count: 6, index: '02'},
      slots: simpleSlots,
    },
    {
      id: 'paged',
      label: {zh: '页头与分页', en: 'Header and pager'},
      props: {title: '开源时刻', count: 8, index: '03', page: 2, pageCount: 3, pagerKind: 'contrib'},
      slots: pagedSlots,
      note: {
        zh: '页数大于 1 时底部出现 endfield Pagination；页头右侧由 head-extra 插槽决定。',
        en: 'Pagination appears when pageCount is above 1; the right side of the header comes from the head-extra slot.',
      },
    },
  ],
};
