// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Task plaza local copy: only short labels for new UI such as the page shell, filter panel and task board.
Existing tasks.* entries still come from useI18n's t(); they are not duplicated here.
Usage example:
  const {localized} = useI18n()
  localized(taskCopy.boardTitle)   // "Task index" in the current language
*/

import type {Localized} from '~~/shared/types';

export const taskCopy = {
  meta: {zh: '// TASK PLAZA · MFCP', en: '// TASK PLAZA · MFCP'},
  syncSnapshotTime: {zh: '快照时间', en: 'Snapshot time'},
  syncLiveTime: {zh: '同步时间', en: 'Synced at'},
  syncErrorTime: {zh: '最近快照', en: 'Last snapshot'},
  statGroup: {zh: '按任务状态筛选', en: 'Filter tasks by status'},
  statSelect: {zh: '筛选', en: 'Filter'},
  filtersTitle: {zh: '筛选条件', en: 'Filters'},
  filtersAria: {zh: '任务筛选条件', en: 'Task filters'},
  boardTitle: {zh: '任务清单', en: 'Task index'},
  emptyTitle: {zh: '没有匹配的任务', en: 'No matching tasks'},
  jumpLabel: {zh: '跳到第几页', en: 'Go to page'},
  recordTitle: {zh: '任务信息', en: 'Task record'},
} satisfies Record<string, Localized>;
