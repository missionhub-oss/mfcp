// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
AppHeader component demo: shows the site header with a task count.
*/
import AppHeader from './AppHeader.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: AppHeader,
  group: 'layout',
  summary: {zh: '全站页头：品牌、导航、语言/主题切换和账号入口。', en: 'Global endfield TopBar with brand, navigation, language/theme switches and account entry.'},
  variants: [
    {id: 'default', label: {zh: '默认', en: 'Default'}, props: {taskCount: 57}},
    {id: 'empty', label: {zh: '任务数为 0', en: 'Zero tasks'}, props: {taskCount: 0}},
  ],
};
