// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
ProseBody component demo: endfield prose layout shared by news, blogs, jobs, project bodies and task details.
*/
import ProseBody from './ProseBody.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: ProseBody,
  group: 'content',
  summary: {zh: 'Markdown 正文的 endfield 排版容器。', en: 'Endfield prose container for sanitized Markdown HTML.'},
  variants: [{
    id: 'default',
    label: {zh: '默认', en: 'Default'},
    props: {lang: 'zh-CN', html: '<h2>示例标题</h2><p>这是正文段落，使用 endfield 的字体、间距和颜色令牌。</p><ul><li>列表项一</li><li>列表项二</li></ul>'},
  }],
};
