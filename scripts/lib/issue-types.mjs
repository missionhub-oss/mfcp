// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT
export const TASK_ISSUE_TYPE = 'Task';
export const GROUP_ISSUE_TYPE = 'Group';
export const isTaskIssue = issue => Boolean(issue && !issue.pull_request && issue.type?.name === TASK_ISSUE_TYPE);
export const isGroupIssue = issue => Boolean(issue && !issue.pull_request && issue.type?.name === GROUP_ISSUE_TYPE);
