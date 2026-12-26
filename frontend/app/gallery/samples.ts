// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
A small sample set shared by the tasks page and profile demos: tasks, participants, facets and pagination params.
For gallery previews only; it takes no part in real page requests. Real data still comes from /api/tasks, /api/profile and the build snapshot.
Usage:
  import {sampleTasks, sampleParticipant, sampleTasksPayload} from '~/gallery/samples';
  props: {task: sampleTasks[0]}
  props: {person: sampleParticipant, projects: sampleProjectItems}
*/

import type {Participant, TaskGroupItem, TaskItem, TaskTag} from '~~/shared/types';
import type {MyTasks} from '~/composables/useAccount';
import {needsReview} from '@mfcp/shared/task-issue.mjs';
import type {
  MyTaskCounts,
  ProjectFacet,
  SearchTask,
  TaskFilterState,
  TasksPayload,
} from '~/components/tasks/useTasksPage';
import type {LevelBar, ProfileTaskTab} from '~/components/profile/useProfile';

// --- Helpers: tags, people and avatars ---

const tag = (id: string, zh: string, en: string): TaskTag => ({id, label: {zh, en}});   // a bilingual tag

const person = (id: number, login: string) => ({
  id,
  login,
  avatarUrl: `https://avatars.githubusercontent.com/u/${id}?s=64`,   // real avatar URL so previews match production
  url: `https://github.com/${login}`,
});

const avatar = (githubId: number) => `https://avatars.githubusercontent.com/u/${githubId}?s=96`;   // profile avatar

const projectName = (zh: string, en: string) => ({zh, en});          // bilingual shape of a project name

const summary = (zh: string, en: string) => ({zh, en});              // bilingual shape of a summary

// --- Task samples: available, claimed, completed, closed and multiple projects ---

const baseTask = {
  state: 'open',
  stateReason: null,
  labels: [],
  tags: [],
  tagDetails: [],
  assignees: [],
  mentors: [],
  mentorDetails: [],
  comments: 0,
  createdAt: '2026-11-20T08:00:00Z',
  updatedAt: '2026-11-28T10:00:00Z',
  closedAt: null,
  objectives: [],
  summary: '',
  bodyHtml: '',
};

