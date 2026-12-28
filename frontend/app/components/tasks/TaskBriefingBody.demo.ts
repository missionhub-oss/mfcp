// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
TaskBriefingBody component demo: renders themed Endfield section cards for task Markdown chapters.
*/

import TaskBriefingBody from './TaskBriefingBody.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: TaskBriefingBody,
  group: 'tasks',
  summary: {
    zh: '任务简报章节卡片组：按问题背景、目标与交付、验收条件、参考资料等章节渲染不同主题卡片。',
    en: 'Themed mission briefing section cards for Background, Goals, Acceptance Criteria and References.',
  },
  frame: 'mfcp-container',
  variants: [
    {
      id: 'default',
      label: {zh: '多章节卡片', en: 'Multi-section cards'},
      props: {
        issueKey: 557,
        lang: 'zh-CN',
        sections: [
          {kind: 'background', html: '<h3>问题背景</h3><p>STM32 XSPI NOR Flash 驱动需要在不同容量模式下保持擦除粒度一致。</p>'},
          {kind: 'goals', html: '<h3>目标与交付内容</h3><ul><li>梳理 XSPI 扇区擦除选择逻辑</li><li>补充 Twister 回归测试</li></ul>'},
          {kind: 'acceptance', html: '<h3>验收条件</h3><ul><li>上游 PR 通过 CI 并合入</li><li>实机或仿真验证擦写日志完整</li></ul>'},
          {kind: 'references', html: '<h3>参考资料</h3><ul><li><code>drivers/flash/flash_stm32_xspi.c</code></li></ul>'},
        ],
      },
    },
  ],
};
