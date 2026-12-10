// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
ThemeSwitch component demo: endfield light/dark theme switching.
*/
import ThemeSwitch from './ThemeSwitch.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: ThemeSwitch,
  group: 'layout',
  summary: {zh: '日间 / 夜间主题切换，写入 ef-theme。', en: 'Light/dark switch backed by endfield useTheme and ef-theme.'},
  variants: [{id: 'default', label: {zh: '默认', en: 'Default'}}],
};