export const sampleTasks: TaskItem[] = [
  {
    ...baseTask,
    number: 410,
    title: '[Task] Zephyr：优化操作系统运行时与模型算子性能',
    displayTitle: 'Zephyr：优化操作系统运行时与模型算子性能',
    titleI18n: {zh: 'Zephyr：优化操作系统运行时与模型算子性能', en: 'Zephyr: optimize OS runtime and model operator performance'},
    url: 'https://github.com/missionhub-oss/mfcp/issues/410',
    status: 'available',
    level: 3,
    xp: 60,
    year: 2026,
    projects: ['zephyr'],
    labels: ['project/zephyr', 'difficulty/level3', '2026'],
    tags: ['npu-accel'],
    tagDetails: [tag('npu-accel', '加速与仿真', 'NPU & Accel')],
    mentors: ['zevorn'],
    mentorDetails: [person(62325246, 'zevorn')],
    author: person(62325246, 'zevorn'),
    summary: '围绕 Zephyr OS 运行时与模型算子两条主线完成剖析、实现与实测验证。',
    objectives: [
      '建立可复现的性能剖析基线',
      '完成至少两项 OS 或算子层面的优化',
    ],
    groupNumber: 500,
    groupTitle: 'Zephyr: llm-on-zephyr on RK3588',
    groupOrder: 1,
    blockedBy: [
      {
        number: 406,
        title: 'Zephyr：为 llm-on-zephyr 新增 RK3588 硬件 CPU 支持',
        titleI18n: {zh: 'Zephyr：为 llm-on-zephyr 新增 RK3588 硬件 CPU 支持', en: 'Zephyr: add RK3588 hardware CPU support to llm-on-zephyr'},
        status: 'claimed',
      },
    ],
    blocking: [],
    isBlocked: true,
    bodyHtml: '<h3>问题背景</h3><p>围绕 OS 运行时和模型算子两条主线做性能优化，并提交可复现的基准报告。</p>',
    bodyHtmlEn: '<h3>Background</h3><p>Optimize the OS runtime and the model operators, and submit a reproducible benchmark report.</p>',
  },
  {
    ...baseTask,
    number: 406,
    title: '[Task] Zephyr：为 llm-on-zephyr 新增 RK3588 硬件 CPU 支持',
    displayTitle: 'Zephyr：为 llm-on-zephyr 新增 RK3588 硬件 CPU 支持',
    titleI18n: {zh: 'Zephyr：为 llm-on-zephyr 新增 RK3588 硬件 CPU 支持', en: 'Zephyr: add RK3588 hardware CPU support to llm-on-zephyr'},
    url: 'https://github.com/missionhub-oss/mfcp/issues/406',
    status: 'claimed',
    level: 3,
    xp: 60,
    year: 2026,
    projects: ['zephyr'],
    labels: ['project/zephyr', 'difficulty/level3', '2026'],
    tags: ['board-soc', 'npu-accel'],
    tagDetails: [
      tag('board-soc', '板级与 SoC', 'Board & SoC'),
      tag('npu-accel', '加速与仿真', 'NPU & Accel'),
    ],
    assignees: [person(116487680, 'Mryzyyzy')],
    mentors: ['zevorn'],
    mentorDetails: [person(62325246, 'zevorn')],
    author: person(62325246, 'zevorn'),
    comments: 1,
    groupNumber: 500,
    groupTitle: 'Zephyr: llm-on-zephyr on RK3588',
    groupOrder: 0,
    blockedBy: [],
    blocking: [
      {
        number: 410,
        title: 'Zephyr：优化操作系统运行时与模型算子性能',
        titleI18n: {zh: 'Zephyr：优化操作系统运行时与模型算子性能', en: 'Zephyr: optimize OS runtime and model operator performance'},
        status: 'available',
      },
    ],
    isBlocked: false,
    summary: '在真实 RK3588 硬件上让 Qwen3-0.6B 推理引擎稳定运行。',
    bodyHtml: '<h3>问题背景</h3><p>新增 RK3588 板级配置、内存布局和异构八核调度，完成真机基准验证。</p>',
    bodyHtmlEn: '<h3>Background</h3><p>Add the RK3588 board configuration, memory layout and eight-core scheduling, then benchmark on a real board.</p>',
  },
  {
    ...baseTask,
    number: 390,
    title: '[Task] Linux：为新的传感器总线补充驱动冒烟测试',
    displayTitle: 'Linux：为新的传感器总线补充驱动冒烟测试',
    titleI18n: {zh: 'Linux：为新的传感器总线补充驱动冒烟测试', en: 'Linux: add driver smoke tests for the new sensor bus'},
    url: 'https://github.com/missionhub-oss/mfcp/issues/390',
    status: 'claimed',
    level: 2,
    xp: 30,
    year: 2026,
    projects: ['linux'],
    labels: ['project/linux', 'difficulty/level2', '2026'],
    tags: ['driver'],
    tagDetails: [tag('driver', '驱动与外设', 'Drivers')],
    assignees: [person(195621032, 'yydawx')],
    author: person(62325246, 'zevorn'),
    comments: 2,
    summary: '为新的传感器总线补一组可重复运行的内核驱动冒烟测试。',
    bodyHtml: '<h3>问题背景</h3><p>补齐传感器总线驱动的冒烟测试，覆盖探测、读数和卸载路径。</p>',
    bodyHtmlEn: '<h3>Background</h3><p>Cover the probe, read and remove paths of the sensor bus driver with smoke tests.</p>',
  },
  {
    ...baseTask,
    number: 356,
    title: '[Task] Humanize：用双语示例重写 Agent 指南',
    displayTitle: 'Humanize：用双语示例重写 Agent 指南',
    titleI18n: {zh: 'Humanize：用双语示例重写 Agent 指南', en: 'Humanize: rewrite the agent guide with bilingual examples'},
    url: 'https://github.com/missionhub-oss/mfcp/issues/356',
    status: 'completed',
    level: 2,
    xp: 30,
    year: 2025,
    projects: ['humanize'],
    labels: ['project/humanize', 'difficulty/level2', '2025'],
    tags: ['docs', 'web-remote'],
    tagDetails: [
      tag('docs', '文档与译文', 'Docs & i18n'),
      tag('web-remote', '界面与远程', 'Web & Remote'),
    ],
    assignees: [person(195621032, 'yydawx')],
    mentors: ['zevorn'],
    mentorDetails: [person(62325246, 'zevorn')],
    author: person(62325246, 'zevorn'),
    comments: 4,
    updatedAt: '2026-01-18T09:30:00Z',
    closedAt: '2026-01-18T09:30:00Z',
    state: 'closed',
    stateReason: 'completed',
    summary: '重写 Agent 指南，补上中英双语示例和可复制的调用片段。',
    bodyHtml: '<h3>问题背景</h3><p>把 Agent 指南改成双语示例，并补齐每个示例的运行结果。</p>',
    bodyHtmlEn: '<h3>Background</h3><p>Give the agent guide bilingual examples and show what each of them prints.</p>',
  },
  {
    ...baseTask,
    number: 342,
    title: '[Task] Yocto：翻译层创建教程',
    displayTitle: 'Yocto：翻译层创建教程',
    titleI18n: {zh: 'Yocto：翻译层创建教程', en: 'Yocto: translate the layer creation tutorial'},
    url: 'https://github.com/missionhub-oss/mfcp/issues/342',
    status: 'completed',
    level: 1,
    xp: 15,
    year: 2025,
    projects: ['yocto'],
    labels: ['project/yocto', 'difficulty/level1', '2025'],
    tags: ['docs'],
    tagDetails: [tag('docs', '文档与译文', 'Docs & i18n')],
    assignees: [person(169465461, 'Ivans-11')],
    mentors: ['zevorn'],
    mentorDetails: [person(62325246, 'zevorn')],
    author: person(62325246, 'zevorn'),
    comments: 3,
    updatedAt: '2025-12-09T06:10:00Z',
    closedAt: '2025-12-09T06:10:00Z',
    state: 'closed',
    stateReason: 'completed',
    summary: '把 Yocto 层创建教程翻译成中文，并校对命令输出。',
    bodyHtml: '<h3>问题背景</h3><p>翻译层创建教程，保持命令、路径和输出和英文版一致。</p>',
    bodyHtmlEn: '<h3>Background</h3><p>Translate the layer creation tutorial and keep commands, paths and output identical to the English version.</p>',
  },
  {
    ...baseTask,
    number: 301,
    title: '[Task] QEMU：移除旧的跟踪探针',
    displayTitle: 'QEMU：移除旧的跟踪探针',
    titleI18n: {zh: 'QEMU：移除旧的跟踪探针', en: 'QEMU: retire the old tracing probe'},
    url: 'https://github.com/missionhub-oss/mfcp/issues/301',
    status: 'closed',
    level: 1,
    xp: 15,
    year: 2025,
    projects: ['qemu'],
    labels: ['project/qemu', 'difficulty/level1', '2025'],
    tags: ['testing'],
    tagDetails: [tag('testing', '测试与验证', 'Testing & CI')],
    author: person(62325246, 'zevorn'),
    comments: 1,
    updatedAt: '2025-11-02T03:20:00Z',
    closedAt: '2025-11-02T03:20:00Z',
    state: 'closed',
    stateReason: 'not_planned',
    summary: '移除已经被新跟踪器取代的旧调试探针。',
    bodyHtml: '<h3>问题背景</h3><p>删除旧调试探针和对应文档，确认新的跟踪器覆盖同样的事件。</p>',
    bodyHtmlEn: '<h3>Background</h3><p>Remove the old probe and its documentation once the new tracer covers the same events.</p>',
  },
];

