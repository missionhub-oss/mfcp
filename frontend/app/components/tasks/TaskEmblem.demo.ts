// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
TaskEmblem component demo: renders official open-source project logos (Zephyr, Linux, Yocto, QEMU, Humanize).
*/

import TaskEmblem from './TaskEmblem.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: TaskEmblem,
  group: 'tasks',
  summary: {
    zh: '开源项目官方 Logo 组件：直接复用 Zephyr、Linux、Yocto、QEMU、Humanize 与合作方官方标识。',
    en: 'Official open-source project and partner logo renderer.',
  },
  frame: 'mfcp-container',
  variants: [
    {id: 'zephyr', label: {zh: 'Zephyr', en: 'Zephyr'}, props: {project: 'zephyr', size: 36}},
    {id: 'linux', label: {zh: 'Linux', en: 'Linux'}, props: {project: 'linux', size: 36}},
    {id: 'yocto', label: {zh: 'Yocto', en: 'Yocto'}, props: {project: 'yocto', size: 36}},
    {id: 'qemu', label: {zh: 'QEMU', en: 'QEMU'}, props: {project: 'qemu', size: 36}},
    {id: 'humanize', label: {zh: 'Humanize', en: 'Humanize'}, props: {project: 'humanize', size: 36}},
  ],
};
