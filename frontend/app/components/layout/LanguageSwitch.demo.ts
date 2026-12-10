// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
LanguageSwitch component demo: Chinese / English switching.
*/
import LanguageSwitch from './LanguageSwitch.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: LanguageSwitch,
  group: 'layout',
  summary: {zh: '中文 / English 语言切换。', en: 'Chinese / English locale switch.'},
  variants: [{id: 'default', label: {zh: '默认', en: 'Default'}}],
};