export const sampleSearchTasks: SearchTask[] = sampleTasks.map(task => ({
  ...task,
  _searchText: `${task.number} ${task.titleI18n.zh} ${task.titleI18n.en}`.toLowerCase(),   // prebuilt text for page search
}));

// --- Facets, stats and snapshots the tasks page needs ---

export const sampleProjects: ProjectFacet[] = [
  {id: 'zephyr', name: 'Zephyr', count: 2},
  {id: 'linux', name: 'Linux', count: 1},
  {id: 'humanize', name: 'Humanize', count: 1},
  {id: 'yocto', name: 'Yocto Project', count: 1},
  {id: 'qemu', name: 'QEMU', count: 1},
];

export const sampleFacetProjectName = (id: string) =>
  sampleProjects.find(project => project.id === id)?.name ?? id;   // project name lookup shared by cards and facets

export const sampleTaskGroups: TaskGroupItem[] = [
  {
    number: 500,
    title: '[Group] Zephyr: llm-on-zephyr on RK3588',
    displayTitle: 'Zephyr: llm-on-zephyr on RK3588',
    titleI18n: {zh: 'LLM on Zephyr：RK3588 端侧大模型推理', en: 'Zephyr: llm-on-zephyr on RK3588'},
    shortLabelI18n: {zh: 'zLLM · LLM on Zephyr', en: 'zLLM · LLM on Zephyr'},
    category: 'track',
    badge: '🔥',
    host: null,
    url: 'https://github.com/missionhub-oss/mfcp/issues/500',
    state: 'open',
    year: 2026,
    projects: ['zephyr'],
    labels: ['project/zephyr', '2026'],
    mentors: ['zevorn'],
    mentorDetails: [person(62325246, 'zevorn')],
    author: person(62325246, 'zevorn'),
    comments: 2,
    createdAt: '2026-11-18T08:00:00Z',
    updatedAt: '2026-11-28T10:00:00Z',
    closedAt: null,
    summary: '分阶段推进 llm-on-zephyr 在 RK3588 真机上的板级支持与性能优化。',
    summaryI18n: {
      zh: '分阶段推进 llm-on-zephyr 在 RK3588 真机上的板级支持与性能优化。',
      en: 'Bring llm-on-zephyr to real RK3588 boards in stages: board support first, then performance.',
    },
    bodyHtml: '<h3>背景与专题总目标</h3><p>串联 RK3588 硬件支持与推理算子性能优化两个阶段。</p>',
    bodyHtmlEn: '<h3>Background and milestone goal</h3><p>Connect two stages: RK3588 hardware support and faster inference operators.</p>',
    taskNumbers: [406, 410],
    levelRange: [3, 3],
    stats: {total: 2, ready: 0, blocked: 1, claimed: 1, completed: 0, closed: 0},
  },
  {
    number: 501,
    title: '[Group] HUST OpenAtom Club RTOS SIG × MFCP: Zephyr RK3568 Joint Program',
    displayTitle: 'HUST OpenAtom Club RTOS SIG × MFCP: Zephyr RK3568 Joint Program',
    titleI18n: {
      zh: '华科开放原子开源俱乐部 RTOS SIG × MFCP：Zephyr RK3568 联合培养',
      en: 'HUST OpenAtom Club RTOS SIG × MFCP: Zephyr RK3568 Joint Program',
    },
    shortLabelI18n: {zh: '华科 RTOS SIG · RK3568', en: 'HUST RTOS SIG · RK3568'},
    category: 'partner',
    host: '华中科技大学开放原子开源俱乐部 RTOS SIG 主办 · MissionHub 开源社区协办',
    hostI18n: {
      zh: '华中科技大学开放原子开源俱乐部 RTOS SIG 主办 · MissionHub 开源社区协办',
      en: 'Hosted by the HUST OpenAtom Open Source Club RTOS SIG · Co-organized by the MissionHub community',
    },
    url: 'https://github.com/missionhub-oss/mfcp/issues/501',
    state: 'open',
    year: 2026,
    projects: ['zephyr'],
    labels: ['project/zephyr', '2026'],
    mentors: ['zevorn'],
    mentorDetails: [person(62325246, 'zevorn')],
    author: person(62325246, 'zevorn'),
    comments: 0,
    createdAt: '2026-12-16T08:00:00Z',
    updatedAt: '2026-12-16T08:00:00Z',
    closedAt: null,
    summary: '面向华中科技大学同学开放，依托 RK3568 开发板完成 Zephyr 上游基础底座与外设驱动贡献。',
    summaryI18n: {
      zh: '面向华中科技大学同学开放，依托 RK3568 开发板完成 Zephyr 上游基础底座与外设驱动贡献。',
      en: 'Open to HUST students: contribute RK3568 platform support and peripheral drivers to upstream Zephyr.',
    },
    bodyHtmlEn: '<h3>About the program</h3><p>Hosted by the HUST RTOS SIG with MFCP, moving RK3568 support in upstream Zephyr forward in stages.</p>',
    bodyHtml: '<h3>活动说明</h3><p>由华中科技大学开放原子开源俱乐部 RTOS SIG 主办、MFCP 协办，按阶段推进 Zephyr RK3568 上游支持。</p>',
    taskNumbers: [406, 410],
    levelRange: [1, 3],
    stats: {total: 2, ready: 1, blocked: 1, claimed: 0, completed: 0, closed: 0},
  },
];

