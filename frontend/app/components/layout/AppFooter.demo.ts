// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
AppFooter component demo: shows the copyright year plus repository and community entries.
*/
import AppFooter from './AppFooter.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: AppFooter,
  group: 'layout',
  summary: {zh: '全站页脚：版权、GitHub 仓库和社群入口。', en: 'Global endfield footer with copyright, repository and community links.'},
  variants: [{id: 'default', label: {zh: '默认', en: 'Default'}, props: {year: 2026}}],
};
