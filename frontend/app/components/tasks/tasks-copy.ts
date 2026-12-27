// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Task plaza local copy: short bilingual labels for the page shell, filters, task groups, dependencies and detail drawers.
Existing tasks.* entries still come from useI18n's t(); they are not duplicated here.
*/

import type {Localized} from '~~/shared/types';

export const taskCopy = {
  needsReview: {zh: '待评审', en: 'Needs review'},
  myReviews: {zh: '待我评审', en: 'Awaiting my review'},
  beginner: {zh: '适合新手 L1', en: 'Beginner L1'},
  filtersAria: {zh: '任务筛选条件', en: 'Task filters'},
  filters: {zh: '筛选', en: 'Filters'},
  filterProject: {zh: '项目', en: 'Project'},
  filterGroup: {zh: '专题', en: 'Group'},
  filterLevel: {zh: '难度', en: 'Level'},
  filterYear: {zh: '年份', en: 'Year'},
  filterSort: {zh: '排序', en: 'Sort'},
  any: {zh: '全部', en: 'All'},
  spotlightAria: {zh: '按项目与专题浏览任务', en: 'Browse tasks by project and group'},
  spotlightProjects: {zh: '项目', en: 'Projects'},
  spotlightGroups: {zh: '专题', en: 'Tracks & groups'},
  spotlightGroupHint: {zh: '围绕同一平台或方向成体系认领', en: 'Pick a focused track instead of scattered tasks'},
  spotlightAllGroups: {zh: '全部专题', en: 'All tracks'},
  spotlightBrief: {zh: '简介', en: 'Brief'},
  more: {zh: '更多', en: 'More'},
  showResults: {zh: '查看结果', en: 'Show results'},
  clearAll: {zh: '清除全部', en: 'Clear all'},
  remove: {zh: '移除', en: 'Remove'},
  closeFilters: {zh: '关闭筛选', en: 'Close filters'},
  emptyTitle: {zh: '没有匹配的任务', en: 'No matching tasks'},
  showAll: {zh: '查看全部任务', en: 'Show all tasks'},
  jumpLabel: {zh: '跳到第几页', en: 'Go to page'},
  recordTitle: {zh: '任务信息', en: 'Task record'},
  discussion: {zh: '讨论', en: 'Comments'},
  groupLabel: {zh: '专题分组', en: 'Group'},
  groupPartnerBadge: {zh: '联合培养', en: 'JOINT PROGRAM'},
  groupPartnerChip: {zh: '合作', en: 'Partner'},
  groupHostLabel: {zh: '主办 / 协作方', en: 'Host & partners'},
  groupTotal: {zh: '总任务', en: 'Total'},
  standaloneGroup: {zh: '独立任务', en: 'Standalone tasks'},
  readyOnly: {zh: '仅看已解锁可认领', en: 'Ready to claim'},
  viewGroups: {zh: '按专题分组显示', en: 'Show by group'},
  groupDetail: {zh: '专题说明', en: 'Group brief'},
  groupProgress: {zh: '进度', en: 'Progress'},
  groupReady: {zh: '可认领', en: 'Ready'},
  groupBlocked: {zh: '待前置', en: 'Blocked'},
  groupClaimed: {zh: '进行中', en: 'Claimed'},
  groupCompleted: {zh: '已完成', en: 'Done'},
  blockedByLabel: {zh: '前置任务', en: 'Blocked by'},
  blockingLabel: {zh: '后续解锁', en: 'Unlocks'},
  blockedBadge: {zh: '待前置', en: 'Waiting on'},
  blockedHint: {
    zh: '该任务存在尚未完成的前置任务，建议先推进前置任务，或在 Issue 评论区与导师确认接口约定后再开始。',
    en: 'This task has prerequisite tasks that are not completed yet. Finish prerequisites first or confirm interfaces with the mentor in the issue thread.',
  },
  groupRecordTitle: {zh: '专题信息', en: 'Group record'},
  groupSubtasksTitle: {zh: '专题子任务（按阶段顺序）', en: 'Sub-tasks (in stage order)'},
  groupNoSubtasks: {zh: '该专题暂未挂载子任务。', en: 'No sub-tasks are linked to this group yet.'},
  openGroupGithub: {zh: '在 GitHub 查看专题', en: 'Open group on GitHub'},
  collapseGroup: {zh: '收起', en: 'Collapse'},
  expandGroup: {zh: '展开', en: 'Expand'},
  projectGroupsTitle: {zh: '当前专题（Groups）', en: 'Active groups'},
  projectGroupsCta: {zh: '进入专题任务 →', en: 'View group tasks →'},
} satisfies Record<string, Localized>;