export const sampleFilters: TaskFilterState = {
  status: 'all',
  project: 'all',
  group: 'all',
  level: 'all',
  tag: 'all',
  label: '',
  year: 'all',
  sort: 'newest',
  mine: 'all',
  readyOnly: false,
  view: 'auto',
  q: '',
  page: 1,
};   // no conditions: all tasks, newest task number first

export const sampleTasksPayload: TasksPayload = {
  builtAt: '2026-12-03T14:30:00Z',                                   // snapshot time, shown in the page header sync bar
  rulesPoints: [0, 15, 30, 60, 120],                                 // XP per level, used for live sync only
  stats: {total: 6, available: 1, claimed: 2, completed: 2, closed: 1},
  facets: {
    years: [2026, 2025],
    levels: [1, 2, 3, 4],
    projects: sampleProjects,
    tags: [
      tag('docs', '文档与译文', 'Docs & i18n'),
      tag('npu-accel', '加速与仿真', 'NPU & Accel'),
      tag('board-soc', '板级与 SoC', 'Board & SoC'),
      tag('driver', '驱动与外设', 'Drivers'),
      tag('testing', '测试与验证', 'Testing & CI'),
      tag('web-remote', '界面与远程', 'Web & Remote'),
    ],
  },
  groups: sampleTaskGroups,
  items: sampleTasks,
};

// --- "My tasks": for the profile task / mentor panel demos ---

export const sampleMyTasks: MyTasks = {
  claimed: sampleTasks.filter(task => task.status === 'claimed' && task.assignees.some(item => item.login === 'yydawx')),
  completed: sampleTasks.filter(task => task.status === 'completed' && task.assignees.some(item => item.login === 'yydawx')),
  mentored: sampleTasks.filter(task => task.mentors.includes('zevorn')),
};

export const sampleMyTaskCounts: MyTaskCounts = {
  claimed: sampleMyTasks.claimed.length,
  completed: sampleMyTasks.completed.length,
  mentored: sampleMyTasks.mentored.length,
  review: sampleMyTasks.mentored.filter(needsReview).length,
};

export const emptyMyTasks: MyTasks = {claimed: [], completed: [], mentored: []};   // empty-state demo

const tab = (id: string, label: string, items: TaskItem[]): ProfileTaskTab => ({id, label, items});   // shape of a panel tab

export const sampleTaskTabs: ProfileTaskTab[] = [
  tab('claimed', 'Claimed', sampleMyTasks.claimed),
  tab('completed', 'Completed', sampleMyTasks.completed),
];

export const sampleMentorTabs: ProfileTaskTab[] = [
  tab('all', 'All mentored', sampleMyTasks.mentored),
  tab('completed', 'Completed', sampleMyTasks.mentored.filter(task => task.status === 'completed')),
];

export const emptyTaskTabs: ProfileTaskTab[] = [
  tab('claimed', 'Claimed', []),
  tab('completed', 'Completed', []),
];

export const emptyMentorTabs: ProfileTaskTab[] = [
  tab('all', 'All mentored', []),
  tab('completed', 'Completed', []),
];

// --- Profile sample: level, projects, open-source moments and mentor stats ---

const githubUser = {
  id: 62325246,
  login: 'zevorn',
  name: 'Zevorn',
  avatar_url: avatar(62325246),
  html_url: 'https://github.com/zevorn',
  bio: 'Maintainer across Zephyr and Linux tracks.',
};

const sampleProfileProjects = [
  {
    id: 'zephyr',
    name: projectName('Zephyr', 'Zephyr'),
    summary: summary('Zephyr 实时操作系统与 llm-on-zephyr 推理实践。', 'Zephyr RTOS and llm-on-zephyr inference work.'),
    ownedTotal: 5,
    ownedCompleted: 4,
    mentoredTotal: 4,
    mentoredCompleted: 3,
    upstreamPrs: 6,
    repositories: ['zephyrproject-rtos/zephyr'],
  },
  {
    id: 'linux',
    name: projectName('Linux', 'Linux'),
    summary: summary('内核驱动、测试与文档改进。', 'Kernel drivers, tests and documentation.'),
    ownedTotal: 2,
    ownedCompleted: 2,
    mentoredTotal: 2,
    mentoredCompleted: 1,
    upstreamPrs: 3,
    repositories: ['torvalds/linux'],
  },
];

const sampleMoments = [
  {
    kind: 'maintainer',
    project: 'zephyr',
    title: summary('Zephyr 板级支持合入上游', 'Zephyr board support merged upstream'),
    summary: summary('把 RK3588 板级配置推进到上游主线。', 'Moved the RK3588 board support to upstream mainline.'),
    url: 'https://github.com/zephyrproject-rtos/zephyr/pull/102948',
    at: '2026-10-18T09:00:00Z',
  },
  {
    kind: 'reviewer',
    project: 'linux',
    title: summary('评审传感器总线驱动补丁', 'Reviewed the sensor bus driver patch'),
    summary: summary('检查探测失败路径和电源管理顺序。', 'Checked the probe failure path and power-management order.'),
    url: 'https://github.com/torvalds/linux/pull/1001',
    at: '2026-09-02T11:20:00Z',
  },
  {
    kind: 'contributor',
    project: 'humanize',
    title: summary('补齐 Agent 指南的双语示例', 'Added bilingual examples to the agent guide'),
    summary: summary('让每个示例都能直接复制运行。', 'Made every example copy-and-run ready.'),
    url: 'https://github.com/humanfia/humanize/pull/88',
    at: '2026-08-14T05:40:00Z',
  },
];

const sampleContributionsList = [
  {
    kind: 'upstream_pr',
    project: 'zephyr',
    repository: 'zephyrproject-rtos/zephyr',
    number: 102948,
    issue: 406,
    difficulty: 3,
    points: 60,
    url: 'https://github.com/zephyrproject-rtos/zephyr/pull/102948',
    at: '2026-10-18T09:00:00Z',
  },
  {
    kind: 'recognition',
    project: 'linux',
    reason: 'Reviewed the sensor bus driver probe path.',
    points: 30,
    url: 'https://github.com/missionhub-oss/mfcp/issues/241#issuecomment-1',
    at: '2026-09-02T11:20:00Z',
  },
];

export const sampleParticipant: Participant = {
  id: 62325246,
  login: 'zevorn',
  level: 3,
  roles: ['mentor'],
  stats: {experience: 850, tasks: 7, pull_requests: 12, level2_tasks: 3, level3_tasks: 4},
  history: [
    {
      at: '2026-01-06T08:00:00Z',
      href: 'https://github.com/missionhub-oss/mfcp/issues/241#issuecomment-1',
      policy: '2026.v8',
      title: summary('从 L3 晋级至 L4', 'Promoted from L3 to L4'),
    },
    {
      at: '2025-03-02T08:00:00Z',
      href: 'https://github.com/missionhub-oss/mfcp/pull/200',
      policy: '2025.v7',
      title: summary('注册通过 · L1', 'Registration accepted · L1'),
    },
  ],
  recognitions: [],
  settledTasks: [],
  joinedAt: '2025-03-02T08:00:00Z',
  updatedAt: '2026-11-20T10:00:00Z',
  rank: 2,
  githubUrl: 'https://github.com/zevorn',
  recordUrl: 'https://github.com/missionhub-oss/mfcp/blob/main/participants/zevorn.json',
  avatarUrl: avatar(62325246),
  initials: 'ZE',
  nextLevel: 4,
  criteria: [{key: 'experience', required: 1000, current: 850, value: 850}],
  mentoring: {total: sampleMyTasks.mentored.length, completed: 2, projectCount: 4},
  contributionsList: sampleContributionsList,
  projects: sampleProfileProjects,
  declaredProjects: [
    {
      id: 'zephyr',
      name: projectName('Zephyr', 'Zephyr'),
      role: summary('导师', 'Mentor'),
      summary: summary('维护板级支持和推理实践任务。', 'Maintains board support and inference tasks.'),
      url: 'https://github.com/zephyrproject-rtos/zephyr',
    },
  ],
  moments: sampleMoments,
};

export const sampleGithubUser = githubUser;

export const sampleLevelBar: LevelBar = {
  progressPct: 85,
  rightNote: '850 / 1000 XP → L4',
  steps: [0, 1, 2, 3, 4].map(level => ({
    level,
    cls: level < 3 ? 'is-done' : level === 3 ? 'is-current' : '',
  })),
};

export const sampleProjectItems = sampleProfileProjects.map(project => ({
  ...project,
  declared: project.id === 'zephyr',                               // Zephyr is also a declared project
  role: project.id === 'zephyr' ? summary('导师', 'Mentor') : null,
  url: project.id === 'zephyr' ? 'https://github.com/zephyrproject-rtos/zephyr' : null,
}));

export const sampleContributions = [...sampleMoments, ...sampleContributionsList]
  .sort((left: any, right: any) => Date.parse(right.at) - Date.parse(left.at));   // moments, PRs and recognitions mixed together

export const sampleRegistrationSnippet = JSON.stringify({
  github_login: 'zevorn',
  github_id: 62325246,
}, null, 2);

export const sampleRegisterUrl = 'https://github.com/missionhub-oss/mfcp/blob/main/participants/README.md';

// --- Panel callbacks: project names, task links and moment checks in demos ---

export const sampleProjectPath = (project: Record<string, any>) => `#project-${project.id}`;   // previews only jump to in-page anchors
export const sampleMomentCount = (project: Record<string, any>) =>
  sampleMoments.filter(moment => moment.project === project.id).length;                          // moment count per project
export const sampleContributionProject = (item: Record<string, any>) =>
  sampleProfileProjects.find(project => project.id === item.project)?.name.en ?? String(item.project);  // project name the moment belongs to
export const sampleIsMomentKind = (item: Record<string, any>) =>
  item.kind === 'maintainer' || item.kind === 'reviewer' || item.kind === 'contributor';         // lay out moments separately from PRs / recognitions
export const sampleTaskHref = (task: TaskItem) => task.url;                                       // card links go straight to the issue
